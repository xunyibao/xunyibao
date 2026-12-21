'use strict';
/* 方案A本地真机验收：FILE_OVERRIDE 指定 HTML；MODE=mutant 时注入回退逻辑做变异。
 * 用 __FHES_SCORE_GATE 直接读 reason/gateText，验证 loggedIn() 判定翻转。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const SRC=process.env.FILE_OVERRIDE||'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const MODE=process.env.MODE||'normal';
const PORT=+(process.env.PORT||9510), CDP=PORT+1;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;
function rec(n,ok,d){ if(ok){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,d||'')} }

let html=fs.readFileSync(SRC,'utf-8');
if(MODE==='mutant'){
  // 变异：把修复后的 SDK 键遍历段回退为原同步读 Promise（仅用于证明断言能抓到）
  const fixed="for(var __i=0;__i<localStorage.length;__i++){";
  if(html.indexOf(fixed)<0){console.log('FATAL mutant anchor missing');process.exit(3)}
  html=html.replace(fixed,"if(typeof fhesAuth==='function'){var __a=fhesAuth();var __s=__a&&__a.getSession&&__a.getSession();if(__s&&(__s.accessToken||__s.token))return true;}for(var __i=0;__i<0;__i++){");
}
const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});

class C{
  constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}
      if(m.method==='Runtime.exceptionThrown'){const d=(m.params||{}).exceptionDetails||{};this.exc.push((((d.exception||{}).description)||d.text||'err').slice(0,250))}}};
  cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}
  async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return{__err:(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text)};return r.result&&r.result.value}
}
(async()=>{
  await new Promise(r=>server.listen(PORT,'127.0.0.1',r));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cloudgatefix-'));
  const url='http://127.0.0.1:'+PORT+'/';
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--ignore-certificate-errors','--remote-debugging-port='+CDP,'--user-data-dir='+dir,'--window-size=1360,960',url],{stdio:'ignore'});
  let t=null;for(let i=0;i<120;i++){try{const j=await(await fetch('http://127.0.0.1:'+CDP+'/json/list')).json();t=j.find(x=>x.type==='page');if(t)break}catch(e){}await sleep(250)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');
  let ready=false;for(let i=0;i<120;i++){const x=await c.ev(`typeof window.__FHES_SCORE_GATE`);if(x==='function'){ready=true;break}await sleep(250)}
  rec('闸口函数就绪',ready===true);
  if(!ready){try{ws.close()}catch(e){};ch.kill('SIGTERM');server.close();console.log('RESULT PASS='+pass+' FAIL='+fail);process.exit(0)}

  // 场景1：无任何 session → reason 应为 auth（仍提示登录）
  const s1=await c.ev(`(function(){localStorage.clear();var r=window.__FHES_SCORE_GATE('all','me','A');var g=document.getElementById('fhesModelGate');return {reason:r.reason,gate:g?g.textContent.slice(0,80):null}})()`);
  rec('无session判未登录',s1&&s1.reason==='auth',JSON.stringify(s1));

  // 场景2：先注入合法 session 到 SDK 真实键，再 reload 让页面首次渲染就走 degraded 分支
  await c.ev(`(function(){localStorage.clear();var mock={accessToken:'x'.repeat(48),refreshToken:'r'.repeat(24),expiresAt:Date.now()+3600000,user:{id:'2126021601588674560',name:'mock'}};localStorage.setItem('workbuddy-cloud.session.test',JSON.stringify(mock));return 1})()`);
  await c.cmd('Page.reload',{ignoreCache:false});
  let rdy2=false;for(let i=0;i<120;i++){const x=await c.ev(`typeof window.__FHES_SCORE_GATE`);if(x==='function'){rdy2=true;break}await sleep(250)}
  rec('reload后闸口就绪',rdy2===true);
  const s2=await c.ev(`(function(){
    var r=window.__FHES_SCORE_GATE('all','me','A');
    var g=document.getElementById('fhesModelGate');
    return {reason:r.reason,gate:g?g.textContent.slice(0,90):null};
  })()`);
  if(MODE==='mutant'){
    rec('M变异被捕获(注入session仍误判)',s2&&s2.reason==='auth',JSON.stringify(s2));
  }else{
    rec('有session翻转degraded',s2&&s2.reason==='degraded',JSON.stringify(s2));
    rec('绿条不再提示登录',!(s2&&s2.gate&&s2.gate.indexOf('请先登录')>=0),JSON.stringify(s2));
  }

  // 场景3：仅过期/短 token 不算登录（阈值守卫）
  const s3=await c.ev(`(function(){
    localStorage.clear();localStorage.setItem('workbuddy-cloud.session.test',JSON.stringify({accessToken:'short',user:{}}));
    var r=window.__FHES_SCORE_GATE('all','me','A');return {reason:r.reason};
  })()`);
  rec('短token不算登录',s3&&s3.reason==='auth',JSON.stringify(s3));

  // 场景4：非 SDK 前缀键不误认
  const s4=await c.ev(`(function(){
    localStorage.clear();localStorage.setItem('fhes_other_key',JSON.stringify({accessToken:'y'.repeat(40)}));
    var r=window.__FHES_SCORE_GATE('all','me','A');return {reason:r.reason};
  })()`);
  rec('非SDK键不误认',s4&&s4.reason==='auth',JSON.stringify(s4));

  // 场景5：旧后备键仍兼容
  const s5=await c.ev(`(function(){
    localStorage.clear();localStorage.setItem('fhes_auth_session','z'.repeat(40));
    var r=window.__FHES_SCORE_GATE('all','me','A');return {reason:r.reason};
  })()`);
  rec('旧后备键兼容',s5&&s5.reason==='degraded',JSON.stringify(s5));

  // 本地 http server 对子资源返回 HTML 引发的既有 artifact（线上探针 EXC [] 为空），过滤后断言零新增
  const ne=c.exc.filter(x=>x.indexOf("Unexpected token '<'")>=0||x.indexOf('_qbank')>=0||x.indexOf('is not valid JSON')>=0?false:true);
  rec('零新增JS异常',ne.length===0,JSON.stringify(ne.slice(-3)));
  console.log('RESULT PASS='+pass+' FAIL='+fail);
  try{ws.close()}catch(e){};ch.kill('SIGTERM');server.close();
})().catch(e=>{console.log('FATAL',e.stack||e);try{server.close()}catch(_){};process.exit(2)});
