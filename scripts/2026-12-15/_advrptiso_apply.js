// V3 顾问端报告查询客户隔离 · 追加覆盖块（原字节逐字保留）
const fs = require('fs');
const vm = require('vm');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

const inject = String.raw`
/* ===== FHES 顾问端 报告查询客户隔离 V3.0 ===== */
(function(){
  var D=document, S=(typeof state!=='undefined')?state:null;
  function rid(){return S&&S.rpt?String(S.rpt.cid||''):''}
  function rptOn(){return !!(S&&S.rpt&&S.rpt.onlyCur===true)}

  // R3：包装 rptClients——仅当前客户态下，只返回该客户（统计卡/表格/命中数一处收口）
  var origRptClients = rptClients;
  rptClients = function(){
    var all = origRptClients.apply(this, arguments);
    try{
      if(rptOn()){
        var cid = rid();
        if(cid){
          var hit = all.filter(function(c){return String(c.id)===cid});
          return hit; // 精确锁定；无命中返回空表，不回退全员
        }
      }
    }catch(e){}
    return all;
  };

  // R1：包装 window.advHubGoReports——工作台进入时设精确过滤 cid + 仅当前客户态
  var origGoReports = window.advHubGoReports;
  window.advHubGoReports = function(cid){
    try{
      if(!S.rpt)S.rpt={};
      if(cid){S.rpt.onlyCur=true;S.rpt.cid=String(cid);S.rpt.q=String(cid)}
      else{S.rpt.onlyCur=false;S.rpt.cid='';S.rpt.q=''}
    }catch(e){}
    return origGoReports.apply(this, arguments);
  };

  // 页内切换：仅当前客户 / 查看全部
  window.advRptIsoSet = function(only){
    try{
      if(!S.rpt)S.rpt={};
      S.rpt.onlyCur=!!only;
      if(only){
        var cid=S.rpt.cid||String((S.curCid||S.profCid||''));
        S.rpt.cid=cid;S.rpt.q=cid;
      }else{S.rpt.cid='';S.rpt.q=''}
    }catch(e){}
    try{renderReports()}catch(e){}
  };
  // 全员入口：重置过滤后进全员报告页
  window.advRptIsoAll = function(){
    try{
      if(!S.rpt)S.rpt={};
      S.rpt.onlyCur=false;S.rpt.cid='';S.rpt.q='';
      S.rpt.stage='all';S.rpt.gap='all';S.rpt.svc='all';
      if(typeof state!=='undefined')state.csStateFilter='';
    }catch(e){}
    try{mgGo('assess','reports')}catch(e){}
  };

  // R4：包装 renderReports——真源渲染后，在报告卡顶部插入隔离切换条
  var painting=false,lastKey='';
  var origRenderReports = renderReports;
  renderReports = function(){
    var r = origRenderReports.apply(this, arguments);
    try{
      var host=D.getElementById('page-reports');
      if(!host)return r;
      var only=rptOn();
      var cid=rid();
      var cname='当前客户';
      try{
        var list=(typeof profList==='function')?profList():(S.clients||[]);
        var c=list.filter(function(x){return String(x.id)===cid})[0];
        if(c)cname=c.name||c.id;
      }catch(e){}
      var key=(only?'1':'0')+'|'+cid+'|'+cname;
      if(key===lastKey)return r;
      var old=D.getElementById('advRptIsoBar');
      if(old){old.parentNode.removeChild(old)}
      var bar=D.createElement('div');
      bar.id='advRptIsoBar';bar.className='advrptiso-bar';
      var safe=String(cname).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]});
      bar.innerHTML='<button type="button" class="'+(only?'on':'')+'" onclick="window.advRptIsoSet(true)">仅看当前客户'+(only?'（'+safe+'）':'')+'</button>'
        +'<button type="button" class="'+(!only?'on':'')+'" onclick="window.advRptIsoSet(false)">查看全部客户</button>'
        +'<span class="advrptiso-tip">'+(only?'已隔离：仅显示该客户报告':'全员视图：显示所有客户')+'</span>';
      if(host.firstChild)host.insertBefore(bar,host.firstChild);else host.appendChild(bar);
      lastKey=key;
    }catch(e){}
    return r;
  };

  // R5：在 V2 的 buildNav 包装链之上再包一层，插入「全员报告查询」入口
  var origBuildNavV3 = buildNav;
  buildNav = function(){
    var r = origBuildNavV3.apply(this, arguments);
    try{
      var nav=D.getElementById('nav');
      if(nav&&!D.getElementById('navRptAll')){
        var cm=D.getElementById('navCustMgr');
        var d=D.createElement('div');
        d.className='nav-item';d.id='navRptAll';
        d.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2zm0 6h10M7 11h10M7 15h6"/></svg><span>全员报告查询</span>';
        d.onclick=function(){window.advRptIsoAll()};
        if(cm&&cm.parentNode)cm.parentNode.insertBefore(d,cm.nextSibling);
        else nav.appendChild(d);
      }
    }catch(e){}
    return r;
  };

  // R6：样式（隔离切换条 + 全员入口）
  var css=[
    '.advrptiso-bar{display:flex;gap:8px;align-items:center;padding:10px 0 4px}',
    '.advrptiso-bar button{font-size:12px;padding:5px 12px;border:1px solid #CBD5E1;border-radius:8px;background:#fff;color:#475569;cursor:pointer}',
    '.advrptiso-bar button.on{background:#0E7C71;color:#fff;border-color:#0E7C71;font-weight:600}',
    '.advrptiso-tip{font-size:11px;color:#94A3B8;margin-left:4px}',
    '#navRptAll{color:#0E7C71;font-weight:600}'
  ].join('\n');
  var st=D.getElementById('advRptIsoCss');
  if(!st){st=D.createElement('style');st.id='advRptIsoCss';D.head.appendChild(st)}
  st.textContent=css;
  try{if(typeof buildNav==='function')buildNav()}catch(e){}
})();
/* === END FHES 报告查询客户隔离 V3.0 === */
`;

// 预检注入块语法
try{ new vm.Script(inject,{filename:'v3.js'}); }
catch(e){ console.log('SYNTAX_FAIL '+e.message); process.exit(1); }

let html = fs.readFileSync(SRC,'utf8');
if(html.indexOf('advHubRptIsoScript')>=0){ console.log('ALREADY_INJECTED'); process.exit(2); }
// 用最后一个 </body>：页面 JS 字符串(document.write)里也有 </body>，indexOf 会误插进字符串导致整页瘫痪
const idx = html.lastIndexOf('</body>');
if(idx<=html.lastIndexOf('<html')||idx<0){ console.log('NO_REAL_BODY'); process.exit(3); }
if(html.slice(idx-9,idx)!=='</script>'){ console.log('BODY_ANCHOR_UNEXPECTED: '+JSON.stringify(html.slice(idx-12,idx+8))); process.exit(3); }
// block 末尾不带换行，紧接 </body>，保证去块后与备份逐字全等
const block = '<script id="advHubRptIsoScript">\r\n' + inject.replace(/\n/g,'\r\n') + '</script>';
html = html.slice(0,idx) + block + html.slice(idx);
fs.writeFileSync(SRC, html, 'utf8');

const now = fs.readFileSync(SRC,'utf8');
const loneLF = (now.match(/(^|[^\r])\n/g)||[]).length;
const s=now.indexOf('<script id="advHubRptIsoScript">');
const e=now.indexOf('</script>',s)+9;
const stripped=now.slice(0,s)+now.slice(e);
const bak=fs.readFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advrptiso_20261213_222309/advisor.html','utf8');
console.log('WROTE size='+Buffer.byteLength(now,'utf8')+' loneLF='+loneLF+' blockHits='+(now.split('advHubRptIsoScript').length-1));
console.log('STRIPPED_EQUALS_BAK='+(stripped===bak));
