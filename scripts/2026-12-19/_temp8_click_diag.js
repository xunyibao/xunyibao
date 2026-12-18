'use strict';
/* 8点温度「记录本轮」真鼠标坐标点击诊断（非 JS .click） */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const CLI=R+'/_publish_relay_oldcloud_export/index.html';
const ADV=R+'/_publish_relay_newcloud/public/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}if(m.method==='Runtime.exceptionThrown'){var _e=(m.params||{}).exceptionDetails||{};this.exc.push((((_e.exception||{}).description)||_e.text||'err').slice(0,160))}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}async click(sel){const box=await this.ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;var r=e.getBoundingClientRect();return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height})})()`);if(!box)return {ok:false,reason:'no element'};const b=JSON.parse(box);if(b.w<1||b.h<1)return {ok:false,reason:'zero size',box:b};for(const type of ['mousePressed','mouseReleased']){await this.cmd('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:'left',clickCount:1})}return {ok:true,box:b}}}
async function open(file,port){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'clk-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1280,900','file:///'+encodeURI(file.replace(/\\/g,'/'))],{stdio:'ignore'});
  let t=null;for(let i=0;i<100;i++){try{const j=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();t=j.find(x=>x.type==='page'&&x.url.indexOf('file:')===0);if(t)break}catch(e){}await sleep(100)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(1500);
  return{c,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}
const BTN=s=>'button';
(async()=>{
 for(const [tag,file,port,api,entryFn] of [['CLI',CLI,9371,'window.__temp8','(function(){try{ebHubOpenModal(5)}catch(e){}})()'],['ADV',ADV,9372,'window.__temp8adv','(function(){try{state.station.tab="dev";renderStation()}catch(e){}})()']]){
  console.log('\n===== '+tag+' 真鼠标点击诊断 =====');
  const {c,close}=await open(file,port);
  try{
    await c.ev(entryFn); await sleep(700);
    // 打开监测弹层
    const opened=await c.ev(`(function(){try{${api}.${tag==='CLI'?'start':'(function(){var s=document.getElementById("fhesT8AdvCid");if(!s)return;var o=s.querySelector("option[value]");if(o)s.value=o.value;${api}.start()})()'}();return true}catch(e){return e.message}})()`);
    console.log('  open=',opened);
    await sleep(600);
    // 填入 8 点值
    const filled=await c.ev(`(function(){var ins=document.querySelectorAll('input[id^="fhesT8_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.4+i*0.05);return ins.length})()`);
    console.log('  inputs filled=',filled);
    // 点击前状态
    const before=await c.ev(`(function(){var core=${api}.core;var s=${api}.sessions();return JSON.stringify({roundText:(document.body.innerText.match(/已完成\\s*(\\d+)\\s*\\/\\s*30/)||[])[1]||null,btns:[].slice.call(document.querySelectorAll('button')).filter(function(b){return b.textContent.indexOf('记录本轮')>=0}).length})})()`);
    console.log('  before=',before);
    // 真鼠标点击"记录本轮"
    const clk=await c.click(`button`); // 占位：下面用带文本的定位
    const box=await c.ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent&&x.textContent.indexOf('记录本轮')>=0})[0];if(!b)return null;var r=b.getBoundingClientRect();return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height})})()`);
    let clickResult={ok:false,reason:'no button'};
    if(box){const b=JSON.parse(box);if(b.w>0&&b.h>0){for(const type of ['mousePressed','mouseReleased'])await c.cmd('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:'left',clickCount:1});clickResult={ok:true,box:b}}}
    console.log('  click=',JSON.stringify(clickResult));
    await sleep(500);
    const after=await c.ev(`(function(){return JSON.stringify({roundText:(document.body.innerText.match(/已完成\\s*(\\d+)\\s*\\/\\s*30/)||[])[1]||null,overlayText:(document.getElementById('${tag==='CLI'?'fhesTemp8Overlay':'fhesT8AdvOverlay'}')||{}).innerText?document.getElementById('${tag==='CLI'?'fhesTemp8Overlay':'fhesT8AdvOverlay'}').innerText.slice(0,120):''})})()`);
    console.log('  after=',after);
    console.log('  JS异常数=',c.exc.length,c.exc.slice(0,2));
  }catch(e){console.log('  ERR',e.message)}finally{close()}
 }
})();
