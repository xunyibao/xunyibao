/* FHES 询易宝 · 干预旅程全页工作台（外置资产 · 规避 HTML 1,850,000B 上限）
 * 加载：由 fhes-workspace.html 以 <script src="fhes-journey.<md5前8>.js?v=<md5前8>"> 引入，
 *       位于 fhes-homeia 之后（rx-shelf 之后），故所有主链全局函数仅在运行时回调中裸名调用，
 *       模块顶层不触碰任何主链函数（云写链陷阱 #6）。
 *
 * 职责：
 *   - window.__journey 四导出：render / setTrack / openJourney / planStepsFromSnap。
 *   - 单一数据源：报告草案快照 KEYS.syncReport.snap（testPlan=_tp、publishedAt），
 *     无快照回退 journeyPlanSteps(mid)（H L17269）。
 *   - 个人轨 / 家庭轨双轨；状态机 locked→todo→doing→done；门槛达成自动 done + 解锁下一阶段。
 *   - 打卡复用 fhesAddCheckin / fhesTodayCheckin / checkinDays；不兼容时外置件自检入并写键。
 *   - 旧键 fhes_intervention_journey_<mid> 一次性迁移，保留 done，旧键不删。
 *   - P3 云同步复用 selfData 链（w3dlvKey/w3dlvSet/pushSelfCloud），家庭轨走 _syncWrite + fidAudit。
 *
 * 九铁律：不展示 raw 分值 / 工具名 / sev；只展示维度名与人的语言动作。
 */
(function(){
  'use strict';

  var P = 'wb_fhes_';                 // 与 H 的 PREFIX 一致
  var FIDP = P + 'fid_';              // 与 H 的 FID_PREFIX 一致
  var LEGACY = 'fhes_intervention_journey_';

  // 当前 UI 轨道：'p' 个人 / 'f' 家庭
  var _track = 'p';
  // 当前成员（个人轨主体）：'me' 或成员 id
  var _mid = 'me';
  // 每轨的渲染快照缓存：{p:{mid,snapAt,stages,cloudSynced},f:{fid,stages,cloudSynced}}
  var _cache = { p: null, f: null };
  // 快照判新记录键（K4：H L19246 的 s.ts 判新失效，外置件自行以 publishedAt 判新，不改 H）
  var SNAPAT_KEY_P = P + 'journey_snapat_';
  var SNAPAT_KEY_F = FIDP + 'journey_snapat';

  // ---------- 通用小工具 ----------
  function esc(s){
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function attr(s){ return esc(s); }
  function clamp(n, lo, hi){ n = Number(n) || 0; return n < lo ? lo : (n > hi ? hi : n); }
  function nowTs(){ return Date.now(); }
  function todayStr(){
    var d = new Date();
    return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
  }
  function dayAdd(base, n){
    var d = new Date();
    if(base) d = new Date(base);
    d.setDate(d.getDate()+n);
    return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
  }
  function safeParse(raw, fb){
    if(raw == null) return fb;
    if(typeof raw === 'object') return raw;
    try{ var o = JSON.parse(raw); return o && typeof o === 'object' ? o : fb; }catch(e){ return fb; }
  }
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} }

  // 主链全局函数的运行时安全取用（顶层不执行，全部在回调里 typeof 判定）
  function g(name){ try{ return typeof window[name] === 'function' ? window[name] :
    (typeof globalThis[name] === 'function' ? globalThis[name] : null); }catch(e){ return null; } }
  function call(name){
    var fn = g(name);
    if(!fn) return null;
    try{ return fn.apply(null, Array.prototype.slice.call(arguments, 1)); }catch(e){ return null; }
  }
  function curUserSafe(){ try{ return (typeof curUser==='function') ? curUser() : null; }catch(e){ return null; } }
  function entNidSafe(){ try{ return (typeof entNid==='function') ? entNid() : (curUserSafe()||{}).id || ''; }catch(e){ return ''; } }
  function activeFidSafe(){ try{ return (typeof activeFid==='function') ? activeFid() : null; }catch(e){ return null; } }
  function cloudReadySafe(){ try{ return (typeof cloudReady==='function') ? cloudReady() : false; }catch(e){ return false; } }

  // ---------- K3：planStepsFromSnap（纯函数，QA 单测目标） ----------
  // 从快照的 testPlan（顾问端 genReportSnap 的 _tp）读三阶段结构，回退 journeyPlanSteps(mid)。
  // 返回 [{id,period,goal,actions:[{id,text}],track,reassess,threshold,done}]
  // 不含 raw 分值 / 工具名 / sev（九铁律）。
  function planStepsFromSnap(snap, mid){
    mid = mid || 'me';
    var tp = null;
    try{ tp = snap && snap.testPlan ? snap.testPlan : null; }catch(e){ tp = null; }
    var stages = tp && Array.isArray(tp.stages) ? tp.stages : null;

    // 三阶段固定骨架（与 H journeyPlanSteps 的 c1/c2/c3 语义一致），周期/目标来自设计定稿
    var FRAME = [
      { id:'c1', period:'第1周',    goal:'降低执行难度', reassess:'第7天',  threshold:{actions:2,checkinDays:3} },
      { id:'c2', period:'第2-4周',  goal:'稳定节律',     reassess:'第30天', threshold:{actions:4,checkinDays:7} },
      { id:'c3', period:'第30天后', goal:'复评与扩展',   reassess:'第60天', threshold:{actions:2,checkinDays:7} }
    ];

    // 从 _tp.stages /tests 里取人性化动作名（只取 n/desc，绝不取 score）
    function actionsFromTests(tests, idx){
      var out = [];
      if(!Array.isArray(tests)) return out;
      for(var i=0;i<tests.length && out.length<5;i++){
        var t = tests[i];
        if(!t || typeof t !== 'object') continue;
        var txt = t.n || t.name || t.desc || '';
        txt = String(txt).trim();
        if(!txt) continue;
        // 去掉括号里的题数/量化尾巴（如「（57 题）」「（36 题）」），只留人的语言动作
        txt = txt.replace(/[（(][^）)]*题[^）)]*[）)]/g,'').trim();
        if(!txt) continue;
        out.push({ id: 'a'+(idx+1)+'_'+(i+1), text: txt });
      }
      if(!out.length){
        // 无可用测试名时，给该阶段的默认人的语言动作（不引入工具名/分值）
        var def = [
          ['固定起床时间','每日记录一项身体信号'],
          ['固定作息节律','每周回顾一次状态'],
          ['完成一次复评','据改善情况微调节奏']
        ][idx] || ['按顾问方案执行本阶段动作'];
        for(var j=0;j<def.length;j++) out.push({ id:'a'+(idx+1)+'_'+(j+1), text:def[j] });
      }
      return out;
    }

    var out = [];
    if(stages && stages.length){
      // 顾问快照存在结构化周期：用 _tp 三阶段映射，动作取 tests 的人性化名称
      for(var s=0;s<FRAME.length;s++){
        var src = stages[s] || {};
        var nm = String(src.n || src.name || '').trim();
        var goal = FRAME[s].goal;
        // goal 只取人的语言阶段名，过滤掉可能的工具代号（tanwei/wendao/weiyisheng 等）
        if(nm && !/^(tanwei|wendao|weiyisheng|rootscan|wy)$/i.test(nm)) goal = nm;
        out.push({
          id: FRAME[s].id,
          period: FRAME[s].period,
          goal: goal,
          actions: actionsFromTests(src.tests, s),
          track: '目标信号项变化',
          reassess: FRAME[s].reassess,
          threshold: { actions:FRAME[s].threshold.actions, checkinDays:FRAME[s].threshold.checkinDays },
          status: 'locked',
          done: false
        });
      }
      return out;
    }

    // 无结构化 testPlan → 回退 H 的 journeyPlanSteps(mid) 三阶段 c1/c2/c3
    var fb = null;
    try{ fb = (typeof journeyPlanSteps==='function') ? journeyPlanSteps(mid) : null; }catch(e){ fb = null; }
    if(!fb || !fb.length){
      fb = [
        { id:'c1', period:'第1周', goal:'降低执行难度', action:'先做最容易启动的一件', track:'目标信号项变化', reassess:'第7天' },
        { id:'c2', period:'第2-4周', goal:'稳定节律', action:'固定起床时间；每日记录一项身体信号', track:'打卡完成率', reassess:'第30天' },
        { id:'c3', period:'第30天后', goal:'复评与扩展', action:'视改善情况加入节奏与作息微调', track:'状态变化', reassess:'第60天' }
      ];
    }
    for(var k=0;k<FRAME.length;k++){
      var f = fb[k] || {};
      var actStr = String(f.action || '').trim();
      var acts = [];
      if(actStr){
        var parts = actStr.split(/[；;]/);
        for(var p=0;p<parts.length;p++){
          var a = parts[p].trim();
          if(a) acts.push({ id:'a'+(k+1)+'_'+(p+1), text:a });
        }
      }
      if(!acts.length) acts = actionsFromTests(null, k);
      out.push({
        id: f.id || FRAME[k].id,
        period: f.period || FRAME[k].period,
        goal: f.goal || FRAME[k].goal,
        actions: acts,
        track: f.track || '目标信号项变化',
        reassess: f.reassess || FRAME[k].reassess,
        threshold: { actions:FRAME[k].threshold.actions, checkinDays:FRAME[k].threshold.checkinDays },
        status: 'locked',
        done: false
      });
    }
    return out;
  }

  // ---------- 快照读取与判新 ----------
  function readSnap(){
    try{
      if(typeof load !== 'function') return null;
      var r = load(KEYS.syncReport);
      if(!r) return null;
      return (r.snap && typeof r.snap === 'object') ? r.snap : null;
    }catch(e){ return null; }
  }
  function snapAt(snap){
    if(!snap) return 0;
    var t = Number(snap.publishedAt) || 0;
    return t;
  }

  // ---------- 键族（陷阱 #1：entNid 与 curUser().id 可能不等） ----------
  // 个人轨键：wb_fhes_u_<nid>_journey_<mid>
  // w3dlvKey('journey',mid) 用 entNid()；若 entNid≠curUser().id，推拉不同键 → 改手工拼 curUser().id
  function personalKey(mid){
    mid = mid || 'me';
    var nid = entNidSafe();
    var u = curUserSafe();
    var uid = u && u.id;
    // 陷阱 #1：两侧不等时用 curUser().id 生成，保证 push/pull 同键
    if(uid && String(uid) !== String(nid)){
      return P + 'u_' + uid + '_journey_' + mid;
    }
    if(nid && typeof w3dlvKey === 'function'){
      try{ return w3dlvKey('journey', mid); }catch(e){}
    }
    return P + 'u_' + (nid || uid || 'anon') + '_journey_' + mid;
  }
  function familyKey(fid){ return FIDP + fid + '_journey_f'; }

  // ---------- 旧键迁移（保留 done，旧键不删） ----------
  function migrateLegacy(mid, freshStages){
    mid = mid || 'me';
    var legacyRaw = lsGet(LEGACY + mid);
    if(!legacyRaw) return freshStages;
    var old = safeParse(legacyRaw, null);
    if(!old || !Array.isArray(old.steps)) return freshStages;
    // 旧结构 steps:[{id,status,doneTs,...}] → 映射到新 stages，保留 done
    var byId = {};
    for(var i=0;i<old.steps.length;i++){
      var st = old.steps[i];
      if(!st || !st.id) continue;
      byId[st.id] = st;
    }
    for(var j=0;j<freshStages.length;j++){
      var o = byId[freshStages[j].id];
      if(o && o.status === 'done'){
        freshStages[j].done = true;
        freshStages[j].doneTs = o.doneTs || nowTs();
      }
    }
    // 旧键保留不删（防丢）
    return freshStages;
  }

  // ---------- 打卡天数（复用现有打卡记录） ----------
  function checkinDayCount(mid){
    // 优先读旅程阶段动作里记录的打卡日（外置件自检入），多阶段并集去重按天
    var days = {};
    try{
      if(typeof loadCheckin === 'function'){
        var o = loadCheckin();
        var d = new Date();
        var ym = d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2);
        if(o){
          Object.keys(o).forEach(function(cat){
            var arr = (o[cat] && o[cat][ym]) || [];
            if(Array.isArray(arr)) for(var i=0;i<arr.length;i++) days[cat+'#'+arr[i]] = 1;
          });
        }
      }
    }catch(e){}
    return Object.keys(days).length;
  }
  function markActionCheckin(mid, stageId, actionId){
    var st = null;
    if(_track === 'p' && _cache.p) st = _cache.p;
    if(_track === 'f' && _cache.f) st = _cache.f;
    if(!st || !Array.isArray(st.stages)) return false;
    var s = null;
    for(var i=0;i<st.stages.length;i++) if(st.stages[i].id === stageId){ s = st.stages[i]; break; }
    if(!s || !Array.isArray(s.actions)) return false;
    var a = null;
    for(var j=0;j<s.actions.length;j++) if(s.actions[j].id === actionId){ a = s.actions[j]; break; }
    if(!a) return false;
    a.done = true;
    a.doneTs = nowTs();
    // 复用 fhesAddCheckin（签名 fhesAddCheckin(taskId,memberId,note,done,progress)）
    call('fhesAddCheckin', 'journey_'+stageId+'_'+actionId, mid, a.text, true, 100);
    // 同步推进状态机与门槛
    evaluateThreshold(st);
    return true;
  }

  // ---------- 状态机 + 门槛 ----------
  // locked → todo → doing → done；门槛 threshold:{actions,checkinDays} 达成自动 done + 解锁下一阶段
  function evaluateThreshold(obj){
    if(!obj || !Array.isArray(obj.stages)) return;
    var ss = obj.stages;
    // 首阶段默认 todo
    if(ss.length && ss[0].status === 'locked') ss[0].status = 'todo';
    for(var i=0;i<ss.length;i++){
      var s = ss[i];
      if(s.status === 'done' || s.status === 'locked') continue;
      var doneActions = 0;
      if(Array.isArray(s.actions)) for(var j=0;j<s.actions.length;j++) if(s.actions[j].done) doneActions++;
      var needA = (s.threshold && s.threshold.actions) || 2;
      var needD = (s.threshold && s.threshold.checkinDays) || 0;
      var cdays = checkinDayCount(_mid);
      if(doneActions >= needA && cdays >= needD){
        s.status = 'done';
        s.doneTs = s.doneTs || nowTs();
        s.done = true;
        if(i+1 < ss.length && ss[i+1].status === 'locked') ss[i+1].status = 'todo';
      } else if(doneActions > 0 || s.status === 'todo'){
        s.status = 'doing';
      }
    }
    obj.updatedAt = nowTs();
  }
  function thresholdGap(s){
    var doneActions = 0;
    if(s && Array.isArray(s.actions)) for(var j=0;j<s.actions.length;j++) if(s.actions[j].done) doneActions++;
    var needA = (s && s.threshold && s.threshold.actions) || 0;
    var needD = (s && s.threshold && s.threshold.checkinDays) || 0;
    var cdays = checkinDayCount(_mid);
    var gaps = [];
    if(doneActions < needA) gaps.push('还需完成 '+(needA-doneActions)+' 个动作');
    if(cdays < needD) gaps.push('还需打卡 '+(needD-cdays)+' 天');
    return gaps;
  }

  // ---------- 云同步（P3，严格按 §3.3 / §3.4） ----------
  function pushPersonal(mid, obj){
    // 陷阱 #2：写操作只在已登录时执行；未登录仅本地存，不写云键
    var u = curUserSafe();
    if(!u) return { synced:false, reason:'not_login' };
    var k = personalKey(mid);
    // 陷阱 #3：_syncWrite 不 stringify → 一律 JSON.stringify
    var payload = JSON.stringify({ v:1, mid:mid||'me', updatedAt:nowTs(), stages:obj.stages });
    try{
      if(typeof w3dlvSet === 'function') w3dlvSet(k, payload);
      else _syncWriteSafe(k, payload);
    }catch(e){ _syncWriteSafe(k, payload); }
    // 陷阱 #4：pushSelfCloud 前置 curUser()+cloudReady()+_selfPulled → try/catch，失败留本地
    try{
      if(cloudReadySafe() && typeof pushSelfCloud === 'function'){ pushSelfCloud(); return { synced:true, reason:'' }; }
    }catch(e){}
    return { synced:false, reason:'cloud_not_ready' };
  }
  function _syncWriteSafe(k, v){
    try{ if(typeof _syncWrite === 'function'){ _syncWrite(k, v); return; } }catch(e){}
    lsSet(k, v);
  }
  function pushFamily(fid, obj){
    if(!fid) return { synced:false, reason:'no_fid' };
    var u = curUserSafe();
    if(!u) return { synced:false, reason:'not_login' };
    var k = familyKey(fid);
    var payload = { v:1, fid:fid, updatedAt:nowTs(), stages:obj.stages };
    // 陷阱 #3：一律 JSON.stringify 后再传
    _syncWriteSafe(k, JSON.stringify(payload));
    // fidAudit
    try{
      if(typeof fidAudit === 'function') fidAudit(fid, { action:'journey_progress', by:(u && u.id) || null });
    }catch(e){}
    // pushFamilyNow → 失败降级 pushSelfCloud
    try{
      if(typeof pushFamilyNow === 'function') pushFamilyNow();
      else if(cloudReadySafe() && typeof pushSelfCloud === 'function') pushSelfCloud();
    }catch(e){
      try{ if(cloudReadySafe() && typeof pushSelfCloud === 'function') pushSelfCloud(); }catch(e2){}
    }
    return { synced: cloudReadySafe(), reason: cloudReadySafe() ? '' : 'cloud_not_ready' };
  }
  function authRejectOn(){
    // 陷阱 #5：authReject 置位时 UI 提示重新登录（apiPost 401/403 不入队）
    try{ return !!(window.__AUTH_REJECT__ || (typeof authReject !== 'undefined' && authReject)); }catch(e){ return false; }
  }

  // ---------- 个人轨加载/保存 ----------
  function loadPersonal(mid){
    mid = mid || 'me';
    var snap = readSnap();
    var sat = snapAt(snap);
    var k = personalKey(mid);
    var snapatK = SNAPAT_KEY_P + mid;
    var lastSat = Number(lsGet(snapatK)) || 0;
    var obj = safeParse(lsGet(k), null);

    // 陷阱 #7 + K4：以 publishedAt 判新，新则重建 stages（不改 H L19246）
    var needRebuild = !obj || !Array.isArray(obj.stages) || !obj.stages.length;
    if(snap && sat > lastSat) needRebuild = true;
    if(needRebuild){
      var stages = planStepsFromSnap(snap, mid);
      stages = migrateLegacy(mid, stages);
      obj = { v:1, track:'p', mid:mid, updatedAt:nowTs(), lastSnapAt:sat, stages:stages, cloudSynced:false };
      evaluateThreshold(obj);
      lsSet(k, JSON.stringify(obj));
      if(snap) lsSet(snapatK, String(sat));
    }
    // 旧键迁移兜底（w3dlvGet 命中旧键自动 w3dlvSet 新键）
    try{ if(typeof w3dlvGet === 'function') w3dlvGet(k, LEGACY + mid); }catch(e){}
    _cache.p = obj;
    return obj;
  }
  function savePersonal(mid, obj){
    mid = mid || 'me';
    evaluateThreshold(obj);
    var k = personalKey(mid);
    lsSet(k, JSON.stringify(obj));
    var r = pushPersonal(mid, obj);
    obj.cloudSynced = r.synced;
    lsSet(k, JSON.stringify(obj)); // 回写 cloudSynced 标记
    return r;
  }

  // ---------- 家庭轨：短板聚合（零新增采集） ----------
  // 遍历家庭成员 mid，各自 rptAbnormalOf(mid)，取 ≥2 名成员出现的维度名（高频项）
  function familyCommonShortboards(fid){
    var names = {};
    var freq = {};
    var members = [];
    try{ if(typeof famData === 'function'){ var fm = famData(); members = (fm && fm.members) || []; } }catch(e){}
    var seenMid = {};
    function collect(mid){
      if(!mid || seenMid[mid]) return;
      seenMid[mid] = 1;
      var arr = [];
      try{ if(typeof rptAbnormalOf === 'function') arr = rptAbnormalOf(mid) || []; }catch(e){}
      var thisMid = {};
      for(var i=0;i<arr.length;i++){
        var nm = arr[i] && arr[i].name;
        if(!nm) continue; // 不取 sev / id
        thisMid[nm] = 1;
        names[nm] = 1;
      }
      Object.keys(thisMid).forEach(function(n){ freq[n] = (freq[n]||0) + 1; });
    }
    collect('me');
    for(var m=0;m<members.length;m++) collect(members[m] && members[m].id);
    var common = [];
    Object.keys(freq).forEach(function(n){ if(freq[n] >= 2) common.push(n); });
    if(!common.length) common = Object.keys(names); // 无高频项时退化为全体维度名（仍只展示名称）
    return common;
  }
  // 成员进度矩阵：从家庭轨键读各成员 stage 状态
  function memberMatrix(obj){
    var rows = [];
    var members = [];
    try{ if(typeof famData === 'function'){ var fm = famData(); members = (fm && fm.members) || []; } }catch(e){}
    function rowOf(mid, label){
      var pk = personalKey(mid);
      var o = safeParse(lsGet(pk), null);
      var cells = [];
      var frames = (obj && Array.isArray(obj.stages)) ? obj.stages : [];
      for(var i=0;i<frames.length;i++){
        var st = null;
        if(o && Array.isArray(o.stages)) for(var j=0;j<o.stages.length;j++) if(o.stages[j].id === frames[i].id){ st = o.stages[j]; break; }
        cells.push(st ? (st.status||'todo') : 'none');
      }
      return { label:label||mid, mid:mid, cells:cells };
    }
    rows.push(rowOf('me','我'));
    for(var m=0;m<members.length;m++){
      var mb = members[m];
      if(mb && mb.id) rows.push(rowOf(mb.id, mb.name || '成员'));
    }
    return rows;
  }

  // ---------- 家庭轨加载/保存 ----------
  function loadFamily(){
    var fid = activeFidSafe();
    var k = fid ? familyKey(fid) : null;
    var obj = k ? safeParse(lsGet(k), null) : null;
    var snapatK = FIDP + 'journey_snapat';
    var snap = readSnap();
    var sat = snapAt(snap);
    var lastSat = Number(lsGet(snapatK)) || 0;
    var needRebuild = !obj || !Array.isArray(obj.stages) || !obj.stages.length || (snap && sat > lastSat);
    if(needRebuild){
      var stages = planStepsFromSnap(snap, 'me');
      // 家庭轨目标改为家庭共同短板（人的语言维度名），不改算法/不展示 sev
      var common = fid ? familyCommonShortboards(fid) : [];
      if(common.length){
        stages[0].goal = '聚焦共同关注：' + common.slice(0,3).join('、');
      }
      obj = { v:1, track:'f', fid:fid, updatedAt:nowTs(), lastSnapAt:sat, stages:stages, cloudSynced:false };
      evaluateThreshold(obj);
      if(k) lsSet(k, JSON.stringify(obj));
      if(snap) lsSet(snapatK, String(sat));
    }
    _cache.f = obj;
    return obj;
  }
  function saveFamily(obj){
    evaluateThreshold(obj);
    var fid = activeFidSafe();
    if(fid) lsSet(familyKey(fid), JSON.stringify(obj));
    var r = pushFamily(fid, obj);
    obj.cloudSynced = r.synced;
    if(fid) lsSet(familyKey(fid), JSON.stringify(obj));
    return r;
  }

  // ---------- 渲染 ----------
  function statusText(st){
    return ({ locked:'待解锁', todo:'待启动', doing:'进行中', done:'已完成' })[st] || st;
  }
  function statusColor(st){
    return ({ locked:'#94A3B8', todo:'#64748B', doing:'#D97706', done:'#279C8C' })[st] || '#64748B';
  }
  function progressPct(stages){
    if(!stages || !stages.length) return 0;
    var d = 0;
    for(var i=0;i<stages.length;i++) if(stages[i].status === 'done') d++;
    return Math.round(d/stages.length*100);
  }
  function currentStage(stages){
    if(!stages || !stages.length) return null;
    for(var i=0;i<stages.length;i++) if(stages[i].status === 'doing' || stages[i].status === 'todo') return stages[i];
    return stages[stages.length-1];
  }

  function timelineHtml(stages){
    var h = '';
    for(var i=0;i<stages.length;i++){
      var s = stages[i];
      var acts = (s.actions||[]).length;
      var doneA = 0;
      if(Array.isArray(s.actions)) for(var j=0;j<s.actions.length;j++) if(s.actions[j].done) doneA++;
      var dot = s.status==='done' ? '✓' : (s.status==='doing' ? '▶' : (s.status==='locked' ? '○' : '●'));
      var gapTxt = s.status==='locked' ? (thresholdGap(s).join(' · ') || '完成上一阶段解锁') : '';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--border)">'
        + '<div style="width:26px;height:26px;flex:0 0 26px;border-radius:50%;background:'+statusColor(s.status)+';color:#fff;text-align:center;line-height:26px;font-size:13px">'+dot+'</div>'
        + '<div style="flex:1">'
        + '<div style="font-size:14px;font-weight:600;color:var(--text)">'+esc(s.period)+' · '+esc(s.goal)+'</div>'
        + '<div style="font-size:12px;color:var(--text-light);margin-top:2px">'+statusText(s.status)
        + (acts ? ' · 动作 '+doneA+'/'+acts : '')
        + (s.reassess ? ' · 复评 '+esc(s.reassess) : '')+'</div>'
        + (gapTxt ? '<div style="font-size:12px;color:#D97706;margin-top:2px">未解锁：'+esc(gapTxt)+'</div>' : '')
        + '</div></div>';
    }
    return h;
  }
  function actionsHtml(stage, track){
    if(!stage) return '<div class="empty-tip">暂无可执行动作</div>';
    var acts = stage.actions || [];
    var h = '';
    for(var i=0;i<acts.length;i++){
      var a = acts[i];
      var btn = a.done
        ? '<span style="color:#279C8C;font-size:13px">✓ 已完成</span>'
        : '<button class="mini-btn" data-jstage="'+attr(stage.id)+'" data-jact="'+attr(a.id)+'" data-jacttext="'+attr(a.text)+'" onclick="window.__journey.__onCheckin(this)">打卡</button>';
      h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid var(--border)">'
        + '<div style="flex:1;min-width:160px;font-size:14px;color:var(--text)">'+(a.done?'☑':'☐')+' '+esc(a.text)+'</div>'
        + '<button class="mini-btn" onclick="window.__journey.__why(\''+attr(a.text)+'\')">为什么做</button>'
        + btn
        + '</div>';
    }
    var gaps = thresholdGap(stage);
    if(gaps.length) h += '<div style="font-size:12px;color:#D97706;margin-top:8px">解锁下一阶段：'+esc(gaps.join(' · '))+'</div>';
    return h;
  }
  function metricsHtml(obj){
    var stages = (obj && obj.stages) || [];
    var cur = currentStage(stages);
    var doneA = 0, totalA = 0;
    for(var i=0;i<stages.length;i++) if(Array.isArray(stages[i].actions)){
      totalA += stages[i].actions.length;
      for(var j=0;j<stages[i].actions.length;j++) if(stages[i].actions[j].done) doneA++;
    }
    var rate = totalA ? Math.round(doneA/totalA*100) : 0;
    var synced = obj && obj.cloudSynced;
    var h = '<div class="card"><div class="card-title">追踪指标</div>'
      + '<div style="font-size:13px;color:var(--text-light);margin-bottom:6px">动作完成率：'+rate+'%（'+doneA+' / '+totalA+'）</div>'
      + '<div style="font-size:13px;color:var(--text-light);margin-bottom:6px">目标信号项：近 7 次自评变化（来自已有测评数据）</div>'
      + '<div style="font-size:12px;color:'+(synced?'#279C8C':'#D97706')+'">'+(synced?'进度已同步':'待同步 · 进度仅存本地')+'</div>'
      + (authRejectOn() ? '<div style="font-size:12px;color:#E11D48;margin-top:4px">登录状态已失效，请重新登录以同步进度</div>' : '')
      + '</div>';
    return h;
  }
  function matrixHtml(obj){
    var rows = memberMatrix(obj);
    var cols = (obj && Array.isArray(obj.stages)) ? obj.stages.map(function(s){ return s.period || s.id; }) : [];
    var h = '<div class="card"><div class="card-title">家庭成员进度矩阵</div>'
      + '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'
      + '<thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid var(--border)">成员</th>';
    for(var c=0;c<cols.length;c++) h += '<th style="padding:6px;border-bottom:1px solid var(--border)">'+esc(cols[c])+'</th>';
    h += '</tr></thead><tbody>';
    for(var r=0;r<rows.length;r++){
      h += '<tr><td style="padding:6px;border-bottom:1px solid var(--border)">'+esc(rows[r].label)+'</td>';
      for(var k=0;k<rows[r].cells.length;k++){
        var st = rows[r].cells[k];
        h += '<td style="padding:6px;border-bottom:1px solid var(--border);text-align:center;color:'+statusColor(st)+'">'+statusText(st)+'</td>';
      }
      h += '</tr>';
    }
    h += '</tbody></table></div></div>';
    return h;
  }

  // ---------- D4a 路线A：顾问服务进程与内容（个人 uid 轨，复用 persvc_content 读取链） ----------
  // 只展示顾问已录入条目的标题/时间/署名；无数据/坏 JSON/异常一律降级空态，不中断整页渲染。
  // 九铁律：raw 分值 / 工具名 / 内部键名 / 总分 / 临床诊断词一律不进客户视图。
  var D4A_CATS = ['child_focus','body_signal','adult_recharge','adult_consult','adult_meridian','family_advisor','child_mood','elder_care','emotion_body','dwelling_sync'];
  var D4A_KINDS = {
    c1: ['plan','report','assessment','roster'],
    c2: ['review','schedule'],
    c3: ['review','report','alert']
  };
  var D4A_CLINICAL = /(确诊|诊断|抑郁症|焦虑症|癌症|肿瘤|处方|服药)/g;
  function clientSafeText(s){
    var t = String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ');
    t = t.replace(/(tanwei|wendao|weiyisheng|rootscan|psvc_|wb_fhes_|wy)\b/gi, '');
    t = t.replace(/\b(?:score|sev|raw)\s*[:：=]\s*\d+(?:\.\d+)?/gi, '');
    t = t.replace(/(总分|合计分|score)\s*[:：]?\s*\d*/gi, '');
    t = t.replace(/\d+(?:\.\d+)?\s*(?:分|%|points?)/gi, '');
    t = t.replace(/[（(][^）)]*(?:分|%|raw|score|工具)[^）)]*[）)]/gi, '');
    t = t.replace(D4A_CLINICAL, '');
    t = t.replace(/\b[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+/gi, '');
    return t.replace(/\s+/g, ' ').trim();
  }
  function advisorNid(){
    var u = curUserSafe();
    var e = '';
    try{ e = (typeof entNid === 'function') ? entNid() : ''; }catch(err){ e = ''; }
    return e || ((u && u.id) || '');
  }
  function persvcKeyPrefix(nid){ return P + 'u_' + nid + '_persvc_content_'; }
  function persvcCats(nid){
    var pre = persvcKeyPrefix(nid), out = [];
    try{
      for(var i=0;i<localStorage.length;i++){
        var k = localStorage.key(i);
        if(k && k.indexOf(pre) === 0){
          var cat = k.slice(pre.length);
          if(cat && out.indexOf(cat) < 0) out.push(cat);
        }
      }
    }catch(e){}
    return out;
  }
  function readPersvcContent(cat, nid){
    // 优先复用主链 persvcContentGet（运行时取全局，顶层不触碰）；失败降级按同键族本地读。
    try{
      var fn = g('persvcContentGet');
      if(fn){
        var viaMain = fn(cat);
        if(viaMain && typeof viaMain === 'object') return viaMain;
      }
    }catch(e){}
    try{
      var raw = lsGet(persvcKeyPrefix(nid) + cat);
      if(!raw) return null;
      var o = safeParse(raw, null);
      if(!o || typeof o !== 'object' || Array.isArray(o)) return null;
      if(o.cat && String(o.cat) !== String(cat)) return null;
      if(o.cid && String(o.cid) !== String(nid)) return null;
      return o;
    }catch(e){ return null; }
  }
  function advisorStageKinds(stage, idx){
    var sid = (stage && stage.id) || '';
    var byIndex = 'c' + (Number(idx) >= 0 ? (Number(idx) + 1) : 1);
    return D4A_KINDS[sid] || D4A_KINDS[byIndex] || ['plan','review','report'];
  }
  function advisorContentEntries(stage, idx){
    var nid = advisorNid();
    if(!nid) return [];
    var kinds = advisorStageKinds(stage, idx);
    var cats = D4A_CATS.concat(persvcCats(nid));
    var out = [], seen = {};
    for(var i=0;i<cats.length && out.length<12;i++){
      var rec = null;
      try{ rec = readPersvcContent(cats[i], nid); }catch(e){ rec = null; }
      if(!rec || !rec.steps || typeof rec.steps !== 'object' || Array.isArray(rec.steps)) continue;
      for(var key in rec.steps){
        if(!Object.prototype.hasOwnProperty.call(rec.steps, key)) continue;
        var kind = String(key).split('#')[0];
        if(kinds.indexOf(kind) < 0) continue;
        var st = rec.steps[key];
        if(!st || typeof st !== 'object' || Array.isArray(st)) continue;
        var title = clientSafeText(st.title || '');
        if(!title) continue;
        var at = Number(st.at) || 0;
        var by = clientSafeText(st.by || rec.by || '') || '顾问';
        var dedup = title + '|' + at + '|' + by;
        if(seen[dedup]) continue;
        seen[dedup] = 1;
        out.push({ title:title, at:at, by:by, seq:out.length });
        if(out.length >= 12) break;
      }
    }
    out.sort(function(a,b){ return (b.at - a.at) || (a.seq - b.seq); });
    return out.slice(0, 6);
  }
  function advisorContentHtml(stage, idx){
    var items = [];
    try{ items = advisorContentEntries(stage, idx); }catch(e){ items = []; }
    var h = '<div class="card"><div class="card-title">顾问服务进程与内容</div>';
    if(!items.length) return h + '<div class="empty-tip">顾问尚未录入服务内容</div></div>';
    for(var i=0;i<items.length;i++){
      var it = items[i], when = '时间未记录';
      try{ if(it.at) when = new Date(it.at).toLocaleString(); }catch(e){ when = '时间未记录'; }
      h += '<div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--border)">'
        + '<div style="flex:1;min-width:160px;font-size:14px;color:var(--text)">'+esc(it.title)+'</div>'
        + '<div style="font-size:12px;color:var(--text-light)">'+esc(when)+' · '+esc(it.by)+'</div>'
        + '</div>';
    }
    return h + '</div>';
  }

  function render(){
    var root = null;
    try{ root = document.getElementById('journeyRoot'); }catch(e){ root = null; }
    if(!root) return;
    if(_track === 'f'){
      var fo = loadFamily();
      root.innerHTML = renderShell('f', fo);
    } else {
      var po = loadPersonal(_mid);
      root.innerHTML = renderShell('p', po);
    }
  }
  function renderShell(track, obj){
    var stages = (obj && obj.stages) || [];
    var pct = progressPct(stages);
    var cur = currentStage(stages);
    var isF = track === 'f';
    var h = '<div style="padding:4px 0">';
    // 页头
    h += '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">'
      + '<div style="font-size:16px;font-weight:700;color:var(--text)">我的干预旅程</div>'
      + '<div style="display:flex;gap:6px">'
      + '<button class="mini-btn" data-jtrack="p" style="'+(isF?'':'background:var(--color-brand-deep);color:#fff')+'" onclick="window.__journey.setTrack(\'p\')">个人</button>'
      + '<button class="mini-btn" data-jtrack="f" style="'+(isF?'background:var(--color-brand-deep);color:#fff':'')+'" onclick="window.__journey.setTrack(\'f\')">家庭</button>'
      + '</div></div>'
      + '<div style="font-size:13px;color:var(--text-light);margin-top:8px">总进度 '+pct+'%'
      + (cur ? ' · 当前阶段：'+esc(cur.period)+' · '+esc(cur.goal) : '')
      + '</div>'
      + '<div style="height:8px;background:#EEF2F1;border-radius:999px;overflow:hidden;margin-top:6px"><div style="height:100%;width:'+pct+'%;background:#279C8C;border-radius:999px"></div></div>'
      + '</div>';
    // 时间轴
    h += '<div class="card"><div class="card-title">阶段时间轴</div>' + timelineHtml(stages) + '</div>';
    // 当前阶段动作清单
    h += '<div class="card"><div class="card-title">当前阶段 · 动作清单</div>' + actionsHtml(cur, track) + '</div>';
    // 追踪指标
    h += metricsHtml(obj);
    // D4a 路线A：顾问服务进程与内容（仅个人 uid 轨）
    if(!isF) h += advisorContentHtml(cur, stages.indexOf(cur));
    // 家庭轨成员矩阵
    if(isF) h += matrixHtml(obj);
    // 底部动作
    h += '<div class="card"><div class="card-title">更多</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + '<button class="mini-btn" onclick="window.__journey.__openPlan()">查看顾问方案</button>'
      + '<button class="mini-btn" onclick="window.__journey.__openReport()">查看报告</button>'
      + '<button class="mini-btn" onclick="window.__journey.__reassess()">复评 / 再测评</button>'
      + '</div></div>';
    h += '</div>';
    return h;
  }

  // ---------- 交互回调 ----------
  function onCheckin(btn){
    var stageId = btn && btn.getAttribute ? btn.getAttribute('data-jstage') : null;
    var actId = btn && btn.getAttribute ? btn.getAttribute('data-jact') : null;
    if(!stageId || !actId) return;
    markActionCheckin(_mid, stageId, actId);
    if(_track === 'f') saveFamily(_cache.f); else savePersonal(_mid, _cache.p);
    render();
  }
  function whySheet(text){
    if(typeof window.__homeia === 'object' && typeof window.__homeia.openFullSheet === 'function'){
      window.__homeia.openFullSheet('为什么做这件事', function(){
        return '<div style="padding:12px;font-size:14px;line-height:1.8;color:var(--text)">'
          + '<p>「'+esc(text)+'」来自你的报告草案与已有测评短板。</p>'
          + '<p>这一步是为了用最小可执行动作，逐步改善你最需要关注的方向；坚持打卡并在复评时回看变化。</p>'
          + '<p style="color:var(--text-light);font-size:13px">说明：这里展示的是行动建议，不是医学诊断，也不展示原始分值。</p>'
          + '</div>';
      });
    }
  }
  function openPlanSheet(){
    var snap = readSnap();
    if(typeof window.__homeia === 'object' && typeof window.__homeia.openFullSheet === 'function'){
      window.__homeia.openFullSheet('顾问方案', function(){
        var op = (snap && snap.op) || {};
        var html = '<div style="padding:12px;font-size:14px;line-height:1.8;color:var(--text)">'
          + '<p><b>顾问建议：</b>'+esc(op.main || op.advice || '顾问尚未填写建议，可联系顾问了解。')+'</p>'
          + '<p style="font-size:13px;color:var(--text-light)">完整方案请见「画像与报告」。</p>'
          + '</div>';
        return html;
      });
    }
  }
  function openReportSheet(){
    // 复用报告页：跳到 report 一级目录
    try{ if(typeof switchHomeSub === 'function') switchHomeSub('report'); }catch(e){}
  }
  function reassess(){
    // 复评/再测评：跳回测评面板
    try{ if(typeof switchTab === 'function') switchTab('quiz'); }catch(e){}
  }

  // ---------- 导出 ----------
  function setTrack(t){
    _track = (t === 'f') ? 'f' : 'p';
    try{ lsSet(P + 'journey_track', _track); }catch(e){}
    render();
  }
  function openJourney(){
    try{ if(typeof switchHomeSub === 'function') switchHomeSub('journey'); }
    catch(e){ try{ render(); }catch(e2){} }
  }
  function initTrack(){
    var t = lsGet(P + 'journey_track');
    _track = (t === 'f') ? 'f' : 'p';
  }
  initTrack();

  window.__journey = {
    render: render,
    setTrack: setTrack,
    openJourney: openJourney,
    planStepsFromSnap: planStepsFromSnap,
    // 内部回调暴露（供 DOM onclick 调用，不计入四导出契约）
    __onCheckin: onCheckin,
    __why: whySheet,
    __openPlan: openPlanSheet,
    __openReport: openReportSheet,
    __reassess: reassess,
    __advisorContentHtml: advisorContentHtml,
    __advisorContentEntries: advisorContentEntries
  };

  // ==================== 路线B S1：客户回执签署 + 服务进程流水（relay 零改） ====================
  // 合规基线：签署=业务确认动作，零新增健康采集；签署人=cloudUid() 数字守卫；
  //          时间=relay serverTs 回填（不依赖客户端时钟）；rid 复用既有交付键 ID。
  var RCPT_MAP_LABEL = { weekly:'长辈周报', brief:'月度简报', meeting:'家庭纪要', gift:'孝心礼盒' };
  var SVC_STATUS_CN = { wait_pay:'待付款', running:'服务中', done:'已完成', cancel:'已取消' };
  var SVC_STAGE_IDX = { wait_pay:0, running:1, done:2 };
  var SVC_KIND_CN = { plan:'方案', report:'报告', assessment:'评估', roster:'清单', review:'回顾', schedule:'安排', alert:'提示' };
  var _rcptDeco = null;
  var _svcFetched = false;

  // cloudUid 数字守卫：非数字 / 未登录一律 fail-closed（不写、不展示假成功）
  function cloudUidSafe(){
    try{
      var fn = g('cloudUid');
      var v = fn ? fn() : null;
      var s = String(v == null ? '' : v);
      return (/^\d+$/).test(s) ? s : '';
    }catch(e){ return ''; }
  }
  function receiptKey(uid, mid){ return P + 'u_' + uid + '_receipt_' + String(mid); }
  function readReceiptObj(uid, mid){
    try{
      var o = safeParse(lsGet(receiptKey(uid, mid)), null);
      if(!o || typeof o !== 'object' || Array.isArray(o)) return null;
      return o;
    }catch(e){ return null; }
  }
  function receiptStatus(uid, mid){
    var o = readReceiptObj(uid, mid);
    if(!o) return 'pending';
    return (o.status === 'signed' || o.status === 'revoked') ? o.status : 'pending';
  }
  // 服务端授时：pushSelfCloud 成功后 relay 的 serverTs 由主链回填到 _ktsRead[key]
  function serverTsSafe(key){
    try{
      var m = call('_ktsRead') || {};
      var v = Number(m[key]) || 0;
      return v > 0 ? v : 0;
    }catch(e){ return 0; }
  }
  function writeReceiptRec(uid, mid, status, ts){
    var key = receiptKey(uid, mid);
    var t = Number(ts) > 0 ? Number(ts) : 0;
    var obj = {
      v: 1,
      kind: 'customer_receipt',
      rid: String(mid),
      targetKey: 'dlv_' + String(mid),
      signerUid: String(uid),
      signTs: t,
      consent: true,
      status: status,
      ver: t
    };
    var raw = JSON.stringify(obj);
    try{
      if(typeof w3dlvSet === 'function') w3dlvSet(key, raw);
      else _syncWriteSafe(key, raw);
    }catch(e){ _syncWriteSafe(key, raw); }
    return obj;
  }
  function pushCloudSafe(){
    try{ call('pushSelfCloud'); }catch(e){}
  }
  function actReceipt(mid, action){
    var uid = cloudUidSafe();
    if(!uid){ try{ call('showToast','请先登录后再签署'); }catch(e){} return; }
    var status = (action === 'revoke') ? 'revoked' : 'signed';
    var key = receiptKey(uid, mid);
    var ts0 = serverTsSafe(key);
    writeReceiptRec(uid, mid, status, ts0);
    pushCloudSafe();
    // 回填：serverTs 到达后回写 signTs/ver 再推一次，确保云端与本地授时一致
    setTimeout(function(){
      var ts1 = serverTsSafe(key);
      if(ts1 > 0 && ts1 !== ts0){
        writeReceiptRec(uid, mid, status, ts1);
        pushCloudSafe();
      }
      decorateReceipt();
    }, 1200);
    try{ call('closeModal'); }catch(e){}
    try{ call('showToast', status === 'signed' ? '已确认收到并签署' : '已撤回签署'); }catch(e){}
    decorateReceipt();
  }
  function askReceipt(mid, action){
    var uid = cloudUidSafe();
    if(!uid){ try{ call('showToast','请先登录后再签署'); }catch(e){} return; }
    var cur = receiptStatus(uid, mid);
    var st = (action === 'sign' || action === 'revoke') ? action : (cur === 'signed' ? 'revoke' : 'sign');
    var label = (st === 'sign') ? '确认收到并签署' : '撤回签署';
    var tip = (st === 'sign')
      ? '这是对服务交付的业务确认，不构成健康信息采集。确认后将记录你的签署。'
      : '撤回后状态标记为已撤回，原签署记录保留可追溯。';
    var html = '<div style="font-size:16px;font-weight:700;color:var(--text)">'+esc(label)+'？</div>'
      + '<div style="font-size:13px;color:var(--text-light);margin:10px 0 14px;line-height:1.7">'+esc(tip)+'</div>'
      + '<div class="modal-actions">'
      + '<button class="btn-cancel" onclick="closeModal()">取消</button>'
      + '<button class="btn-pri" style="background:#279C8C" onclick="window.__journey.__rcptAct(\''+attr(mid)+'\',\''+st+'\')">'+esc(label)+'</button>'
      + '</div>';
    try{ call('modal', html); }catch(e){}
  }
  function dlvMidList(){
    var out = [];
    try{
      if(typeof load !== 'function' || typeof KEYS === 'undefined' || !KEYS.syncReport) return out;
      var sr = load(KEYS.syncReport) || {};
      var dlv = (sr.snap && sr.snap.deliverables) || {};
      for(var t in dlv){
        if(Object.prototype.hasOwnProperty.call(dlv,t)) out.push(String(t));
      }
    }catch(e){}
    return out;
  }
  function decorateReceipt(){
    try{
      var box = document.getElementById('fhesDlvRcpt');
      if(!box) return;
      // 已装饰则不再写 DOM，避免 MutationObserver 自触发死循环
      if(box.querySelector('[data-rcpt-deco]')) return;
      var uid = cloudUidSafe();
      if(!uid) return;
      var mids = dlvMidList();
      if(!mids.length) return;
      var h = '<div data-rcpt-deco="1" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">'
        + '<div style="font-size:13px;font-weight:600;color:var(--text);margin-bottom:6px">交付回执确认</div>';
      for(var i=0;i<mids.length;i++){
        var mid = mids[i];
        var st = receiptStatus(uid, mid);
        var label = clientSafeText(RCPT_MAP_LABEL[mid] || mid) || '服务交付';
        var btn = '';
        if(st === 'signed'){
          btn = '<span style="color:#279C8C;font-size:12px">已签署</span> '
            + '<button class="mini-btn" onclick="window.__journey.__rcptAsk(\''+attr(mid)+'\',\'revoke\')">撤回签署</button>';
        }else if(st === 'revoked'){
          btn = '<span style="color:#94A3B8;font-size:12px">已撤回</span> '
            + '<button class="mini-btn" onclick="window.__journey.__rcptAsk(\''+attr(mid)+'\',\'sign\')">重新签署</button>';
        }else{
          btn = '<button class="mini-btn" onclick="window.__journey.__rcptAsk(\''+attr(mid)+'\',\'sign\')">确认收到并签署</button>';
        }
        h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0">'
          + '<div style="flex:1;min-width:120px;font-size:13px;color:var(--text)">'+esc(label)+'</div>'
          + btn + '</div>';
      }
      h += '</div>';
      box.insertAdjacentHTML('beforeend', h);
    }catch(e){}
  }
  function bootReceipt(){
    var box = null;
    try{ box = document.getElementById('fhesDlvRcpt'); }catch(e){}
    if(!box){
      if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootReceipt, {once:true});
      else setTimeout(bootReceipt, 250);
      return;
    }
    if(typeof MutationObserver === 'function'){
      try{
        _rcptDeco = new MutationObserver(function(){ decorateReceipt(); });
        // 只听 childList/subtree：style.display 的 attributes 变化不触发，避免噪声
        _rcptDeco.observe(box, { childList:true, subtree:true });
      }catch(e){ _rcptDeco = null; }
    }
    if(!_rcptDeco) setInterval(decorateReceipt, 1500);
    decorateReceipt();
  }

  // ---- svc_ 服务进程流水（只读展示；字段全部来自 station.svc 既有结构） ----
  function svcRecordsLocal(){
    var uid = cloudUidSafe();
    var out = [], seen = {};
    if(!uid) return out;
    var pre = P + 'u_' + uid + '_svc_';
    try{
      for(var i=0;i<localStorage.length;i++){
        var k = localStorage.key(i);
        if(!k || k.indexOf(pre) !== 0) continue;
        if(k === pre + 'ledger') continue;
        var o = safeParse(lsGet(k), null);
        if(!o || typeof o !== 'object' || Array.isArray(o)) continue;
        if(o.kind && String(o.kind) !== 'svc_progress') continue;
        var id = String(o.id || k);
        if(seen[id]) continue;
        seen[id] = 1;
        out.push(o);
      }
    }catch(e){}
    return out;
  }
  function svcFetchCloud(){
    var uid = cloudUidSafe();
    if(!uid || !cloudReadySafe()) return;
    try{
      if(typeof apiGet !== 'function') return;
      apiGet('/api/all').then(function(db){
        var subs = (db && db.submits) || {};
        var hit = false;
        for(var k in subs){
          if(!Object.prototype.hasOwnProperty.call(subs,k)) continue;
          if(k.indexOf('svc_') !== 0) continue;
          var rec = subs[k];
          if(!rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
          var cid = String(rec.cid || '');
          if(cid && cid !== uid && cid !== entNidSafe()) continue;
          _syncWriteSafe(P + 'u_' + uid + '_' + k, JSON.stringify(rec));
          hit = true;
        }
        if(hit && typeof window.__journey === 'object' && typeof window.__journey.render === 'function') window.__journey.render();
      }).catch(function(){});
    }catch(e){}
  }
  function renderSvcProgress(stages){
    var recs = svcRecordsLocal();
    var h = '<div class="card"><div class="card-title">服务进程流水</div>';
    if(!recs.length) return h + '<div class="empty-tip">暂无服务进程记录</div></div>';
    for(var i=0;i<recs.length && i<8;i++){
      var r = recs[i];
      var idx = SVC_STAGE_IDX[r.status];
      if(idx === undefined) idx = 0;
      var stage = (stages && stages[idx]) ? stages[idx] : null;
      var kinds = advisorStageKinds(stage, idx);
      var stTxt = SVC_STATUS_CN[r.status] || clientSafeText(r.status) || '进行中';
      h += '<div style="padding:10px 0;border-bottom:1px solid var(--border)">'
        + '<div style="font-size:14px;font-weight:600;color:var(--text)">服务进展 · '+esc(stTxt)+'</div>'
        + '<div style="font-size:12px;color:var(--text-light);margin-top:3px">'
        + (r.paidDate ? '起始 '+esc(clientSafeText(r.paidDate))+' · ' : '')
        + (r.doneDate ? '完成 '+esc(clientSafeText(r.doneDate))+' · ' : '')
        + (r.next ? '下一步 '+esc(clientSafeText(r.next)) : '')
        + '</div>';
      var prog = Array.isArray(r.prog) ? r.prog : [];
      var pstr = [];
      for(var p=0;p<prog.length && p<kinds.length;p++){
        pstr.push((SVC_KIND_CN[kinds[p]] || '服务项') + (prog[p] ? '✓' : '○'));
      }
      if(pstr.length) h += '<div style="font-size:12px;color:var(--text-light);margin-top:4px">'+esc(pstr.join(' · '))+'</div>';
      var logs = Array.isArray(r.logs) ? r.logs : [];
      for(var j=0;j<logs.length && j<4;j++){
        var txt = clientSafeText(logs[j] && logs[j].txt);
        if(!txt) continue;
        h += '<div style="font-size:12px;color:var(--text);margin-top:4px">· '+esc(txt)
          + ((logs[j] && logs[j].by) ? ' <span style="color:var(--text-light)">'+esc(clientSafeText(logs[j].by))+'</span>' : '')
          + '</div>';
      }
      h += '</div>';
    }
    return h + '</div>';
  }

  // 暴露回调供 DOM onclick 调用（不计入四导出契约）
  window.__journey.__rcptAsk = askReceipt;
  window.__journey.__rcptAct = actReceipt;
  window.__journey.__rcptDecorate = decorateReceipt;
  window.__journey.__renderSvcProgress = renderSvcProgress;

  // 挂载服务进程流水到旅程页 renderShell（主 HTML 零增字节）
  var _origShell = renderShell;
  renderShell = function(track, obj){
    var html = _origShell.apply(null, arguments);
    try{
      if(track !== 'f'){
        var stages = (obj && obj.stages) || [];
        var tail = renderSvcProgress(stages);
        html = html.replace(/<\/div>$/, tail + '</div>');
      }
    }catch(e){}
    return html;
  };
  // 旅程页首渲染拉一次 svc_ 云端记录；成功后再渲染由闸门拦截，不循环
  var _origRender = window.__journey.render;
  window.__journey.render = function(){
    if(!_svcFetched){ _svcFetched = true; svcFetchCloud(); }
    return _origRender.apply(this, arguments);
  };
  bootReceipt();
})();
