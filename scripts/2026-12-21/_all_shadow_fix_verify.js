'use strict';
/* 补 all shadow 修复 本地真机验收（星衡 2026-12-21）
 * 关键：桩用 addScriptToEvaluateOnNewDocument 在文档加载前注入，
 * 让页面 setInterval 自动跑的 shadow('all') 被真实拦截 → 验证注入行确实执行（非手动调、非假绿）。
 * T1: 页面自然加载后 all~me~A + personal~me~A 权威缓存均写入
 * T2: 报告卡 diag('all','me','A') 命中 gate ok、不插绿条
 * T3: 降级不假绿
 * MODE=mutant（FILE_OVERRIDE=无注入副本）→ T1/T2 应失败被捕获。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const CLI=process.env.FILE_OVERRIDE || 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const MODE=process.env.MODE||'verify';
const PORT=process.env.PORT?Number(process.env.PORT):9560;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;
function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function serve(file){return new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(file))});s.listen(0,'127.0.0.1',()=>res(s))})}
class C{
  constructor(ws){this.ws=ws;this.n=0;this.p=new Map();
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}};}
  cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}
  async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return{__err:(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text)};return r.result&&r.result.value}
}
(async()=>{
  const s=await serve(CLI); const u='http://127.0.0.1:'+s.address().port+'/';
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asf-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--force-device-scale-factor=1','--remote-debugging-port='+PORT,'--user-data-dir='+dir,'--window-size=1280,900','about:blank'],{stdio:'ignore'});
  let t=null;for(let i=0;i<200;i++){try{const j=await(await fetch('http://127.0.0.1:'+PORT+'/json/list')).json();t=j.find(x=>x.type==='page');if(t)break}catch(e){}await sleep(250)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');

  // 文档加载前注入桩：diagnose 成功含 all systems；version 成功；loggedIn=true
  await c.cmd('Page.addScriptToEvaluateOnNewDocument',{source:`(function(){
    try{ window.loggedIn=function(){return true}; }catch(e){}
    var of=window.fetch;
    window.fetch=function(u,i){
      var s=String(u||'');
      if(s.indexOf('/api/model/diagnose')>=0) return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:true,grayHit:true,data:{systems:{all:{total:{idx:77}},personal:{total:{idx:77}}},_tag:'diag'}})}});
      if(s.indexOf('/api/model/version')>=0) return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:1,data:{svcVersion:'0.2.0'}})}});
      return of.apply(window,arguments)};
  })();`});
  await c.cmd('Page.navigate',{url:u});

  let ready=false;for(let i=0;i<160;i++){const x=await c.ev('typeof window.__fhesModelShadow');if(x==='function'){ready=true;break}await sleep(300)}
  rec('shadow钩子就绪',ready);
  await sleep(2500); // 等页面 setInterval 自动跑 shadow('personal') + shadow('all')

  const keys=await c.ev(`JSON.stringify({auth:Object.keys(window.__FHES_MODEL_AUTHORITATIVE||{}),shadow:Object.keys(window.__FHES_MODEL_SHADOW||{})})`);
  const K=JSON.parse(keys||'{}');
  if(MODE==='mutant'){
    rec('M 变异被捕获(页面自动加载未写all~me~A)', (K.auth||[]).indexOf('all~me~A')<0, 'auth='+keys);
    rec('M 变异对照(personal~me~A仍写入)', (K.auth||[]).indexOf('personal~me~A')>=0, 'auth='+keys);
  }else{
    rec('T1 页面自动写all~me~A', (K.auth||[]).indexOf('all~me~A')>=0, 'auth='+keys);
    rec('T1 页面自动写personal~me~A', (K.auth||[]).indexOf('personal~me~A')>=0, 'auth='+keys);
  }

  // T2: 报告卡 diag('all','me','A') 命中
  const g1=await c.ev(`(function(){try{var r=window.__FHES_SCORE_GATE('all','me','A');return {ok:r.ok,blocked:!!r.blocked,tag:(r.data&&r.data._tag)||null}}catch(e){return {err:String(e)}}})()`);
  if(MODE==='mutant'){
    rec('M 变异被捕获(gate查all未命中)', !(g1&&g1.ok===true), JSON.stringify(g1));
  }else{
    rec('T2 gate查all命中shadow', g1&&g1.ok===true&&g1.tag==='diag', JSON.stringify(g1));
    const d1=await c.ev(`(function(){try{var r=window.__sixSysApi.diag('all','me','A');return {tag:(r&&r._tag)||null,blocked:!!(r&&r.__blocked)}}catch(e){return {err:String(e)}}})()`);
    rec('T2 报告卡diag(all)命中真实数据', d1&&d1.tag==='diag'&&d1.blocked===false, JSON.stringify(d1));
  }

  // T3: 降级不假绿（verify 模式）
  if(MODE!=='mutant'){
    await c.ev(`(function(){var of=window.fetch;window.fetch=function(u,i){var s=String(u||'');if(s.indexOf('/api/model/diagnose')>=0)return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:false,degraded:true,reason:'x'})}});return of.apply(window,arguments)};window.__fhesModelShadow('all','degAll','A');return 'ok'})()`);
    await sleep(600);
    const sh=await c.ev(`window.__FHES_MODEL_SHADOW['all~degAll~A']||null`);
    const g3=await c.ev(`(function(){var r=window.__FHES_SCORE_GATE('all','degAll','A');return {ok:r.ok,blocked:!!r.blocked}})()`);
    rec('T3 降级不写shadow', !sh, 'sh='+JSON.stringify(sh));
    rec('T3 降级gate仍blocked(不假绿)', g3&&g3.ok===false&&g3.blocked===true, JSON.stringify(g3));
  }

  console.log('RESULT pass='+pass+' fail='+fail+' mode='+MODE);
  try{ws.close()}catch(e){} ch.kill('SIGTERM');
  process.exit(fail?1:0);
})().catch(e=>{console.error('FATAL',e&&e.stack||e);process.exit(2)});
