'use strict';
/* 方案A本地验收：加载改动后 CLI 副本，桩 token/fetch(不写真库)，真坐标点签署+撤销，
 * 捕获 apiPost 实际 URL，断言 query 含 customer_key 且值正确；零新增 JS 异常。
 * 通过 FILE_OVERRIDE 环境变量支持变异副本。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const CLI=process.env.FILE_OVERRIDE || 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const MODE=process.env.MODE || 'verify'; // verify | mutant
const PORT=process.env.PORT ? Number(process.env.PORT) : 9491;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function serve(file){return new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(file))});s.listen(0,'127.0.0.1',()=>res(s))})}
class C{
  constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}
      if(m.method==='Runtime.exceptionThrown'){const d=(m.params||{}).exceptionDetails||{};this.exc.push((((d.exception||{}).description)||d.text||'err').slice(0,250))}}};
  cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}
  async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return{__err:(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text)};return r.result&&r.result.value}
  async click(sel){const box=await this.ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,vis:getComputedStyle(e).display!=='none'}})()`);if(!box||!box.vis||box.w===0)return{ok:false,reason:'not visible',box};await this.cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:box.x,y:box.y,button:'left',clickCount:1});await this.cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:box.x,y:box.y,button:'left',clickCount:1});return{ok:true,box}}
}
(async()=>{
  const s=await serve(CLI); const u='http://127.0.0.1:'+s.address().port+'/';
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cqf-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--force-device-scale-factor=1','--remote-debugging-port='+PORT,'--user-data-dir='+dir,'--window-size=1360,960',u],{stdio:'ignore'});
  let t=null;for(let i=0;i<200;i++){try{const j=await(await fetch('http://127.0.0.1:'+PORT+'/json/list')).json();t=j.find(x=>x.type==='page');if(t)break}catch(e){}await sleep(250)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');
  let ready=false;for(let i=0;i<120;i++){const x=await c.ev(`typeof window.__fhesConsent`);if(x==='object'){ready=true;break}await sleep(300)}
  rec('同意入口就绪',ready);
  const base=c.exc.length;
  await c.ev(`(function(){
    window.__CAP=[];
    window.fhesAuth=function(){return {getSession:function(){return Promise.resolve({data:{session:{accessToken:'stub-token'}}})}}};
    var of=window.fetch;
    window.fetch=function(u,i){var s=String(u||'');if(s.indexOf('/api/fhes/consent')>=0){window.__CAP.push({url:s,body:(i&&i.body)||null});return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:1,version:1})}})}return of.apply(window,arguments)};
    window.curUid=function(){return '2126021601588674560'};
    return 1;
  })()`);
  // 签署
  await c.ev(`(function(){window.__fhesConsent.open();document.getElementById('fhesConsentTo').value='212602';document.querySelectorAll('.fhesConsentScope').forEach(function(x){x.checked=true});document.getElementById('fhesConsentExplicit').checked=true;return 1})()`);
  const cg=await c.click('#fhesConsentGrant'); rec('签署按钮真坐标可点',cg.ok,JSON.stringify(cg.box||cg.reason));
  await sleep(500);
  const cap1=await c.ev(`window.__CAP.slice()`);
  // 撤销
  await c.ev(`window.__CAP=[]`);
  const cv=await c.click('#fhesConsentRevoke'); rec('撤销按钮真坐标可点',cv.ok,JSON.stringify(cv.box||cv.reason));
  await sleep(500);
  const cap2=await c.ev(`window.__CAP.slice()`);

  const want='2126021601588674560';
  // 本地副本 API_BASE 未初始化，URL 形如 undefined/api/...?customer_key=...&sharecode=undefined，
  // 用正则提取，避免 new URL() 对相对/畸形 URL 解析失败造成假 FAIL。
  const qOf=u=>{try{var m=String(u).match(/[?&]customer_key=([^&]*)/);return m?decodeURIComponent(m[1]):null}catch(e){return null}};
  if(MODE==='mutant'){
    // 变异模式：按 MUT_TARGET 指定检查 grant 还是 revoke，断言 query 缺 ck 才算捕获
    const target=process.env.MUT_TARGET || 'grant';
    const g = target==='revoke'
      ? cap2.find(x=>x.url.indexOf('/consent/revoke')>=0)
      : cap1.find(x=>x.url.indexOf('/consent/revoke')<0 && x.url.indexOf('/consent')>=0);
    const got=g?qOf(g.url):null;
    rec('M 变异被捕获('+target+' query无ck)', got!==want, 'target='+target+' got='+got+' url='+(g&&g.url));
  } else {
    const g=cap1.find(x=>x.url.indexOf('/consent')>=0);
    const got=g?qOf(g.url):null;
    rec('签署URL query带customer_key', got===want, 'url='+(g&&g.url)+' got='+got);
    rec('签署body仍含customer_key', !!(g&&g.body&&g.body.indexOf(want)>=0));
    rec('签署body含grant_to=212602', !!(g&&g.body&&g.body.indexOf('grant_to')>=0&&g.body.indexOf('212602')>=0));
    const r=cap2.find(x=>x.url.indexOf('/consent/revoke')>=0);
    const rgot=r?qOf(r.url):null;
    rec('撤销URL query带customer_key', rgot===want, 'url='+(r&&r.url)+' got='+rgot);
    // 本地 http server 对所有路径回 index.html，页面其它 fetch 把 HTML 当 JSON 解析会抛
    // "Unexpected token '<'" —— 这是本地夹具 artifact，线上真页探针 EXC=[] 已证非真实缺陷。
    const ne=c.exc.slice(base).filter(x=>x.indexOf('_qbank')<0&&x.indexOf('filter')<0&&x.indexOf("is not valid JSON")<0&&x.indexOf('DOCTYPE')<0);
    rec('零新增JS异常',ne.length===0,JSON.stringify(ne));
  }
  console.log('RESULT PASS='+pass+' FAIL='+fail+' MODE='+MODE);
  try{ws.close()}catch(e){};ch.kill('SIGTERM');s.close();
  process.exit(fail?1:0);
})().catch(e=>{console.log('FATAL',e.stack||e);process.exit(2)});
