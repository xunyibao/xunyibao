/* FHES EVAL-P0-BASE V1 — 六套评分方向/标尺归一 + 统一快照键读写 + pushSelfCloud 非侵入包装
 * 依赖（均为加载时已存在的全局）：window.pushSelfCloud / entNid / save / 各旧槽取值函数 / localStorage
 * 本件不写任何原算法；全部失败隔离；纯归一函数不写 localStorage。
 */
(function(){
  var ALGO = 'EVAL-P0-BASE-V1';
  /* 与真源 :1011 PREFIX='wb_fhes_' / :1034 isSyncKey 的 'u_'+nid+'_' 判据逐字同源；不挂 window */
  var PREFIX = 'wb_fhes_u_';
  var SNAP_INFIX = '_evalsnap_';

  function isNum(v){ return (typeof v === 'number') && isFinite(v); }
  function clamp(n,lo,hi){ return Math.max(lo,Math.min(hi,n)); }
  function round(n){ return Math.round(n); }
  function EMPTY(){ return {health:null,raw:null,noData:true}; }
  function withEmpty(extra){
    var o = EMPTY();
    if(extra) for(var k in extra){ if(Object.prototype.hasOwnProperty.call(extra,k)) o[k]=extra[k]; }
    return o;
  }
  /* 失衡类反向：v=满标→0 健康；v=0→100 健康 */
  function healthFromImbalance(v,full){
    if(!isNum(v)||!isNum(full)||!(full>0)) return null;
    return clamp(round(100*(1-v/full)),0,100);
  }

  /* ① LEI 生活化指数：正向 0–100 直通；必须先判 noData（total=0 陷阱） */
  function normLei(x){
    if(!x || x.noData || !isNum(x.total)) return EMPTY();
    return {
      health: clamp(round(x.total),0,100),
      raw: {total:x.total, subs:x.subs, tierName:x.tierName},
      noData: false
    };
  }

  /* ② 六维家庭 Gate：正向，dims 各 0–100，轴值取 total */
  function normGate(x){
    if(!x || !x.dims) return withEmpty({dims:null});
    var d={}, any=false;
    for(var k in x.dims){
      if(!Object.prototype.hasOwnProperty.call(x.dims,k)) continue;
      var s = x.dims[k] && x.dims[k].score;
      d[k] = isNum(s) ? clamp(round(s),0,100) : null;
      if(d[k]!==null) any=true;
    }
    if(!any) return withEmpty({dims:d});
    return {
      health: isNum(x.total)?clamp(round(x.total),0,100):null,
      dims: d,
      noData: false,
      raw: {total:x.total, redflags:x.redflags, top2:x.top2, tier:x.tier, level:x.level, ver:x.ver}
    };
  }

  /* ③ 六链（顾问端 getFhesDimAbn 六维关注度）：反向；cov 三态判据防假绿 */
  function normChain6(arr){
    if(!Array.isArray(arr)) return withEmpty({dims:null});
    var d={}, any=false;
    for(var i=0;i<arr.length;i++){
      var x = arr[i] || {};
      var cov = x.cov || [];
      var hit = x.hit || 0;
      var sc = x.score;
      if(!cov.length){ d[x.k]=null; continue; }          // 未核查 → 真·缺数据
      if(hit<=0){ d[x.k]=100; any=true; continue; }       // 已核查未提示关注 → 健康 100
      if(!isNum(sc)){ d[x.k]=null; continue; }
      d[x.k] = clamp(100-round(sc),0,100); any=true;      // 反向：100-关注度
    }
    if(!any) return withEmpty({dims:d});
    return {dims:d, noData:false, raw:{dimAbn:arr}};      // 不硬造 46 子维
  }

  /* ④ 五层精密能量场：反向，每层满 15 / balance 满 30 / total 满 90 */
  function normLayer(x){
    if(!x || !x.scores){
      var p = proxyLayerForCurrent();
      if(!p || !p.scores) return withEmpty({dims:null});
      x = p;
    }
    var FULL = {body:15, sense:15, action:15, social:15, balance:30};
    var d={}, any=false;
    for(var k in x.scores){
      if(!Object.prototype.hasOwnProperty.call(x.scores,k)) continue;
      d[k] = healthFromImbalance(x.scores[k], FULL[k]!=null?FULL[k]:15);
      if(d[k]!==null) any=true;
    }
    if(!any) return withEmpty({dims:d});
    return {
      health: healthFromImbalance(x.total,90),
      dims: d,
      noData: false,
      raw: {layerScores:x.scores, total:x.total, imbalanced:x.imbalanced}
    };
  }

  /* ⑤ 六根（18 题）：反向，每根满 15 / total 满 90 */
  function normLiugen(x){
    if(!x || !x.scores) return withEmpty({dims:null});
    var d={}, any=false;
    for(var k in x.scores){
      if(!Object.prototype.hasOwnProperty.call(x.scores,k)) continue;
      d[k] = healthFromImbalance(x.scores[k],15);
      if(d[k]!==null) any=true;
    }
    if(!any) return withEmpty({dims:d});
    return {
      health: healthFromImbalance(x.total,90),
      dims: d,
      noData: false,
      raw: {scores:x.scores, total:x.total, imbalanced:x.imbalanced, level:x.level}
    };
  }

  /* ⑥ 三魂七魄：正向六指数 + 魂魄十值保 src（三路异源，不跨路强比） */
  function normTanwei(x){
    if(!x) return withEmpty({indices:null, hunpo:null});
    var idx={}, any=false;
    var arr = x.indices || [];
    for(var i=0;i<arr.length;i++){
      var it = arr[i] || {};
      idx[it.key] = (it.noData || !isNum(it.score)) ? null : clamp(round(it.score),0,100);
      if(idx[it.key]!==null) any=true;
    }
    var hp={};
    var hv = (x.hunpoOf && x.hunpoOf.vals) || x.hunpo || null;
    if(hv) for(var k in hv){ if(Object.prototype.hasOwnProperty.call(hv,k)) hp[k] = isNum(hv[k])?clamp(round(hv[k]),0,100):null; }
    if(!any && !Object.keys(hp).length) return withEmpty({indices:idx, hunpo:hp});
    return {
      indices: idx,
      hunpo: hp,
      hunpoSrc: (x.hunpoOf&&x.hunpoOf.src)||x.hunpoSrc||null,
      noData: false,
      raw: {indices:x.indices, hunpo:hv, total:x.total}
    };
  }

  /* 纯函数：六套归一，零 localStorage 写、零抛错 */
  function normalizeEvalProfile(snap){
    snap = snap || {};
    return {
      v: 1,
      algoVer: ALGO,
      ts: Date.now(),
      lei: normLei(snap.lei),
      gate: normGate(snap.gate),
      chain6: normChain6(snap.dimAbn),
      layer: normLayer(snap.layer),
      liugen: normLiugen(snap.liugen),
      tanwei: normTanwei(snap.tanwei)
    };
  }

  function currentMid(){
    try{ return (window.quizState && window.quizState.memberId) || null; }catch(e){ return null; }
  }
  function g(name){
    try{
      if(typeof window[name]==='function') return window[name];
      if(typeof globalThis!=='undefined' && typeof globalThis[name]==='function') return globalThis[name];
    }catch(e){}
    return null;
  }
  function call(name,arg){
    var f = g(name);
    if(!f) return null;
    try{ return f(arg); }catch(e){ return null; }
  }
  /* U5：proxyLayerScore 缺数据兜底 mid 取 quizState.memberId||null（无则 null） */
  function proxyLayerForCurrent(){
    try{
      var f = g('proxyLayerScore');
      if(!f) return null;
      var tw = call('memberTanwei', currentMid() || 'me');
      return f(tw && tw.indices);
    }catch(e){ return null; }
  }

  /* 六套旧槽只读采集（架构 §5.4）；逐个 try/catch，失败该槽 null */
  function collectRawSlots(mid){
    mid = mid || currentMid() || 'me';
    var snap = {lei:null, gate:null, dimAbn:null, layer:null, liugen:null, tanwei:null};
    try{
      var ev = call('clientLeiEvidence',mid);
      if(ev!=null) snap.lei = call('computeLEI',ev);
    }catch(e){}
    try{
      var a = call('memberAssessSnap',mid);
      if(a && typeof a==='object') snap.gate = a.gate || (a.dims?a:null);
    }catch(e){}
    if(!snap.gate){
      try{
        var fid = (window.quizState && window.quizState.fid) || null;
        if(fid && typeof localStorage!=='undefined'){
          var rawGate = localStorage.getItem('wb_fhes_fid_'+fid+'_gate');
          if(rawGate) snap.gate = JSON.parse(rawGate);
        }
      }catch(e){}
    }
    try{
      var r = call('rptSnapOf',mid);
      if(r && typeof r==='object') snap.dimAbn = r.dimAbn || null;
    }catch(e){}
    try{ snap.tanwei = call('memberTanwei',mid); }catch(e){}
    try{ snap.layer = call('layerScore',mid); }catch(e){}
    if(!snap.layer || !snap.layer.scores){
      var pf = g('proxyLayerScore');
      if(pf){ try{ snap.layer = pf(snap.tanwei && snap.tanwei.indices); }catch(e){} }
    }
    try{ snap.liugen = call('liugenScore',mid); }catch(e){}
    if(snap.tanwei && typeof snap.tanwei==='object'){
      try{
        var hp = call('hunpoOf',mid);
        snap.tanwei = {
          indices: snap.tanwei.indices,
          hunpoOf: hp,
          hunpo: snap.tanwei.hunpo,
          hunpoSrc: snap.tanwei.hunpoSrc,
          total: snap.tanwei.total
        };
      }catch(e){}
    }
    return snap;
  }

  /* 稳定序列化用于幂等签名；排除 snap.ts 与 normalized.ts */
  function stable(v){
    if(v===null || typeof v!=='object') return JSON.stringify(v);
    if(Array.isArray(v)){
      var parts=[];
      for(var i=0;i<v.length;i++) parts.push(stable(v[i]));
      return '['+parts.join(',')+']';
    }
    var ks=Object.keys(v).sort(), out=[];
    for(var j=0;j<ks.length;j++) out.push(JSON.stringify(ks[j])+':'+stable(v[ks[j]]));
    return '{'+out.join(',')+'}';
  }
  /* 递归剥离 ts（含 snap.ts / normalized.ts / 旧槽自带 ts），只比较评分内容，确保高频防抖幂等 */
  function stripTs(v){
    if(v===null || typeof v!=='object') return v;
    if(Array.isArray(v)){
      var a=[];
      for(var i=0;i<v.length;i++) a.push(stripTs(v[i]));
      return a;
    }
    var o={};
    for(var k in v){
      if(!Object.prototype.hasOwnProperty.call(v,k)) continue;
      if(k==='ts') continue;
      o[k]=stripTs(v[k]);
    }
    return o;
  }
  function sig(s){
    try{
      /* 先经 JSON 往返，与 localStorage 实际落盘形态对齐（undefined 键会被丢弃），再剥离 ts */
      var o = JSON.parse(JSON.stringify({normalized:(s && s.normalized), raw:(s && s.raw)}));
      return stable(stripTs(o));
    }catch(e){ return ''; }
  }

  /* 单一写入口：未登录不写；异常全吞；内容无变化跳过 save（防 pushSelfCloud 高频防抖反复写脏） */
  function commitEvalSnap(mid){
    try{
      if(typeof entNid!=='function') return null;
      var nid = entNid();
      if(!nid) return null;
      mid = mid || currentMid() || 'me';
      var snap = collectRawSlots(mid);
      var normalized = normalizeEvalProfile(snap);
      var key = PREFIX + nid + SNAP_INFIX + mid;
      var val = {v:1, mid:mid, normalized:normalized, raw:snap, algoVer:ALGO, ts:Date.now()};
      try{
        var oldRaw = localStorage.getItem(key);
        if(oldRaw){
          var old = JSON.parse(oldRaw);
          if(old && old.v===1 && old.algoVer===ALGO && sig(old)===sig(val)) return key;
        }
      }catch(e){}
      if(typeof save!=='function') return null;
      save(key,val);
      return key;
    }catch(e){ return null; }
  }

  /* 缺失/损坏回退旧槽现场重算，只拼 snap 调归一，不写键 */
  function rebuildFromOldSlots(mid){
    mid = mid || currentMid() || 'me';
    try{
      var snap = collectRawSlots(mid);
      return {v:1, mid:mid, normalized:normalizeEvalProfile(snap), raw:snap, algoVer:ALGO, ts:Date.now()};
    }catch(e){
      return {v:1, mid:mid, normalized:normalizeEvalProfile(null), raw:null, algoVer:ALGO, ts:Date.now()};
    }
  }

  /* 单一读取口：新键优先，校验 v/algoVer/mid/normalized；失败回退旧槽，不抛错 */
  function readEvalSnap(mid){
    mid = mid || currentMid() || 'me';
    try{
      var nid = (typeof entNid==='function') ? entNid() : '';
      if(nid && typeof localStorage!=='undefined'){
        var raw = localStorage.getItem(PREFIX + nid + SNAP_INFIX + mid);
        if(raw){
          var o = JSON.parse(raw);
          if(o && o.v===1 && o.algoVer===ALGO && o.mid===mid && o.normalized) return o;
        }
      }
    }catch(e){}
    return rebuildFromOldSlots(mid);
  }

  window.FHES_EVAL = {
    ALGO: ALGO,
    normalizeEvalProfile: normalizeEvalProfile,
    commitEvalSnap: commitEvalSnap,
    readEvalSnap: readEvalSnap,
    rebuildFromOldSlots: rebuildFromOldSlots
  };
})();

/* 方案 X：非侵入包装全局 pushSelfCloud（必须在 rx-shelf 引用行之后加载）。
 * 所有真实上云路径经此包装；写入口仍唯一在 commitEvalSnap；rx-shelf/六函数/主包算法零改。 */
(function(){
  var _orig = (typeof window.pushSelfCloud==='function') ? window.pushSelfCloud : null;
  if(!_orig) return;
  window.pushSelfCloud = function(){
    try{ if(window.FHES_EVAL) FHES_EVAL.commitEvalSnap((window.quizState&&quizState.memberId)||'me'); }catch(e){}
    return _orig.apply(this, arguments);
  };
})();
