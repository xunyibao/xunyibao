'use strict';
/* 仅①同意链 前端 CDP 验收：真机打开仅①部署源 HTML（本地 file://），
 * 验证①同意面板/入口 + customer_key 注入 + ②云历史能力不存在（防误带）。
 * apiPost/apiGet 桩拦截，不触网、不碰线上。
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const D='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.temp8_m2r3_deploy_only1_20261219';
const CLI='file:///'+ (D+'/cli/index.html');
const ADV='file:///'+ (D+'/adv_public/index.html');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}if(m.method==='Runtime.exceptionThrown'){var _e=(m.params||{}).exceptionDetails||{};this.exc.push((((_e.exception||{}).description)||_e.text||'err').slice(0,180))}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}}
async function open(url,port,apiName){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'only1-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1360,960',url],{stdio:'ignore'});
  let t=null;for(let i=0;i<100;i++){try{const j=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();t=j.find(x=>x.type==='page'&&x.url.indexOf('file:')===0);if(t)break}catch(e){}await sleep(100)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(1200);
  let ready=false;for(let i=0;i<60;i++){try{ready=(await c.ev('!!(window.'+apiName+')'))===true}catch(e){}if(ready)break;await sleep(100)}
  if(!ready){ch.kill('SIGTERM');throw new Error('API_NOT_READY:'+apiName)}
  return{c,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
const STUB=`(function(){
  window.__calls=[];
  window.apiPost=function(p,o){window.__calls.push({k:'post',p:p,o:o});return Promise.resolve({ok:true,traceId:'only1T',data:{score:{A:11,G:22,T:33,baseline8:44,coverage:1,report:{avgDiff4:[],gradient6:[],avgTemp:36.75,delta:0,curve:[],anomalies:[]},isReferenceOnly:false}}})};
  window.apiGet=function(p){window.__calls.push({k:'get',p:p});return Promise.resolve({ok:1})};
})()`;
// file:// 桩环境下题库未初始化会抛既有 _qbank filter 异常（M2 基线同样存在，与仅①无关），断言时排除
function newExc(exc){return (exc||[]).filter(function(x){return x.indexOf('_qbank')<0 && x.indexOf('filter')<0})}
const FILL_CLI=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;
const FILL_ADV=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8Adv_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;

async function runCli(){
  const {c,close}=await open(CLI,9421,'__temp8');
  try{
    await c.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"})})()');
    await c.ev(STUB);
    await c.ev('window.curUid=function(){return "custCLI"}');
    await c.ev('(function(){try{window.__fhesConsent.open()}catch(e){}})()');
    const hasT8Scope=await c.ev('(function(){var e=document.querySelector(".fhesConsentScope[value=temp8]");return !!(e&&e.type==="checkbox"&&!e.checked)})()');
    rec('CLI 同意面板 temp8 项存在且默认不勾选',hasT8Scope===true,'v='+hasT8Scope);
    await c.ev('(function(){try{ebHubOpenModal(5)}catch(e){}})()');
    await c.ev('window.__temp8.start()'); await sleep(150);
    await c.ev(FILL_CLI);
    await c.ev('window.__temp8.record()'); await sleep(100);
    await c.ev('window.__temp8.finish()'); await sleep(400);
    const calls=JSON.parse(await c.ev('JSON.stringify(window.__calls)'));
    const evals=calls.filter(x=>x.p&&x.p.indexOf('/temp8/evaluate')>0);
    const sess=calls.filter(x=>x.p&&x.p.indexOf('/temp8/session')>0);
    rec('CLI evaluate 带 customer_key',evals.length>0&&evals.every(x=>x.o&&x.o.customer_key==='custCLI'),'n='+evals.length+' ck='+(evals[0]&&evals[0].o&&evals[0].o.customer_key));
    rec('CLI session 带 customer_key',sess.length>0&&sess.every(x=>x.o&&x.o.customer_key==='custCLI'),'n='+sess.length);
    rec('CLI cloudHist 不存在（②未带）',(await c.ev('typeof window.__temp8.cloudHist'))==='undefined');
    rec('CLI 零新增 JS 异常（排除既有_qbank）',newExc(c.exc).length===0,newExc(c.exc).slice(0,2).join('|'));
  }catch(e){console.log('  CLI ERR '+e.message);fail++}finally{close()}
}

async function runAdv(){
  const {c,close}=await open(ADV,9422,'__temp8adv');
  try{
    await c.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"})})()');
    await c.ev(STUB);
    await c.ev('(function(){try{switchPage("station");stSwitchTab("dev")}catch(e){}})()');
    await c.ev('(function(){window.state=window.state||{};window.state.clients=[{id:"T8QA",name:"测试客户"}];window.alert=function(){};try{window.__temp8adv.openForm()}catch(e){}var s=document.getElementById("fhesT8AdvCid");if(s)s.value="T8QA"})()');
    await sleep(200);
    const hasConsentBlock=await c.ev('!!document.getElementById("fhesAdvTemp8ConsentBlock")');
    rec('ADV 独立同意入口块存在',hasConsentBlock===true,'v='+hasConsentBlock);
    const api=await c.ev('!!(window.__advTemp8Consent&&window.__advTemp8Consent.check)');
    rec('ADV 同意状态 API 存在',api===true,'v='+api);
    await c.ev('window.__temp8adv.start()'); await sleep(150);
    await c.ev(FILL_ADV);
    await c.ev('window.__temp8adv.record()'); await sleep(100);
    await c.ev('window.__temp8adv.finish()'); await sleep(400);
    const calls=JSON.parse(await c.ev('JSON.stringify(window.__calls)'));
    const evals=calls.filter(x=>x.p&&x.p.indexOf('/temp8/evaluate')>0);
    const sess=calls.filter(x=>x.p&&x.p.indexOf('/temp8/session')>0);
    rec('ADV evaluate 带 customer_key',evals.length>0&&evals.every(x=>x.o&&x.o.customer_key==='T8QA'),'n='+evals.length+' ck='+(evals[0]&&evals[0].o&&evals[0].o.customer_key));
    rec('ADV session 带 customer_key',sess.length>0&&sess.every(x=>x.o&&x.o.customer_key==='T8QA'),'n='+sess.length);
    rec('ADV cloudHist 不存在（②未带）',(await c.ev('typeof window.__temp8adv.cloudHist'))==='undefined');
    rec('ADV 零新增 JS 异常（排除既有_qbank）',newExc(c.exc).length===0,newExc(c.exc).slice(0,2).join('|'));
  }catch(e){console.log('  ADV ERR '+e.message);fail++}finally{close()}
}

(async()=>{
  await runCli(); await runAdv();
  console.log('\n==== ONLY-1 FRONTEND RESULT PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
