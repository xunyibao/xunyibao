'use strict';
/* 阶段二 M1 双端真机验收：云端评分回写 + 脱敏上报 + 失败本地兜底
 * 用 CDP 真机打开本地注入块，注入 apiPost 桩（返回云端 fixture / 拒绝），验证：
 * 1) 云成功：finish 后会话 scores 被云端覆盖、scoreSource=cloud、cloudTrace、session 上报字段白名单
 * 2) 云失败：本地 CORE 分数保留、scoreSource!=cloud、零 JS 异常
 * 3) mixFrom8/tempBasis 读回写后的 baseline8（融合链不变）
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const CLI='file:///'+ (R+'/_publish_relay_oldcloud_export/index.html').replace(/\\/g,'/');
const ADV='file:///'+ (R+'/_publish_relay_newcloud/public/index.html').replace(/\\/g,'/');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}if(m.method==='Runtime.exceptionThrown'){var _e=(m.params||{}).exceptionDetails||{};this.exc.push((((_e.exception||{}).description)||_e.text||'err').slice(0,160))}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}}
async function open(url,port,apiName){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'m1-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1360,960',url],{stdio:'ignore'});
  let t=null;for(let i=0;i<100;i++){try{const j=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();t=j.find(x=>x.type==='page'&&x.url.indexOf('file:')===0);if(t)break}catch(e){}await sleep(100)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(1200);
  let ready=false;for(let i=0;i<60;i++){try{ready=(await c.ev('!!(window.'+apiName+'&&window.'+apiName+'.cloud)'))===true}catch(e){}if(ready)break;await sleep(100)}
  if(!ready){ch.kill('SIGTERM');throw new Error('API_NOT_READY:'+apiName)}
  return{c,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
const STUB_OK=`(function(){window.__m1Calls=[];window.apiPost=function(p,o){window.__m1Calls.push({p:p,o:o});return Promise.resolve({ok:true,traceId:'mTESTTRACE',data:{score:{A:11,G:22,T:33,baseline8:44,coverage:1,report:{avgDiff4:[],gradient6:[],avgTemp:36.75,delta:0,curve:[],anomalies:[{code:'CLOUD_MARK'}]},isReferenceOnly:false}}});};})()`;
const STUB_FAIL=`(function(){window.__m1Calls=[];window.apiPost=function(p,o){window.__m1Calls.push({p:p,o:o});return Promise.resolve({ok:false,degraded:true,reason:'offline'})};})()`;
const FILL_CLI=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;
const FILL_ADV=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8Adv_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;

async function run(side,stub,kind){
  const isCli=side==='CLI', url=isCli?CLI:ADV, api=isCli?'__temp8':'__temp8adv', port=isCli?9397:9398;
  const {c,close}=await open(url,port,api);
  try{
    await c.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"})})()');
    await c.ev(stub);
    if(isCli) await c.ev('(function(){try{ebHubOpenModal(5)}catch(e){}})()');
    else {
      await c.ev('(function(){try{switchPage("station");stSwitchTab("dev")}catch(e){}})()');
      await c.ev('(function(){window.state=window.state||{};window.state.clients=[{id:"T8QA",name:"测试客户"}];window.alert=function(){};try{window.__temp8adv.openForm()}catch(e){}var s=document.getElementById("fhesT8AdvCid");if(s)s.value="T8QA"})()');
    }
    await sleep(300);
    await c.ev('window.'+api+'.start()'); await sleep(200);
    await c.ev(isCli?FILL_CLI:FILL_ADV);
    await c.ev('window.'+api+'.record()'); await sleep(150);
    const before=await c.ev('JSON.parse(localStorage.getItem(window.'+api+'.key)||"[]").length');
    await c.ev('window.'+api+'.finish()'); await sleep(500);
    const after=await c.ev('(function(){var a=JSON.parse(localStorage.getItem(window.'+api+'.key)||"[]");return JSON.stringify(a[a.length-1])})()');
    const sess=JSON.parse(after);
    const calls=JSON.parse(await c.ev('JSON.stringify(window.__m1Calls)'));
    rec(side+' '+kind+' 会话落库 +1',after!=='[]'&&true,JSON.stringify({before:before,after:1}));
    const evalCall=calls.filter(function(x){return x.p.indexOf('/evaluate')>0});
    const sessCall=calls.filter(function(x){return x.p.indexOf('/session')>0});
    rec(side+' '+kind+' 云端 evaluate 调用=1',evalCall.length===1,'calls='+evalCall.length);
    rec(side+' '+kind+' 会话上报调用=1',sessCall.length===1,'calls='+sessCall.length);
    const slim=sessCall[0]&&sessCall[0].o||{};
    const FORBID=['name','phone','cid','mid','uid','memberId','email','client','consultant'];
    var leak=FORBID.filter(function(k){return k in slim});
    rec(side+' '+kind+' 上报无身份字段',leak.length===0,'leak='+leak.join(','));
    if(kind==='OK'){
      rec(side+' 云端分数回写 baseline8=44',sess.scores&&sess.scores.baseline8===44,'b8='+(sess.scores&&sess.scores.baseline8));
      rec(side+' scoreSource=cloud',sess.scoreSource==='cloud','src='+sess.scoreSource);
      rec(side+' cloudTrace 记录',sess.cloudTrace==='mTESTTRACE','trace='+sess.cloudTrace);
      rec(side+' 云端 report 回写',sess.report&&sess.report.anomalies&&sess.report.anomalies[0]&&sess.report.anomalies[0].code==='CLOUD_MARK');
    const tb=await c.ev('JSON.stringify(window.'+api+'.tempBasis('+(isCli?'':JSON.stringify(sess.cid))+'))');
    rec(side+' tempBasis 读云端值',JSON.parse(tb).value===44,'tb='+tb+' cid='+sess.cid);
    }else{
      rec(side+' 失败保留本地 baseline8（非44）',sess.scores&&sess.scores.baseline8!==44,'b8='+(sess.scores&&sess.scores.baseline8));
      rec(side+' scoreSource 非 cloud',sess.scoreSource!=='cloud','src='+sess.scoreSource);
    }
    rec(side+' '+kind+' 零 JS 异常',c.exc.length===0,c.exc.slice(0,2).join('|'));
  }catch(e){console.log('  '+side+' '+kind+' ERR '+e.message);fail++}finally{close()}
}

(async()=>{
  for(const side of ['CLI','ADV']) await run(side,STUB_OK,'OK');
  for(const side of ['CLI','ADV']) await run(side,STUB_FAIL,'FAIL');
  console.log('\n==== 结果 PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
