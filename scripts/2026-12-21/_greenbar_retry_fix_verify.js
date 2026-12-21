'use strict';
/* 绿条重试兜底双修 本地真机验收（星衡 2026-12-21）
 * T1: 权威缓存空、SHADOW 有值 → __FHES_SCORE_GATE / 包装 diag 用 shadow 兜底（不插绿条）
 * T2: __fhesModelShadowForce 清 done 后真正重发；普通 shadow 因 done 去重不重发
 * T3: 服务端降级 → shadow 不写 → 兜底不假绿（新 mid gate 仍 blocked）
 * MODE=mutant + MUT_TARGET=fallback|force 验证断言捕获真实失败。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const CLI=process.env.FILE_OVERRIDE || 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const MODE=process.env.MODE||'verify';
const TARGET=process.env.MUT_TARGET||'';
const PORT=process.env.PORT?Number(process.env.PORT):9540;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;
function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function chk(n,cond,expectTrue,d){const ok=expectTrue?!!cond:!cond;rec(n+(expectTrue?'':'(应失败·捕获)'),ok,d)}
function serve(file){return new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(file))});s.listen(0,'127.0.0.1',()=>res(s))})}
class C{
  constructor(ws){this.ws=ws;this.n=0;this.p=new Map();
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}};}
  cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}
  async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return{__err:(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text)};return r.result&&r.result.value}
}
(async()=>{
  const s=await serve(CLI); const u='http://127.0.0.1:'+s.address().port+'/';
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'grf-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--force-device-scale-factor=1','--remote-debugging-port='+PORT,'--user-data-dir='+dir,'--window-size=1280,900',u],{stdio:'ignore'});
  let t=null;for(let i=0;i<200;i++){try{const j=await(await fetch('http://127.0.0.1:'+PORT+'/json/list')).json();t=j.find(x=>x.type==='page');if(t)break}catch(e){}await sleep(250)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');
  let ready=false;for(let i=0;i<160;i++){const x=await c.ev('(typeof window.__fhesModelShadow)+"|"+(typeof window.__FHES_SCORE_GATE)+"|"+(typeof window.__sixSysApi)');if(x&&x.indexOf('function|function|')===0){ready=true;break}await sleep(300)}
  rec('shadow+gate+sixSysApi 钩子就绪',ready);

  let r=await c.ev(`(function(){
    window.__DIAG_BY_MID={}; window.__DIAG_MODE='ok';
    try{ window.loggedIn=function(){return true}; }catch(e){}
    var of=window.fetch;
    window.fetch=function(u,i){
      var s=String(u||'');
      if(s.indexOf('/api/model/diagnose')>=0){
        var mid='';try{var b=JSON.parse((i&&i.body)||'{}');mid=b.mid||''}catch(e){}
        window.__DIAG_BY_MID[mid]=(window.__DIAG_BY_MID[mid]||0)+1;
        if(window.__DIAG_MODE==='degraded') return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:false,degraded:true,reason:'x'})}});
        return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:true,grayHit:true,data:{systems:{personal:{total:{idx:77}}},_tag:mid}})}});
      }
      if(s.indexOf('/api/model/version')>=0) return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:1,data:{svcVersion:'0.2.0'}})}});
      if(s.indexOf('/api/fhes/consent')>=0) return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({ok:1,version:1})}});
      return of.apply(window,arguments)};
    return 'ok';
  })()`);
  rec('桩 fetch 安装', r==='ok', 'r='+r);

  const fbExpect = !(MODE==='mutant'&&TARGET==='fallback');
  const foExpect = !(MODE==='mutant'&&TARGET==='force');

  // ---- T1: 权威缓存空、SHADOW 有值 → 兜底 ----
  await c.ev(`window.__FHES_MODEL_SHADOW['personal~fbTest~A']={systems:{personal:{total:{idx:77}}},_tag:'fb'}; delete window.__FHES_MODEL_AUTHORITATIVE['personal~fbTest~A']; 'ok'`);
  const g1=await c.ev(`(function(){try{var r=window.__FHES_SCORE_GATE('personal','fbTest','A');return {ok:r.ok,blocked:!!r.blocked,tag:(r.data&&r.data._tag)||null}}catch(e){return {err:String(e)}}})()`);
  chk('T1 gate 空权威缓存用shadow兜底', g1&&g1.ok===true&&g1.tag==='fb', fbExpect, JSON.stringify(g1));
  const d1=await c.ev(`(function(){try{var r=window.__sixSysApi.diag('personal','fbTest','A');return {tag:(r&&r._tag)||null}}catch(e){return {err:String(e)}}})()`);
  chk('T1 diag 空权威缓存用shadow兜底', d1&&d1.tag==='fb', fbExpect, JSON.stringify(d1));

  // ---- T2: force 清 done 真正重发 ----
  await c.ev(`window.__DIAG_BY_MID={}; window.__DIAG_MODE='ok'; 'ok'`);
  await c.ev(`window.__fhesModelShadow('personal','forceTest','A')`); await sleep(600);
  const n1=await c.ev(`window.__DIAG_BY_MID['forceTest']||0`);
  await c.ev(`window.__fhesModelShadow('personal','forceTest','A')`); await sleep(300);
  const n2=await c.ev(`window.__DIAG_BY_MID['forceTest']||0`);
  const fe=await c.ev(`typeof window.__fhesModelShadowForce`);
  if(fe==='function'){ await c.ev(`window.__fhesModelShadowForce('personal','forceTest','A')`); await sleep(600); }
  const n3=await c.ev(`window.__DIAG_BY_MID['forceTest']||0`);
  chk('T2 force清done真正重发', n1>=1&&n2===n1&&n3>n2, foExpect, `n1=${n1} n2=${n2} n3=${n3} forceType=${fe}`);

  // ---- T3: 降级不假绿 ----
  await c.ev(`window.__DIAG_MODE='degraded'; 'ok'`);
  await c.ev(`window.__fhesModelShadow('personal','degTest','A')`); await sleep(600);
  const sh=await c.ev(`window.__FHES_MODEL_SHADOW['personal~degTest~A']||null`);
  const g3=await c.ev(`(function(){try{var r=window.__FHES_SCORE_GATE('personal','degTest','A');return {ok:r.ok,blocked:!!r.blocked}}catch(e){return {err:String(e)}}})()`);
  chk('T3 降级不写shadow', !sh, true, 'sh='+JSON.stringify(sh));
  chk('T3 降级兜底不假绿', g3&&g3.ok===false&&g3.blocked===true, true, JSON.stringify(g3));

  console.log('RESULT pass='+pass+' fail='+fail+' mode='+MODE+' target='+TARGET);
  try{ws.close()}catch(e){} ch.kill('SIGTERM');
  process.exit(fail?1:0);
})().catch(e=>{console.error('FATAL',e&&e.stack||e);process.exit(2)});
