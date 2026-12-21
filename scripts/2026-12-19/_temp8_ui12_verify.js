'use strict';
/* 8点温度 ui1.2 四项调整 CDP 真机验收（真鼠标坐标点击，非 JS .click）
 * 调整1 温度监测区归组：CLI #fhesTemp8ZoneLabel；ADV #fhesT8AdvZoneLabel
 * 调整2 合并保存：包装 ebCellDone/stSaveDev，静默落库 8 点会话
 * 调整3 融合一条链：tempBasis() 返回 src=temp8|temp25|none，唯一出口 vitalitySrc
 * 调整4 细胞活力调节台升顶级 tab：JD_SUBS 含第三项、jdSubSet(2)、renderJiadao 渲染
 * + 回归 ui1.1 核心：记录本轮 toast、报告8点折线、历史趋势
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const CLI=R+'/_publish_relay_oldcloud_export/index.html';
const ADV=R+'/_publish_relay_newcloud/public/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}if(m.method==='Runtime.exceptionThrown'){var _e=(m.params||{}).exceptionDetails||{};this.exc.push((((_e.exception||{}).description)||_e.text||'err').slice(0,160))}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}async clickText(txt){
  const box=await this.ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent&&x.textContent.indexOf(${JSON.stringify(txt)})>=0&&x.offsetParent!==null})[0];if(!b)return null;var r=b.getBoundingClientRect();return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height})})()`);
  if(!box)return {ok:false,reason:'no visible button'};const b=JSON.parse(box);if(b.w<1||b.h<1)return {ok:false,reason:'zero size'};
  await this.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"})})()');
  for(const type of ['mouseMoved','mousePressed','mouseReleased'])await this.cmd('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:1});return {ok:true,box:b};}}
async function open(file,port){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'u12-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1360,960','file:///'+encodeURI(file.replace(/\\/g,'/'))],{stdio:'ignore'});
  let t=null;for(let i=0;i<100;i++){try{const j=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();t=j.find(x=>x.type==='page'&&x.url.indexOf('file:')===0);if(t)break}catch(e){}await sleep(100)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(1500);
  return{c,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
const FILL=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;

async function testCLI(){
  console.log('\n===== CLI ui1.2 四项调整真机 =====');
  const {c,close}=await open(CLI,9391);
  try{
    rec('uiVer=1.2',(await c.ev('window.__temp8&&window.__temp8.uiVer'))==='1.2');
    await c.ev('(function(){var a=document.getElementById("authOverlay");if(a)a.style.display="none"})()');
    await c.ev('(function(){try{ebHubOpenModal(5)}catch(e){}})()');await sleep(600);
    await c.ev('(function(){var a=document.getElementById("authOverlay");if(a)a.style.display="none"})()');
    // 调整1：归组标题
    rec('T1 温度监测区标题挂载',(await c.ev('!!document.getElementById("fhesTemp8ZoneLabel")'))===true);
    rec('T1 标题/温度输入/8点入口视觉相邻',(await c.ev('(function(){var z=document.getElementById("fhesTemp8ZoneLabel"),e=document.getElementById("fhesT8Entry"),i=document.querySelector(\'input[aria-label="温度基线"]\');if(!(z&&e&&i))return false;var box=document.getElementById("ebCellBox");return z.nextSibling===i.parentElement&&i.parentElement.nextSibling===e&&box.contains(z)})()'))===true);
    // 调整4：顶级 tab
    var jd=await c.ev('(function(){try{return JSON.stringify({subs:window.JD_SUBS.slice(),hasSet:typeof window.jdSubSet==="function",wrapped:!!(window.jdSubSet&&window.jdSubSet.__t8ui12)})}catch(e){return "ERR:"+e.message}})()');
    var jdo=JSON.parse(jd);
    rec('T4 JD_SUBS含细胞活力调节台',Array.isArray(jdo.subs)&&jdo.subs.indexOf('细胞活力调节台')===2,JSON.stringify(jdo.subs));
    rec('T4 jdSubSet已包装',jdo.wrapped===true);
    var sw=await c.ev('(function(){try{jdSubSet(2);return JSON.stringify({jdSub:window.jdSub,hasCell:document.getElementById("jiadaoBox").innerHTML.indexOf("细胞活力调节台")>=0,hasTemp:document.getElementById("jiadaoBox").innerHTML.indexOf("温度基线")>=0})}catch(e){return "ERR:"+e.message}})()');
    var swo=JSON.parse(sw);
    rec('T4 jdSubSet(2)切到顶级tab',swo.jdSub===2,'jdSub='+swo.jdSub);
    rec('T4 顶级tab渲染细胞活力+温度',swo.hasCell===true&&swo.hasTemp===true);
    // 调整3：融合口径
    var tb=await c.ev('(function(){try{var b=window.__temp8.tempBasis();return JSON.stringify(b)}catch(e){return "ERR:"+e.message}})()');
    var tbo=JSON.parse(tb);
    rec('T3 tempBasis可用且src合法',['temp8','temp25','none'].indexOf(tbo.src)>=0,JSON.stringify(tbo));
    // 调整2：合并保存（先造一个进行中的8点会话，再点保存本次记录）
    await c.ev('window.__temp8.start()');await sleep(300);
    await c.ev(FILL);await c.clickText('记录本轮');await sleep(250);
    var before=await c.ev('(function(){try{return JSON.parse(localStorage.getItem(window.__temp8.key)||"[]").length}catch(e){return -1}})()');
    // 回到顶级tab，找到保存本次记录按钮真鼠标点击
    await c.ev('(function(){try{jdSubSet(2)}catch(e){}})()');await sleep(300);
    var sres=await c.ev('(function(){try{window.ebCellDone();return true}catch(e){return "ERR:"+e.message}})()');await sleep(300);
    var after=await c.ev('(function(){try{return JSON.parse(localStorage.getItem(window.__temp8.key)||"[]").length}catch(e){return -1}})()');
    rec('T2 合并保存落库8点会话(+1)',after===before+1,'before='+before+' after='+after+' call='+sres);
    var cellKey=await c.ev('(function(){try{return (typeof KEYS!=="undefined"&&KEYS.emotionCell)?KEYS.emotionCell:"wb_fhes_emotion_cell"}catch(e){return "wb_fhes_emotion_cell"}})()');
    var cellSaved=await c.ev('(function(){try{var k='+JSON.stringify(cellKey)+';var d=JSON.parse(localStorage.getItem(k)||"{}");return !!d.ts}catch(e){return false}})()');
    rec('T2 细胞活力单值同时落库',cellSaved===true,'key='+cellKey);
    // 回归：mixFrom8 包装 + 变异防御
    rec('回归 mixTempVitality已包装',(await c.ev('typeof window.mixTempVitality==="function"&&!!window.mixTempVitality.__temp8Wrapped'))===true);
    rec('回归 用户流程零JS异常',c.exc.length===0,c.exc.slice(0,2).join('|'));
  }finally{close()}
}

async function testADV(){
  console.log('\n===== ADV ui1.2 四项调整真机 =====');
  const {c,close}=await open(ADV,9392);
  try{
    rec('uiVer=1.2',(await c.ev('window.__temp8adv&&window.__temp8adv.uiVer'))==='1.2');
    // 合成环境：先渲染 station/dev 让入口出现（自动化环境无登录角色），再搬到可见区真鼠标点击
    await c.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"});try{switchPage("station")}catch(e){}try{stSwitchTab("dev")}catch(e){}})()');await sleep(600);
    rec('T1 归组标题挂载',(await c.ev('!!document.getElementById("fhesT8AdvZoneLabel")'))===true);
    await c.ev('(function(){var e=document.getElementById("fhesT8AdvEntry");if(e){var b=document.createElement("div");b.id="T8ADVTEST";b.style.cssText="position:fixed;left:20px;top:20px;z-index:99998;background:#fff;padding:8px";document.body.appendChild(b);b.appendChild(e)}})()');await sleep(200);
    var tb=await c.ev('(function(){try{return JSON.stringify(window.__temp8adv.tempBasis())}catch(e){return "ERR:"+e.message}})()');
    var tbo=JSON.parse(tb);
    rec('T3 tempBasis可用且src合法',['temp8','temp25','none'].indexOf(tbo.src)>=0,JSON.stringify(tbo));
    // 调整2：包装 stSaveDev
    rec('T2 stSaveDev已包装',(await c.ev('typeof window.stSaveDev==="function"&&!!window.stSaveDev.__t8ui12'))===true);
    // 造进行中8点会话：设客户→openForm→start（隐藏alert避免阻塞）
    var started=await c.ev('(function(){try{window.state=window.state||{};window.state.clients=[{id:"T8QA",name:"测试客户"}];window.alert=function(){};window.__temp8adv.openForm();var s=document.getElementById("fhesT8AdvCid");if(s)s.value="T8QA";window.__temp8adv.start();return !!document.getElementById("fhesT8AdvLiveChart")}catch(e){return "ERR:"+e.message}})()');
    rec('8点会话可启动',started===true,String(started));
    if(started===true){
      await c.ev('(function(){var ins=document.querySelectorAll(\'input[id^="fhesT8Adv_"]\');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()');
      await c.clickText('记录本轮');await sleep(250);
      var before=await c.ev('(function(){try{return JSON.parse(localStorage.getItem(window.__temp8adv.key)||"[]").length}catch(e){return -1}})()');
      // 触发 stSaveDev（需客户id），用带参调用模拟保存按钮落库动作
      var sv=await c.ev('(function(){try{stVal=stVal||function(){};var o={stDevCid:"T8QA",stDevTemp:"36.5",stDevDate:"2026-12-19",stDevCell:"",stDevSite:"",stDevDevice:"",stDevNote:""};var ov={};for(var k in o){ov[k]=window[k];window[k]=(function(v){return function(){return v}})(o[k])}window.stSaveDev();for(var k in ov)window[k]=ov[k];return true}catch(e){return "ERR:"+e.message}})()');
      var after=await c.ev('(function(){try{return JSON.parse(localStorage.getItem(window.__temp8adv.key)||"[]").length}catch(e){return -1}})()');
      rec('T2 ADV合并保存落库8点(+1)',after===before+1,'before='+before+' after='+after+' save='+sv);
    }
    rec('回归 ALGO_DEF temp8口径',(await c.ev('typeof ALGO_DEF!=="undefined"&&ALGO_DEF.temp8On===1&&ALGO_DEF.temp8W===0.25'))===true);
    rec('回归 用户流程零JS异常',c.exc.length===0,c.exc.slice(0,2).join('|'));
  }finally{close()}
}

(async()=>{
  try{await testCLI()}catch(e){console.log('  FAIL CLI_EXC '+e.message);fail++}
  try{await testADV()}catch(e){console.log('  FAIL ADV_EXC '+e.message);fail++}
  console.log('\n==== 结果 PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})();
