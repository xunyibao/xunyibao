'use strict';
/* M2 本地内核退役 双端真机验收：
 * 1) 本地算分退役桩：window.__temp8.score(sess) 返回 {blocked:true,baseline8:null}，绝不返回本地分
 * 2) 云成功：finish 用云端分落库、scoreSource=cloud、报告渲染云端分
 * 3) 断网/云失败：finish 不落库、弹友好提示、零本地分
 * 4) 历史只读：既有会话图表仍可渲染
 * 5) 零 JS 异常
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const CLI='file:///'+ (R+'/_publish_relay_oldcloud_export/index.html').replace(/\\/g,'/');
const ADV='file:///'+ (R+'/_publish_relay_newcloud/public/index.html').replace(/\\/g,'/');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}if(m.method==='Runtime.exceptionThrown'){var _e=(m.params||{}).exceptionDetails||{};this.exc.push((((_e.exception||{}).description)||_e.text||'err').slice(0,160))}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}}
async function open(url,port,apiName){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'m2-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1360,960',url],{stdio:'ignore'});
  let t=null;for(let i=0;i<100;i++){try{const j=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();t=j.find(x=>x.type==='page'&&x.url.indexOf('file:')===0);if(t)break}catch(e){}await sleep(100)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(1000);
  let ready=false;for(let i=0;i<60;i++){try{ready=(await c.ev('!!(window.'+apiName+'&&window.'+apiName+'.retire)'))===true}catch(e){}if(ready)break;await sleep(100)}
  if(!ready){ch.kill('SIGTERM');throw new Error('API_NOT_READY:'+apiName)}
  return{c,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
const STUB_OK=`(function(){window.__m2Calls=[];window.apiPost=function(p,o){window.__m2Calls.push({p:p,o:o});return Promise.resolve({ok:true,traceId:'m2TRACE',data:{score:{A:11,G:22,T:33,baseline8:44,coverage:1,algo:'TEMP8/1.0',isReferenceOnly:false,report:{avgDiff4:[],gradient6:[],avgTemp:36.75,delta:0,curve:[36.5,36.6],anomalies:[{code:'CLOUD_MARK'}]}}}})};})()`;
const STUB_FAIL=`(function(){window.__m2Calls=[];window.apiPost=function(p,o){window.__m2Calls.push({p:p,o:o});return Promise.resolve({ok:false,degraded:true,reason:'offline'})};})()`;
const FILL_CLI=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;
const FILL_ADV=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8Adv_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;

async function run(side,stub,kind){
  const isCli=side==='CLI', url=isCli?CLI:ADV, api=isCli?'__temp8':'__temp8adv', port=isCli?9399:9400;
  const {c,close}=await open(url,port,api);
  try{
    await c.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"})})()');
    await c.ev(stub);
    // 1) 本地算分退役桩
    const blocked=await c.ev('JSON.stringify(window.'+api+'.score({readings:{},durationSec:1700}))');
    const bj=JSON.parse(blocked);
    rec(side+' 本地算分退役桩 blocked',bj.blocked===true&&bj.baseline8==null,'r='+blocked);
    // 启动
    if(isCli) await c.ev('(function(){try{ebHubOpenModal(5)}catch(e){}})()');
    else {
      await c.ev('(function(){try{switchPage("station");stSwitchTab("dev")}catch(e){}})()');
      await c.ev('(function(){window.state=window.state||{};window.state.clients=[{id:"T8QA",name:"测试客户"}];window.alert=function(){};try{window.__temp8adv.openForm()}catch(e){}var s=document.getElementById("fhesT8AdvCid");if(s)s.value="T8QA"})()');
    }
    await sleep(300);
    await c.ev('window.'+api+'.start()'); await sleep(200);
    await c.ev(isCli?FILL_CLI:FILL_ADV);
    // 预置一条历史会话（历史只读测试）
    await c.ev('(function(){var a=JSON.parse(localStorage.getItem(window.'+api+'.key)||"[]");a.push({id:"HIST",ts:Date.now(),durationSec:1700,isReferenceOnly:false,readings:{left_big_toe:[36.5]},scores:{A:80,G:80,T:80,baseline8:80},report:{curve:[36.5,36.6],anomalies:[]}});localStorage.setItem(window.'+api+'.key,JSON.stringify(a))})()');
    const before=await c.ev('JSON.parse(localStorage.getItem(window.'+api+'.key)||"[]").length');
    await c.ev('window.'+api+'.record()'); await sleep(150);
    await c.ev('window.'+api+'.finish()'); await sleep(600);
    const after=await c.ev('JSON.parse(localStorage.getItem(window.'+api+'.key)||"[]").length');
    const calls=JSON.parse(await c.ev('JSON.stringify(window.__m2Calls)'));
    const evalCall=calls.filter(function(x){return x.p.indexOf('/evaluate')>0});
    rec(side+' '+kind+' 云评分调用>=1',evalCall.length>=1,'calls='+evalCall.length);
    if(kind==='OK'){
      rec(side+' 云成功落库 +1',after===before+1,'before='+before+' after='+after);
      const sess=JSON.parse(await c.ev('(function(){var a=JSON.parse(localStorage.getItem(window.'+api+'.key)||"[]");return JSON.stringify(a[a.length-1])})()'));
      rec(side+' 云端分数 baseline8=44',sess.scores&&sess.scores.baseline8===44,'b8='+(sess.scores&&sess.scores.baseline8));
      rec(side+' scoreSource=cloud',sess.scoreSource==='cloud','src='+sess.scoreSource);
      rec(side+' cloudAlgo 记录',sess.cloudAlgo==='TEMP8/1.0','algo='+sess.cloudAlgo);
      const rpt=await c.ev('(function(){var o=document.getElementById('+(isCli?JSON.stringify('fhesTemp8Overlay'):JSON.stringify('fhesT8AdvOverlay'))+');return o?o.innerHTML:""})()');
      rec(side+' 报告渲染云端分',rpt.indexOf('44')>=0,'has44='+(rpt.indexOf('44')>=0)+' len='+rpt.length);
    }else{
      rec(side+' 断网禁评不落库',after===before,'before='+before+' after='+after);
      const rpt=await c.ev('(function(){var o=document.getElementById('+(isCli?JSON.stringify('fhesTemp8Overlay'):JSON.stringify('fhesT8AdvOverlay'))+');return o?o.innerHTML:""})()');
      rec(side+' 友好提示可见',rpt.indexOf('云端评分服务')>=0,'hasMsg='+(rpt.indexOf('云端评分服务')>=0)+' len='+rpt.length);
    }
    // 4) 历史只读：HIST 会话仍在
    const hist=await c.ev('(function(){var a=JSON.parse(localStorage.getItem(window.'+api+'.key)||"[]");return a.some(function(x){return x.id==="HIST"})})()');
    rec(side+' 历史会话只读保留',hist===true,'hist='+hist);
    rec(side+' '+kind+' 零 JS 异常',c.exc.length===0,c.exc.slice(0,2).join('|'));
  }catch(e){console.log('  '+side+' '+kind+' ERR '+e.message);fail++}finally{close()}
}
(async()=>{
  for(const side of ['CLI','ADV']) await run(side,STUB_OK,'OK');
  for(const side of ['CLI','ADV']) await run(side,STUB_FAIL,'FAIL');
  console.log('\n==== 结果 PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
