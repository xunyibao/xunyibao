'use strict';
/* 变异测试: 证明子tab去重断言非假绿。
 * M1: 在副本恢复 {id:5,label:"细胞活力调节台",fn:ebCellHtml} → "红圈子tab消失"断言应FAIL
 * M2: 在副本恢复 5===n?ebCellHtml(): 分支 → "ebHubContent无第5分支"断言应FAIL
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}

async function probe(file,port){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cellmut-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1200,900','file:///'+file.replace(/\\/g,'/')],{stdio:'ignore'});
  let tab=null;for(let i=0;i<120;i++){try{const j=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();tab=j.find(x=>x.type==='page');if(tab)break}catch(e){}await sleep(100)}
  if(!tab)throw new Error('no tab '+port);
  const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  let id=0;const pend={};ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend[m.id]){pend[m.id](m);delete pend[m.id]}};
  const cmd=(method,params)=>new Promise(res=>{const i=++id;pend[i]=res;ws.send(JSON.stringify({id:i,method,params:params||{}}))});
  await cmd('Runtime.enable');await sleep(1800);
  const ev=async(expr)=>{const r=await cmd('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});return r.result&&r.result.result&&r.result.result.value};
  return{ev,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}

async function mutant(name,restoreFn,assertFn,port){
  // 副本必须写到 CLI 同目录(file:// 下题库等资源靠相对路径,跨目录会致 ebHubHtml 未定义)
  const work=path.join(path.dirname(SRC),'_cellmut_'+name+'_'+Date.now()+'.html');
  let s=fs.readFileSync(SRC,'utf8');
  s=restoreFn(s);
  fs.writeFileSync(work,s,'utf8');
  try{
    const {ev,close}=await probe(work,port);
    try{const r=await assertFn(ev);rec(name+' 被断言捕获(非假绿)',r===true,'result='+r)}finally{close()}
  }catch(e){rec(name+' 被断言捕获(非假绿)',false,'EXC:'+e.message)}
  finally{try{fs.unlinkSync(work)}catch(e){}}
}

(async()=>{
  // M1: 恢复第5子tab项
  await mutant('M1_restore_def5',
    s=>{const needle='{id:6,label:"历史与趋势",fn:ebTrendHtml}]';if(s.indexOf(needle)<0)throw new Error('anchor missing');
      return s.replace(needle,'{id:5,label:"细胞活力调节台",fn:ebCellHtml},{id:6,label:"历史与趋势",fn:ebTrendHtml}]')},
    async ev=>{const r=await ev('(function(){var h=ebHubHtml();var d=document.createElement("div");d.innerHTML=h;var b=d.querySelectorAll(".eb-hub-tabs button");var has=false;for(var i=0;i<b.length;i++)if(b[i].textContent.indexOf("细胞活力调节台")>=0)has=true;return has})()');return r===true},
    18941);
  // M2: 恢复第5分支
  await mutant('M2_restore_branch5',
    s=>{const needle='6===n?ebTrendHtml():ebScanHtml()';if(s.indexOf(needle)<0)throw new Error('anchor missing');
      return s.replace(needle,'5===n?ebCellHtml():6===n?ebTrendHtml():ebScanHtml()')},
    async ev=>{const r=await ev('(function(){var s=ebHubContent.toString();return s.indexOf("5===n")>=0&&s.indexOf("ebCellHtml")>=0})()');return r===true},
    18942);
  console.log('\n==== MUTANT RESULT PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
