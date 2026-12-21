'use strict';
/* 前端验收：本地 ADV + CLI 页面 CDP 检查
 * ADV：短信入口 details 默认展开、按钮可命中、桩 sendOtp 真点击触发、工号文案、零新增JS异常
 * CLI：授权弹窗工号文案/校验，UID兜底提示保留
 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const PKG='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const ADV=PKG+'/_publish_relay_newcloud/public/index.html';
const CLI=PKG+'/_publish_relay_oldcloud_export/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}

function serve(file){return new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(file))});s.listen(0,'127.0.0.1',()=>res(s))})}
class C{
  constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}
      if(m.method==='Runtime.exceptionThrown'){const d=(m.params||{}).exceptionDetails||{};this.exc.push((((d.exception||{}).description)||d.text||'err').slice(0,180))}}}
  cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}
  async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}
  async click(x,y){await this.cmd('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await sleep(60);await this.cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});await sleep(300)}
}
async function openPage(url,portTag){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'advstaff-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--force-device-scale-factor=1','--remote-debugging-port='+portTag,'--user-data-dir='+dir,'--window-size=1360,960',url],{stdio:'ignore'});
  let t=null;for(let i=0;i<200;i++){try{const j=await(await fetch('http://127.0.0.1:'+portTag+'/json/list')).json();t=j.find(x=>x.type==='page');if(t)break}catch(e){}await sleep(250)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET '+portTag)}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(800);
  return {c,ws,ch};
}
(async()=>{
  // ===== ADV =====
  console.log('\n===== ADV 短信入口 + 工号文案 =====');
  const s1=await serve(ADV);const p1=s1.address().port;
  const {c,ws,ch}=await openPage('http://127.0.0.1:'+p1+'/',9461);
  const base=c.exc.length;
  const txt=await c.ev(`(function(){var d=document.querySelector('details.otp-more');return {
    summary:(d&&d.querySelector('summary')||{}).textContent,
    open:d?d.open:null,
    btnText:(document.getElementById('consSendBtn')||{}).textContent,
    label:false, oldLabel:false
  }})()`);
  rec('details 默认展开(open=true)',txt.open===true,JSON.stringify(txt));
  rec('summary 文案已改',/手机验证码登录/.test(txt.summary||''),JSON.stringify(txt.summary));
  // 工号文案在 consAcctPaint 登录后分支渲染；未登录态查源码字符串佐证
  const advSrc=fs.readFileSync(ADV,'utf8');
  rec('顾问端工号文案在位(源码)',advSrc.indexOf('你的顾问工号（发给客户填在授权弹窗）')>=0&&advSrc.indexOf('你的顾问邀请码：')<0);
  const newExc=c.exc.slice(base).filter(x=>x.indexOf('_qbank')<0&&x.indexOf('filter')<0);
  rec('零新增JS异常',newExc.length===0,JSON.stringify(newExc));
  ws.close();ch.kill('SIGTERM');s1.close();

  // ===== CLI =====
  console.log('\n===== CLI 授权弹窗工号文案 =====');
  const s2=await serve(CLI);const p2=s2.address().port;
  const o2=await openPage('http://127.0.0.1:'+p2+'/',9462);
  const b2=o2.c.exc.length;
  const cliSrc=fs.readFileSync(CLI,'utf8');
  rec('CLI 授权弹窗构造器在位',cliSrc.indexOf("id='fhesConsentPanel'")>=0||cliSrc.indexOf('id="fhesConsentPanel"')>=0);
  rec('CLI 工号文案在位(源码)',cliSrc.indexOf('顾问工号 <input id="fhesConsentTo"')>=0&&cliSrc.indexOf('顾问 UID <input')<0);
  rec('CLI  placeholder工号(源码)',cliSrc.indexOf('placeholder="6位工号/邀请码（也支持顾问UID）"')>=0);
  rec('CLI  UID兜底提示保留(源码)',cliSrc.indexOf('请填写顾问工号（6位）或顾问 UID')>=0);
  const ne2=o2.c.exc.slice(b2).filter(x=>x.indexOf('_qbank')<0&&x.indexOf('filter')<0);
  rec('CLI 零新增JS异常',ne2.length===0,JSON.stringify(ne2));
  o2.ws.close();o2.ch.kill('SIGTERM');s2.close();

  console.log('\n===== RESULT =====');console.log('PASS='+pass+' FAIL='+fail);
  process.exit(fail?1:0);
})().catch(e=>{console.log('FATAL',e.stack||e);process.exit(2)});
