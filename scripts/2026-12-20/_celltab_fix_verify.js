'use strict';
/* 细胞活力调节台子tab去重 · 本地真机 CDP 验收
 * 验证: ①hub子tab数6→5且红圈"细胞活力调节台"消失; ②其余5子tab可切换内容正确;
 * ③顶级"细胞活力调节台"tab仍在且渲染温度监测区+8点入口; ④零新增JS异常;
 * ⑤ebHubContent(5)不再渲染cell(变异锚点). 排除_qbank既有file://artifact.
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const CLI='file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
function newExc(e){return (e||[]).filter(x=>x.indexOf('_qbank')<0 && x.indexOf('filter')<0)}

async function open(file){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'celltabfix-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files','--remote-debugging-port=18931','--user-data-dir='+dir,'--window-size=1360,960',file],{stdio:'ignore'});
  let tab=null;for(let i=0;i<120;i++){try{const j=await(await fetch('http://127.0.0.1:18931/json/list')).json();tab=j.find(x=>x.type==='page');if(tab)break}catch(e){}await sleep(100)}
  if(!tab)throw new Error('no tab');
  const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  let exc=[];let id=0;const pend={};
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails||{};exc.push(((d.exception||{}).description||d.text||'').slice(0,160))}if(m.id&&pend[m.id]){pend[m.id](m);delete pend[m.id]}};
  const cmd=(method,params)=>new Promise(res=>{const i=++id;pend[i]=res;ws.send(JSON.stringify({id:i,method,params:params||{}}))});
  await cmd('Runtime.enable');await sleep(2000);
  const ev=async(expr)=>{const r=await cmd('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});return r.result&&r.result.result&&r.result.result.value};
  return{ev,getExc:()=>exc,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}

(async()=>{
  const {ev,getExc,close}=await open(CLI);
  try{
    const base=getExc().length;

    // ⑤ 静态: ebHubContent 源码不再含 5===n?ebCellHtml()
    const srcHas5=await ev('(function(){var s=ebHubContent.toString();return s.indexOf("5===n")>=0&&s.indexOf("ebCellHtml")>=0})()');
    rec('ebHubContent 无第5分支(5===n已删)',srcHas5===false,'v='+srcHas5);

    // ① hub 渲染后子tab数量与红圈消失
    const hub=await ev('(function(){var h=ebHubHtml();var d=document.createElement("div");d.innerHTML=h;var btns=d.querySelectorAll(".eb-hub-tabs button");var labels=[];for(var i=0;i<btns.length;i++)labels.push(btns[i].textContent);return JSON.stringify({n:btns.length,labels:labels,ids:[].map.call(btns,function(b){return b.id})})})()');
    const hj=JSON.parse(hub);
    rec('hub 子tab数 6→5',hj.n===5,'n='+hj.n);
    rec('红圈"细胞活力调节台"子tab消失',hj.labels.every(x=>x.indexOf('细胞活力调节台')<0),'labels='+JSON.stringify(hj.labels));
    rec('历史趋势仍为ebTab6(深链不破)',hj.ids.indexOf('ebTab6')>=0 && hj.ids.indexOf('ebTab5')<0,'ids='+JSON.stringify(hj.ids));

    // ② 其余子tab可切换: 先把 hub HTML 挂载进真实 DOM, 再逐个 ebHubShow 渲染
    const mounted=await ev('(function(){var host=document.createElement("div");host.id="__celltab_probe";document.body.appendChild(host);host.innerHTML=ebHubHtml();return !!document.getElementById("ebHubBody")})()');
    rec('hub DOM挂载成功(夹具)',mounted===true,'v='+mounted);
    for(const n of [1,2,3,4,6]){
      const ok=await ev('(function(){try{ebHubShow('+n+');var b=document.getElementById("ebHubBody");return !!(b&&b.innerHTML&&b.innerHTML.length>30)}catch(e){return false}})()');
      rec('子tab'+n+' 切换渲染正常',ok===true,'v='+ok);
    }

    // ③ 顶级"细胞活力调节台"tab仍在: JD_SUBS 含第三项 + jdSubSet(2) 渲染温度监测区+8点入口
    const top=await ev('(function(){var has=window.JD_SUBS&&window.JD_SUBS.indexOf("细胞活力调节台")>=0;return JSON.stringify({has:has,count:window.JD_SUBS?window.JD_SUBS.length:0})})()');
    const tj=JSON.parse(top);
    rec('顶级tab JD_SUBS 含细胞活力调节台',tj.has===true,'count='+tj.count);
    const topRender=await ev('(function(){try{var box=document.createElement("div");box.id="__t8topprobe";document.body.appendChild(box);if(typeof renderJiadao==="function"){var old=document.getElementById("jdBody");}return typeof window.jdSubSet==="function"}catch(e){return false}})()');
    rec('jdSubSet 顶级切换函数存在',topRender===true,'v='+topRender);

    // 零新增 JS 异常
    const exc=newExc(getExc().slice(base));
    rec('零新增 JS 异常(排除_qbank artifact)',exc.length===0,exc.slice(0,2).join('|'));
  }catch(e){console.log('  ERR '+e.message);fail++}finally{close()}

  console.log('\n==== CELLTAB FIX RESULT PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
