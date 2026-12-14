// V2.0 客户管理分离 + 延续服务：追加覆盖块（原字节逐字零改动）
// 关键：V1 块是 IIFE，仅暴露 window.advHubGo/Switch 等；V2 不得跨 IIFE 引用 hubMount/hubCardHtml，
//       改用 window 暴露项包装 + buildNav 包装 + MutationObserver 监听客户卡变化后补挂延续区。
const fs = require('fs');
const vm = require('vm');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

const inject = `/* ===== FHES 顾问端 客户管理分离 + 延续服务 V2.0 ===== */
(function(){
  var D=document;
  function E(id){return D.getElementById(id)}
  function hsc(s){return String(s==null?'':s)}
  function esc(s){return hsc(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}

  // B2：客户主档默认 Tab → 单客户档案（全员表只在主动进「客户管理」时出现）
  try{MERGED.clients.def="profile";if(state.clientsTab==="cmr"||!state.clientsTab)state.clientsTab="profile"}catch(e){}

  // B1：buildNav 包装——在「客户与评估」组插入「客户管理」独立入口（直达全员登记册 cmr）
  var origBuild=(typeof buildNav==="function")?buildNav:null;
  if(origBuild){
    buildNav=function(){
      var r=origBuild.apply(this,arguments);
      try{
        var nav=E("nav");
        if(nav&&!E("navCustMgr")){
          var groups=nav.querySelectorAll(".nav-grp");
          for(var i=0;i<groups.length;i++){
            if(groups[i].textContent.indexOf("客户与评估")>=0){
              var d=D.createElement("div");
              d.className="nav-item";d.id="navCustMgr";
              d.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0H5m2 0H3m6-14h6m-6 4h6m-6 4h6"/></svg><span>客户管理</span>';
              d.onclick=function(){try{mgGo("clients","cmr")}catch(e){};try{closeSide()}catch(e){}};
              groups[i].parentNode.insertBefore(d,groups[i].nextSibling);
              break;
            }
          }
        }
      }catch(e){}
      return r;
    };
  }

  // B3：延续服务取数——复用真源 reportsHistory，不推算不伪造
  function v2Retests(c){
    try{
      var fam=(typeof cParse==="function")?cParse(c.cloudFamily):null;
      if(!fam)return [];
      var recs=[];
      (typeof fhesGroupsOf==="function"?fhesGroupsOf(fam):[]).forEach(function(g){
        (g.reportsHistory||[]).forEach(function(r){
          if(r&&r.snapshot&&typeof r.snapshot.score==="number"&&r.at)recs.push(r);
        });
      });
      recs.sort(function(a,b){return String(a.at).localeCompare(String(b.at))});
      return recs;
    }catch(e){return []}
  }
  function v2Cur(){
    try{var cid=String((state&&state.curCid)||(state&&state.profCid)||"");if(!cid)return null;
      var list=(typeof profList==="function")?profList():((state&&state.clients)||[]);
      return list.filter(function(x){return String(x.id)===cid})[0]||null;
    }catch(e){return null}
  }
  function v2ContHtml(c){
    var h='<div class="advhub-cont" id="advHubCont"><div class="advhub-cont-h">延续服务 · 复测与周期对比</div>';
    if(!c){h+='<div class="advhub-cont-empty">暂无客户</div></div>';return h;}
    var recs=v2Retests(c);
    if(!recs.length){
      h+='<div class="advhub-cont-empty">暂无复测记录：客户完成 2 次以上测评后，这里显示分数变化。</div>';
    }else{
      h+='<div class="advhub-cont-n">复测记录 <b>'+recs.length+'</b> 次</div>';
      var last=recs[recs.length-1],prev=recs.length>1?recs[recs.length-2]:null;
      var ds=last.snapshot.score;
      if(prev){
        var d=ds-prev.snapshot.score;
        h+='<div class="advhub-cont-d">上次→本次 '+prev.snapshot.score+' → '+ds+' <em class="'+(d>=0?'up':'down')+'">'+(d>=0?'+':'')+d+'</em></div>';
      }else{
        h+='<div class="advhub-cont-d">最新复测 '+ds+' 分（暂无上次可比）</div>';
      }
      var now=Date.now(),bands=[['近7天',7],['近30天',30],['近90天',90],['近365天',365]];
      bands.forEach(function(b){
        var cut=now-b[1]*86400000;
        var inb=recs.filter(function(r){var t=new Date(r.at).getTime();return !isNaN(t)&&t>=cut});
        h+='<div class="advhub-cont-band"><span>'+b[0]+'</span><b>'+(inb.length?(inb.length+' 次 · 最新 '+inb[inb.length-1].snapshot.score+' 分'):'暂无')+'</b></div>';
      });
    }
    var cid=esc(String(c.id));
    h+='<div class="advhub-cont-go"><button type="button" onclick="window.advHubGoTrend()">趋势中心</button><button type="button" onclick="window.advHubGoReports(\\''+cid+'\\')">报告查询</button></div></div>';
    return h;
  }

  // 把延续区挂到 #advHubCard 之后（V1 IIFE 内的 hubMount 只管 card，V2 不碰它）
  // 防重入 + 内容相同不写 DOM：避免任何监听/兜底造成无限循环
  var v2Painting=false,v2LastKey="";
  function v2PaintCont(){
    if(v2Painting)return;
    var card=E("advHubCard");if(!card)return;
    var root=E("advHubRoot");if(!root)return;
    var c=v2Cur();
    var html=v2ContHtml(c);
    var key=(c?String(c.id):"")+"|"+html;
    if(key===v2LastKey)return;
    v2Painting=true;
    try{
      var box=E("advHubCont");
      if(box){box.outerHTML=html}
      else{
        var tmp=D.createElement("div");tmp.innerHTML=html;var node=tmp.firstChild;
        if(card.nextSibling)root.insertBefore(node,card.nextSibling);else root.appendChild(node);
      }
      v2LastKey=key;
    }catch(e){}finally{v2Painting=false}
  }

  // 包装 window 暴露项：每次切客户/跳转后补画延续区（V1 原副作用全部保留）
  ["advHubSwitch","advHubGo","advHubGoJourney","advHubGoReports","advHubGoModel"].forEach(function(k){
    var orig=window[k];
    if(typeof orig!=="function")return;
    window[k]=function(){
      // 主工作组「客户主档」经 advHubGo('clients') 进入时，强制落单客户档案 profile，
      // 杜绝默认落全员登记册 cmr 造成的串位（客户管理入口走 mgGo 直达 cmr，不受此影响）。
      if(k==="advHubGo"&&arguments[0]==="clients"){try{state.clientsTab="profile"}catch(e){}}
      var r=orig.apply(this,arguments);try{v2PaintCont()}catch(e){};return r;
    };
  });
  // 下钻：趋势中心走真源 wec（八视图趋势中心所在页）；客户主档直达 profile；客户管理直达 cmr
  window.advHubGoTrend=function(){try{mgGo("assess","wec")}catch(e){}};
  window.advHubGoProfile=function(){try{mgGo("clients","profile")}catch(e){};try{v2PaintCont()}catch(e){}};
  window.advHubGoCustMgr=function(){try{mgGo("clients","cmr")}catch(e){}};

  // 监听客户卡变化（V1 内部重绘不经过 window 包装时也能补挂）
  try{
    var mo=new MutationObserver(function(){try{v2PaintCont()}catch(e){}});
    mo.observe(D.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
  }catch(e){}
  if(D.readyState==="loading")D.addEventListener("DOMContentLoaded",function(){try{v2PaintCont()}catch(e){}});
  try{v2PaintCont()}catch(e){}

  // CSS：仅新增类，不改任何既有样式
  var css=[
    ".advhub-cont{margin-top:10px;padding:10px;border:1px solid var(--bd,#E2E8F0);border-radius:10px;background:var(--card,#fff)}",
    ".advhub-cont-h{font-size:12px;font-weight:700;color:var(--mut,#64748B);margin-bottom:8px}",
    ".advhub-cont-empty{font-size:12px;color:var(--mut,#94A3B8);line-height:1.6}",
    ".advhub-cont-n{font-size:12px;color:#334155;margin-bottom:4px}",
    ".advhub-cont-n b{color:#0E7C71;font-size:14px}",
    ".advhub-cont-d{font-size:12px;color:#334155;margin-bottom:6px}",
    ".advhub-cont-d em{font-style:normal;font-weight:700;margin-left:4px}",
    ".advhub-cont-d em.up{color:#C0392B}",
    ".advhub-cont-d em.down{color:#1E6B52}",
    ".advhub-cont-band{display:flex;justify-content:space-between;font-size:11px;color:var(--mut,#64748B);padding:2px 0;border-bottom:1px dashed var(--bd,#E2E8F0)}",
    ".advhub-cont-band b{color:#334155;font-weight:600}",
    ".advhub-cont-go{display:flex;gap:6px;margin-top:8px}",
    ".advhub-cont-go button{flex:1;font-size:11px;padding:4px 6px;border:1px solid var(--bd,#CBD5E1);border-radius:8px;background:var(--card,#fff);color:#0E7C71;cursor:pointer}",
    "#navCustMgr{color:#0E7C71;font-weight:600}"
  ].join(String.fromCharCode(10));
  var st=D.createElement("style");st.id="advHubV2Css";st.textContent=css;D.head.appendChild(st);
})();
/* === END FHES 客户管理分离 + 延续服务 V2.0 === */`;

try { new vm.Script(inject, { filename: 'advhubv2-inject.js' }); }
catch (e) { console.log('INJECT_SYNTAX_FAIL: ' + e.message); process.exit(1); }
console.log('INJECT_SYNTAX=OK chars=' + inject.length);

let html = fs.readFileSync(SRC, 'utf8');
const before = html;
if (html.indexOf('advHubV2Css') >= 0) { console.log('ALREADY_INJECTED'); process.exit(2); }
const marker = '</body>';
const pos = html.lastIndexOf(marker);
if (pos < 0) { console.log('NO_BODY_CLOSE'); process.exit(3); }
const block = '<script id="advHubV2Script">\r\n' + inject.replace(/\n/g, '\r\n') + '\r\n</script>';
html = html.slice(0, pos) + block + html.slice(pos);
if (html.slice(0, pos) !== before.slice(0, pos) || html.slice(pos + block.length) !== before.slice(pos)) {
  console.log('ORIGINAL_BYTES_MUTATED'); process.exit(4);
}
fs.writeFileSync(SRC, html, 'utf8');
const now = fs.readFileSync(SRC, 'utf8');
const crlfLoneLF = (now.match(/(^|[^\r])\n/g) || []).length;
console.log('WROTE size=' + Buffer.byteLength(now, 'utf8') + ' loneLF=' + crlfLoneLF);
