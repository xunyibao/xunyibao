'use strict';
/* 签署 not_self + 绿条残留 双修 本地真机验收（星衡 2026-12-21）
 * 加载改动后 CLI 副本，桩 cloudUid/curUser/fetch（不写真库）。
 * A：真坐标点签署，捕获 apiPost(url) 的 customer_key == 云 sub（212085...），且 != 业务 UID（UMTLI6RD877J）。
 * B：构造 #fhesModelGate 绿条 DOM，喂 grayHit=true 的 diagnose 响应，断言绿条被移除、缓存写入。
 * 通过 FILE_OVERRIDE 支持变异副本；MODE=mutant 断言反向。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const CLI=process.env.FILE_OVERRIDE || 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const MODE=process.env.MODE || 'verify';
const PORT=process.env.PORT ? Number(process.env.PORT) : 9507;
const CLOUD_SUB='2120857388729761792';
const BIZ_UID='UMTLI6RD877J';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function serve(file){return new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(file))});s.listen(0,'127.0.0.1',()=>res(s))})}
class C{
  constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}
      if(m.method==='Runtime.exceptionThrown'){const d=(m.params||{}).exceptionDetails||{};this.exc.push((((d.exception||{}).description)||d.text||'err').slice(0,220))}}};
  cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}
  async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return{__err:(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text)};return r.result&&r.result.value}
  async click(sel){const box=await this.ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,vis:getComputedStyle(e).display!=='none'}})()`);if(!box||!box.vis||box.w===0)return{ok:false,reason:'not visible',box};await this.cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:box.x,y:box.y,button:'left',clickCount:1});await this.cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:box.x,y:box.y,button:'left',clickCount:1});return{ok:true,box}}
}
(async()=>{
  const s=await serve(CLI); const u='http://127.0.0.1:'+s.address().port+'/';
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sgf-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--force-device-scale-factor=1','--remote-debugging-port='+PORT,'--user-data-dir='+dir,'--window-size=1360,960',u],{stdio:'ignore'});
  let t=null;for(let i=0;i<200;i++){try{const j=await(await fetch('http://127.0.0.1:'+PORT+'/json/list')).json();t=j.find(x=>x.type==='page');if(t)break}catch(e){}await sleep(250)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');
  let ready=false;for(let i=0;i<160;i++){const x=await c.ev(`(typeof window.__fhesConsent)+'|'+(typeof window.__fhesModelShadow)`);if(x==='object|function'){ready=true;break}await sleep(300)}
  rec('同意入口+shadow钩子就绪',ready);

  const baseExc=c.exc.length;
  // 分步桩，逐步验错
  let r;
  r=await c.ev(`window.__CAP=[]; 'ok'`);
  r=await c.ev(`window.cloudUid=function(){return '${CLOUD_SUB}'}; String(window.cloudUid())`);
  rec('桩 cloudUid=云sub', r===CLOUD_SUB, 'r='+r);
  r=await c.ev(`window.curUser=function(){return {id:'${BIZ_UID}',uid:'${CLOUD_SUB}'}}; String(window.curUser().id)`);
  rec('桩 curUser().id=业务UID', r===BIZ_UID, 'r='+r);
  r=await c.ev(`(function(){
    var of=window.fetch;
    window.fetch=function(u,i){
      var s=String(u||'');
      if(s.indexOf('/api/fhes/consent')>=0){window.__CAP.push({url:s,body:(i&&i.body)||null});return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:1,version:1})}})}
      if(s.indexOf('/api/model/diagnose')>=0){return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:1,grayHit:true,data:{systems:{personal:{total:{idx:88}}}}})}})}
      if(s.indexOf('/api/model/version')>=0){return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:1,data:{svcVersion:'0.2.0'}})}})}
      return of.apply(window,arguments)};
    return 'ok';
  })()`);
  rec('桩 fetch 安装', r==='ok', 'r='+r);

  // ---- A: 签署 uid() 优先级 ----
  const uidVal=await c.ev(`String(window.__fhesConsent.uid())`);
  if(MODE==='mutant'){
    rec('M 变异被捕获(uid仍返回业务UID)', uidVal!==CLOUD_SUB, 'uid()='+uidVal);
  }else{
    rec('A uid()优先返回云sub', uidVal===CLOUD_SUB, 'uid()='+uidVal);
    rec('A uid()非业务UID', uidVal!==BIZ_UID);
  }

  await c.ev(`(function(){window.__fhesConsent.open();document.getElementById('fhesConsentTo').value='212602';document.querySelectorAll('.fhesConsentScope').forEach(function(x){x.checked=true});document.getElementById('fhesConsentExplicit').checked=true;return 1})()`);
  const cg=await c.click('#fhesConsentGrant'); rec('签署按钮真坐标可点',cg.ok,JSON.stringify(cg.box||cg.reason));
  await sleep(600);
  const capRaw=await c.ev(`window.__CAP.slice()`);
  const cap=Array.isArray(capRaw)?capRaw:[];
  if(!Array.isArray(capRaw)) rec('__CAP 数组回传', false, 'capRaw='+JSON.stringify(capRaw));
  const qOf=u=>{try{var m=String(u).match(/[?&]customer_key=([^&]*)/);return m?decodeURIComponent(m[1]):null}catch(e){return null}};
  const g=cap.find(x=>x.url.indexOf('/consent')>=0 && x.url.indexOf('/revoke')<0);
  const got=g?qOf(g.url):null;
  if(MODE==='mutant'){
    rec('M 变异被捕获(签署ck仍为业务UID)', got!==CLOUD_SUB, 'got='+got);
  }else{
    rec('A 签署URL customer_key=云sub', got===CLOUD_SUB, 'got='+got+' url='+(g&&g.url));
    rec('A 签署ck非业务UID', got!==BIZ_UID);
  }

  // ---- B: 绿条移除（mutant 模式跳过 A 变异，仅 MUT_TARGET=green 时验证 B 捕获）----
  if(MODE!=='mutant' || process.env.MUT_TARGET==='green'){
    await c.ev(`(function(){var g=document.getElementById('fhesModelGate');if(!g){g=document.createElement('div');g.id='fhesModelGate';document.body.appendChild(g)}g.textContent='绿条测试';return 1})()`);
    rec('B 绿条DOM构造成功', (await c.ev(`!!document.getElementById('fhesModelGate')`))===true);
    // 用未跑过的 mid 触发全新 shadow（done[key] 去重不会跳过），验证 grayHit 成功分支移除绿条
    await c.ev(`window.__fhesModelShadow('personal','greenTest','A')`);
    await sleep(700);
    const b2=await c.ev(`(function(){var g=document.getElementById('fhesModelGate');var a=window.__FHES_MODEL_AUTHORITATIVE['personal~greenTest~A'];return {gateStill:!!g,auth:!!(a&&a.systems)}})()`);
    rec('B grayHit成功后绿条被移除', !!(b2&&b2.gateStill===false), JSON.stringify(b2));
    rec('B 权威缓存仍写入', !!(b2&&b2.auth===true), JSON.stringify(b2));
  }

  const ne=c.exc.slice(baseExc).filter(x=>x.indexOf('_qbank')<0&&x.indexOf('DOCTYPE')<0&&x.indexOf("is not valid JSON")<0&&x.indexOf("Unexpected token")<0);
  rec('零新增JS异常',ne.length===0,JSON.stringify(ne.slice(0,3)));
  console.log('RESULT PASS='+pass+' FAIL='+fail+' MODE='+MODE);
  try{ws.close()}catch(e){};ch.kill('SIGTERM');s.close();
  process.exit(fail?1:0);
})().catch(e=>{console.log('FATAL',e.stack||e);process.exit(2)});
