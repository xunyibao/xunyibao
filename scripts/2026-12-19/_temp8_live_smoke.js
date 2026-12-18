'use strict';
/* 8 点温度基线监测 · 线上真机烟测（部署后）
 * 云端页面轮询等待注入块执行，验证 __temp8 API/算法真值/UI入口/包装/无JS异常
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const TARGETS=[
  {tag:'CLI',url:'https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY',mark:'__FHES_TEMP8_CLI_V1__',api:'__temp8',port:9361},
  {tag:'ADV',url:'https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E',mark:'__FHES_TEMP8_ADV_V1__',api:'__temp8adv',port:9362}
];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}if(m.method==='Runtime.exceptionThrown'){var _e=(m.params||{}).exceptionDetails||{};this.exc.push((((_e.exception||{}).description)||_e.text||'err').slice(0,140))}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}}

const ALGO=`(function(){
  var C=window.__FHES_TEMP8_CORE__;if(!C)return {err:'NO_CORE'};
  function mk(base,grad,lr,dur){var r={};C.POS.forEach(function(p){var v=base+grad[p.order]+(p.side==='R'?(lr&&lr[p.group]||0):0);v=Math.round(v*100)/100;var a=[];for(var i=0;i<30;i++)a.push(v);r[p.key]=a});return {readings:r,durationSec:dur}}
  return {weights:C.W.A+'/'+C.W.G+'/'+C.W.T,perfect:C.score(mk(36.45,[0,0.2,0.4,0.6],{},1800)).baseline8,asym:C.score(mk(36.45,[0,0.2,0.4,0.6],{knee:2.1},1800)).A,revG:C.score(mk(36.75,[0,-0.3,-0.6,-0.9],{},1800)).G,ref:C.score(mk(36.45,[0,0.2,0.4,0.6],{},1600)).isReferenceOnly};
})()`;

(async()=>{
 let pass=0,total=0;const fail=[];
 for(const t of TARGETS){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t8live-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--ignore-certificate-errors','--remote-debugging-port='+t.port,'--user-data-dir='+dir,t.url],{stdio:'ignore'});
  let target=null;for(let i=0;i<120;i++){try{const j=await (await fetch('http://127.0.0.1:'+t.port+'/json/list')).json();target=j.find(x=>x.type==='page'&&x.url.indexOf('xunyibao')>=0);if(target)break}catch(e){}await sleep(120)}
  if(!target){console.log(t.tag,'NO_TARGET');ch.kill('SIGTERM');continue}
  const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');
  let ready=false;
  for(let i=0;i<60;i++){try{const v=await c.ev('!!(window.__FHES_TEMP8_CORE__ && window.'+t.api+')');if(v){ready=true;break}}catch(e){}await sleep(1000)}
  function rec(n,ok){total++;if(ok)pass++;else fail.push(t.tag+' '+n)}
  if(!ready){console.log(t.tag,'INJECT_NOT_READY after 60s','JS异常=',c.exc.length);rec('注入块就绪',false);ws.close();ch.kill('SIGTERM');continue}
  const r=await c.ev(`(function(){
    var h=document.documentElement.outerHTML;var C=window.__FHES_TEMP8_CORE__;
    return JSON.stringify({mark:h.indexOf('${t.mark}')>=0,api:!!window.${t.api},core:!!C,weights:C.W.A+'/'+C.W.G+'/'+C.W.T,
      entryCLI:!!document.getElementById('fhesT8Entry'),entryADV:!!document.getElementById('fhesT8AdvEntry'),readMode:h.indexOf('fhes_model_read_mode')>=0});
  })()`);
  let o={};try{o=JSON.parse(r)}catch(e){}
  rec('注入标记',o.mark===true);rec('temp8 API',o.api===true);rec('算法核心',o.core===true);rec('权重=0.4/0.3/0.3',o.weights==='0.4/0.3/0.3');rec('回退开关=0',o.readMode===false);
  let al=await c.ev(ALGO);if(!al||typeof al!=='object')al={};
  rec('完美baseline8=100',al.perfect===100);rec('温差2.1 A=80',al.asym===80);rec('梯度逆转 G=48',al.revG===48);rec('1600s参考值',al.ref===true);
  // UI 入口：按端切到目标视图后等待挂载
  if(t.tag==='CLI'){await c.ev('(function(){try{if(typeof ebHubOpenModal==="function")ebHubOpenModal(5)}catch(e){}})()')}
  else{await c.ev('(function(){try{state.station.tab="dev";if(typeof renderStation==="function")renderStation()}catch(e){}})()')}
  await sleep(1200);
  const entry=await c.ev('!!document.getElementById("'+(t.tag==='CLI'?'fhesT8Entry':'fhesT8AdvEntry')+'")');rec('UI入口挂载',entry===true);
  rec('无JS异常',c.exc.length===0);
  console.log(t.tag,JSON.stringify(o),'算法=',JSON.stringify(al),'JS异常数=',c.exc.length);
  ws.close();ch.kill('SIGTERM');
 }
 console.log('\nTEMP8 LIVE pass='+pass+'/'+total+(pass===total?' 全绿':' FAIL:'+fail.join(' | ')));
 process.exit(pass===total?0:1);
})();
