// V4 顾问端业务总览 · 追加覆盖块（原字节逐字保留）
const fs = require('fs');
const vm = require('vm');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

const inject = String.raw`
/* ===== FHES 顾问端 业务总览 V4.0 ===== */
(function(){
  var D=document, S=(typeof state!=='undefined')?state:null;
  var painting=false,lastKey='';
  function hsc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]})}
  function cid(){return String((S&&(S.profCid||S.curCid))||'')}
  function cur(){
    var cs=(S&&S.clients)||[],id=cid();
    for(var i=0;i<cs.length;i++){if(cs[i]&&String(cs[i].id)===id)return cs[i]}
    return cs.length?cs[0]:null;
  }
  function dfmt(ts){if(!ts)return '暂无';try{var d=new Date(ts);return isNaN(d.getTime())?'暂无':d.toLocaleDateString('zh-CN')}catch(e){return '暂无'}}
  function cParseSafe(x){try{return typeof x==='string'?JSON.parse(x):x}catch(e){return null}}
  function recs(c){
    var out=[];
    try{
      var fam=cParseSafe(c&&c.cloudFamily);
      var gs=(typeof fhesGroupsOf==='function')?fhesGroupsOf(fam):((typeof famGroupsOf==='function')?famGroupsOf(fam):[]);
      (gs||[]).forEach(function(g){(g.reportsHistory||[]).forEach(function(r){if(r&&r.snapshot&&typeof r.snapshot.score==='number')out.push(r)})});
    }catch(e){}
    out.sort(function(a,b){return ((b.ts||b.at)||0)-((a.ts||a.at)||0)});
    return out;
  }
  function cqCount(c){
    var n=0;
    try{var d=S&&S.cqData&&S.cqData[String(c&&c.id)];if(d)Object.keys(d).forEach(function(g){var q=d[g]||{};Object.keys(q).forEach(function(k){if(q[k]!=='na')n++})})}catch(e){}
    return n;
  }
  function stages(c){
    var out=[false,false,false];
    try{if(typeof hubStages==='function'){var st=hubStages(c);if(st){out=[!!st.tanwei,!!st.wendao,!!st.weiyisheng];return out}}}catch(e){}
    try{var k=(typeof consMemberKinds==='function')?consMemberKinds(c,'me'):{};if(k)out=[!!k.tanwei,!!k.wendao,!!k.weiyisheng]}catch(e){}
    return out;
  }
  function books(){
    var all=(S&&S.books)||[],o={all:all.length,pend:0,salon:0,anom:0,ai:0};
    all.forEach(function(b){
      if(!b)return;
      if(b.status==='pending')o.pend++;
      if(b.kind==='wendao_salon')o.salon++;
      if(b.kind==='anomaly'||b.kind==='anomaly_handled')o.anom++;
      if(b.aiUnsolved&&b.status!=='done'&&b.status!=='cancelled')o.ai++;
    });
    return o;
  }
  function audits(){
    var o={draft:0,pending_review:0,in_review:0,published:0,reopened:0};
    ((S&&S.clients)||[]).forEach(function(c){if(c&&Object.prototype.hasOwnProperty.call(o,c.auditStatus))o[c.auditStatus]++});
    return o;
  }
  function fams(c){
    var o={groups:0,members:0,uniq:0,minors:0,noPhone:0,ts:0},seen={};
    try{
      var fam=cParseSafe(c&&c.cloudFamily);
      var gs=(typeof fhesGroupsOf==='function')?fhesGroupsOf(fam):((typeof famGroupsOf==='function')?famGroupsOf(fam):[]);
      (gs||[]).forEach(function(g){
        o.groups++;
        var ms=(typeof famAliveMembers==='function')?famAliveMembers(g):(g.members||[]);
        (ms||[]).forEach(function(m){
          o.members++;
          if(m.id&&!seen[m.id]){seen[m.id]=1;o.uniq++}
          if(m.isMinor)o.minors++;
          if(!m.phone)o.noPhone++;
        });
      });
      o.ts=(c&&c.cloudFamilyTs)||0;
    }catch(e){}
    return o;
  }
  function btn(label,fn){return '<button type="button" onclick="'+fn+'">'+hsc(label)+'</button>'}
  function snapshot(){
    var c=cur(),r=recs(c),b=books(),a=audits(),f=fams(c),st=stages(c);
    return [cid(),cqCount(c),r.length,r.length?dfmt((r[0].ts||r[0].at)):'',st.join(','),b.all,b.pend,b.salon,b.anom,b.ai,a.pending_review,a.in_review,a.published,a.reopened,f.groups,f.members,f.uniq,f.minors,f.noPhone].join('|');
  }
  function html5(){
    var c=cur(),id=hsc(cid()),r=recs(c),b=books(),a=audits(),f=fams(c),st=stages(c);
    var h='<div class="advbiz-h">业务总览 · 报告 / 预约活动 / 码 / 审核 / 家庭（数据源：本机与云端真源，不推算）</div>';
    h+='<div class="advbiz-grid">';
    // ① 报告与进程
    h+='<div class="advbiz-card"><div class="advbiz-t"><span>① 报告与进程</span><span>FHES 三线</span></div>'
      +'<div class="advbiz-line">客户快测：<b>'+cqCount(c)+' 项已答</b> · '+(c&&c.cqDone?'已完成':'进行中')+'</div>'
      +'<div class="advbiz-line">家庭六维：<b>'+r.length+' 次复测</b> · 最近 '+dfmt(r.length?(r[0].ts||r[0].at):0)+'</div>'
      +'<div class="advbiz-line">五层能量场：家能量周自查与趋势中心八视图（共享码查阅）</div>'
      +'<div class="advbiz-line">进程：'+(st[0]?'✓':'○')+' 探微 '+(st[1]?'✓':'○')+' 问道 '+(st[2]?'✓':'○')+' 日新</div>'
      +'<div class="advbiz-btns">'+btn('快测','window.advBizGo(\'assess\',\'qtest\')')+btn('周自查/趋势','window.advBizGo(\'assess\',\'wec\')')+btn('报告查询','window.advBizGo(\'assess\',\'reports\')')+'</div></div>';
    // ② 预约与活动
    h+='<div class="advbiz-card"><div class="advbiz-t"><span>② 预约与活动</span><span>服务进程</span></div>'
      +'<div class="advbiz-line">预约 <b>'+b.all+'</b> 条 · 待确认 <b class="advbiz-warn">'+b.pend+'</b> · AI未接 <b class="advbiz-warn">'+b.ai+'</b></div>'
      +'<div class="advbiz-line">沙龙留资 <b>'+b.salon+'</b> · 异常池 <b>'+b.anom+'</b></div>'
      +'<div class="advbiz-btns">'+btn('预约中心','window.advBizGo(\'workqueue\',\'booking\')')+btn('沙龙活动','window.advBizGo(\'acts\',\'salonev\')')+btn('客户打卡','window.advBizGo(\'acts\',\'checkin\')')+btn('异常池','window.advBizGo(\'acts\',\'anomaly\')')+btn('服务交付','window.advBizGo(\'paidsvc\',\'delivery\')')+'</div></div>';
    // ③ 码全流程
    h+='<div class="advbiz-card"><div class="advbiz-t"><span>③ 码全流程</span><span>生成→发放→记录→使用</span></div>'
      +'<div class="advbiz-line">产品码：生成 · 订单号+手机号发放 · 记录查询 · 核销使用</div>'
      +'<div class="advbiz-line">角色权益：生成 · 绑定客户发放 · 历史角色只读 · 客户端兑换</div>'
      +'<div class="advbiz-line">服务次数码：12 次/年生成 · 巡访发放 · 巡访记录 · 核销扣次</div>'
      +'<div class="advbiz-btns">'+btn('产品码','window.advBizCode(\'product\')')+btn('角色权益','window.advBizCode(\'role\')')+btn('服务次数码','window.advBizCode(\'service\')')+btn('历史角色','window.advBizRoleHistory()')+btn('发码记录','window.advBizGo(\'clients\',\'records\')')+'</div></div>';
    // ④ 审核与二次确认
    h+='<div class="advbiz-card"><div class="advbiz-t"><span>④ 审核与二次确认</span><span>报告发布闸门</span></div>'
      +'<div class="advbiz-line">待审 <b class="advbiz-warn">'+a.pending_review+'</b> · 审核中 <b>'+a.in_review+'</b> · 已发布 <b>'+a.published+'</b> · 退回 <b>'+a.reopened+'</b></div>'
      +'<div class="advbiz-line">草稿 → 提交审核 → 开始审核 → 终审发布；退回/停用/终审均需二次确认</div>'
      +'<div class="advbiz-btns">'+btn('审核工单','window.advBizGo(\'workqueue\',\'orders\')')+btn('当前客户审核','window.advBizAudit()')+'</div></div>';
    // ⑤ 家庭索引
    h+='<div class="advbiz-card"><div class="advbiz-t"><span>⑤ 家庭索引与管理</span><span>家庭主索引</span></div>'
      +'<div class="advbiz-line">家庭组 <b>'+f.groups+'</b> · 成员 <b>'+f.members+'</b>（去重 '+f.uniq+'）· 未成年 <b>'+f.minors+'</b> · 未填手机 <b>'+f.noPhone+'</b></div>'
      +'<div class="advbiz-line">最近同步 '+dfmt(f.ts)+'（客户端「家·主页」上云，约 12 秒自动刷新）</div>'
      +'<div class="advbiz-btns">'+btn('家庭复核/索引','window.advBizGo(\'clients\',\'family\')')+btn('客户主档','window.advBizGo(\'clients\',\'profile\')')+'</div></div>';
    h+='</div>';
    return h;
  }
  function paint(){
    if(painting)return;
    painting=true;
    try{
      var box=D.getElementById('advBizRoot');if(!box)return;
      var key=snapshot();
      if(key===lastKey&&box.innerHTML)return;
      box.innerHTML=html5();lastKey=key;
    }catch(e){}finally{painting=false}
  }
  function ensure(){
    try{
      if(!D.getElementById('advBizCss')){
        var st=D.createElement('style');st.id='advBizCss';
        st.textContent='.advbiz-root{margin:0 0 12px;border-top:1px solid #E2E8F0;padding-top:10px}'
          +'.advbiz-h{font-size:12px;color:#64748B;margin-bottom:8px;font-weight:600}'
          +'.advbiz-grid{display:grid;grid-template-columns:1fr;gap:8px}'
          +'.advbiz-card{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:10px}'
          +'.advbiz-t{font-size:12px;font-weight:700;color:#0F766E;margin-bottom:6px;display:flex;justify-content:space-between;gap:8px}'
          +'.advbiz-line{font-size:11px;color:#475569;line-height:1.7}'
          +'.advbiz-btns{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}'
          +'.advbiz-btns button{font-size:11px;padding:4px 8px;border:1px solid #CBD5E1;border-radius:6px;background:#fff;color:#334155;cursor:pointer}'
          +'.advbiz-num{font-weight:800;color:#0F766E}.advbiz-warn{color:#B45309;font-weight:800}';
        D.head.appendChild(st);
      }
      var root=D.getElementById('advHubRoot');if(!root)return;
      var box=D.getElementById('advBizRoot');
      if(!box){
        box=D.createElement('div');box.id='advBizRoot';box.className='advbiz-root';
        var card=D.getElementById('advHubCard');
        if(card&&card.parentNode===root)root.insertBefore(box,card.nextSibling);else root.appendChild(box);
      }
      paint();
    }catch(e){}
  }
  // 暴露给内联事件
  window.advBizGo=function(p,t){try{if(t&&typeof mgGo==='function')mgGo(p,t);else if(typeof switchPage==='function')switchPage(p)}catch(e){}};
  window.advBizCode=function(k){try{if(typeof switchPage==='function')switchPage('prodcode');setTimeout(function(){try{if(typeof pcTab==='function')pcTab(k)}catch(e){}},0)}catch(e){}};
  window.advBizRoleHistory=function(){try{if(typeof switchPage==='function')switchPage('prodcode');setTimeout(function(){try{if(typeof pcShowRoleHistory==='function')pcShowRoleHistory()}catch(e){}},0)}catch(e){}};
  window.advBizAudit=function(){try{var x=cid();if(x&&typeof profOpen==='function')profOpen(x);else if(typeof mgGo==='function')mgGo('workqueue','orders')}catch(e){}};
  window.advBizRefresh=function(){lastKey='';paint()};
  // 叠加包装：V1 hubRepaint + buildNav 链
  var origRepaint=(typeof hubRepaint==='function')?hubRepaint:null;
  if(origRepaint)hubRepaint=function(){var r=origRepaint.apply(this,arguments);try{ensure()}catch(e){}return r};
  var origBuild=(typeof buildNav==='function')?buildNav:null;
  if(origBuild)buildNav=function(){var r=origBuild.apply(this,arguments);try{ensure()}catch(e){}return r};
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',ensure);else ensure();
})();
/* === END FHES 业务总览 V4.0 === */
`;

try { new vm.Script(inject, { filename: 'v4.js' }); }
catch (e) { console.log('SYNTAX_FAIL ' + e.message); process.exit(1); }

let html = fs.readFileSync(SRC, 'utf8');
if (html.indexOf('advBizOverviewScript') >= 0) { console.log('ALREADY_INJECTED'); process.exit(2); }
const idx = html.lastIndexOf('</body>');
if (idx <= html.lastIndexOf('<html') || idx < 0) { console.log('NO_REAL_BODY'); process.exit(3); }
if (html.slice(idx - 9, idx) !== '</script>') { console.log('BODY_ANCHOR_UNEXPECTED: ' + JSON.stringify(html.slice(idx - 12, idx + 8))); process.exit(3); }
const block = '<script id="advBizOverviewScript">\r\n' + inject.replace(/\n/g, '\r\n') + '</script>';
html = html.slice(0, idx) + block + html.slice(idx);
fs.writeFileSync(SRC, html, 'utf8');

const now = fs.readFileSync(SRC, 'utf8');
const loneLF = (now.match(/(^|[^\r])\n/g) || []).length;
const s = now.indexOf('<script id="advBizOverviewScript">');
const e = now.indexOf('</script>', s) + 9;
const strippedV4 = now.slice(0, s) + now.slice(e);
const before = fs.readFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advbiz_v4_20261214/advisor.html', 'utf8');
console.log('WROTE size=' + Buffer.byteLength(now, 'utf8') + ' loneLF=' + loneLF + ' blockHits=' + (now.split('advBizOverviewScript').length - 1));
console.log('STRIPPED_EQUALS_BAK=' + (strippedV4 === before));
