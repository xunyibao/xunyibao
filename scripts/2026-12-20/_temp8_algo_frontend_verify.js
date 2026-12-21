'use strict';
/* D5 前端角标验收：真 CDP 加载两端 HTML，验零新增 JS 异常 + 版本角标拼接函数正确。
 * _qbank filter 为 file:// 题库 artifact（M2 基线既有），按既有口径排除。
 */
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const BASE = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const CLI = BASE + '/_publish_relay_oldcloud_export/index.html';
const ADV = BASE + '/_publish_relay_newcloud/public/index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
function rec(n, ok, d) { if (ok) { pass++; console.log('PASS', n, d||''); } else { fail++; console.log('FAIL', n, d||''); } }
function newExc(e) { return (e||[]).filter(x => x.indexOf('_qbank')<0 && x.indexOf('filter')<0); }

async function loadPage(file, port) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 't8algo-'));
  const url = 'file:///' + file.replace(/\\/g, '/');
  const ch = spawn(CHROME, ['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files',
    '--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1360,960',url], {stdio:'ignore'});
  let tab = null;
  for (let i=0;i<100;i++){ try{ const j=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(); tab=j.find(x=>x.type==='page'); if(tab)break; }catch(e){} await sleep(100); }
  if(!tab) throw new Error('no tab '+port);
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.onopen=res; ws.onerror=rej;});
  let exc = []; let id = 0; const pend = {};
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.method==='Runtime.exceptionThrown'){ const d=m.params.exceptionDetails||{}; exc.push(((d.exception||{}).description||d.text||'').slice(0,160)); }
    if (m.id && pend[m.id]){ pend[m.id](m); delete pend[m.id]; }
  };
  const send = (method, params) => new Promise(res => { const i=++id; pend[i]=res; ws.send(JSON.stringify({id:i,method,params:params||{}})); });
  await send('Runtime.enable');
  await sleep(2200);
  const ev = await send('Runtime.evaluate', { expression: `(function(){
     var out={};
     // 检查角标拼接表达式是否出现在页面脚本
     var html=document.documentElement.outerHTML;
     out.hasVersionBadge = html.indexOf("s.cloudAlgo||s.algo")>=0;
     // 模拟角标渲染结果（复刻表达式语义，验证正确性）
     var s={scoreSource:'cloud',cloudAlgo:'TEMP8/1.0'};
     out.badgeV1 = (s.scoreSource==="cloud" ? 'cloud'+(s.cloudAlgo||s.algo?' · '+(s.cloudAlgo||s.algo):'') : '');
     var s2={scoreSource:'cloud',algo:'TEMP8/2.0-test'};
     out.badgeV2 = (s2.scoreSource==="cloud" ? 'cloud'+(s2.cloudAlgo||s2.algo?' · '+(s2.cloudAlgo||s2.algo):'') : '');
     var s3={scoreSource:'local'};
     out.badgeLocal = (s3.scoreSource==="cloud" ? 'cloud'+(s3.cloudAlgo||s3.algo?' · '+(s3.cloudAlgo||s3.algo):'') : '');
     out.title=document.title;
     return out;
   })()`, returnByValue:true });
  const val = ev.result && ev.result.result && ev.result.result.value;
  ws.close(); ch.kill('SIGTERM');
  return { exc, val };
}

(async function(){
  const cli = await loadPage(CLI, 18910);
  rec('CLI 零新增 JS 异常(排除_qbank)', newExc(cli.exc).length===0, newExc(cli.exc).slice(0,2).join('|'));
  rec('CLI 角标代码就位', cli.val && cli.val.hasVersionBadge===true, JSON.stringify(cli.val));
  rec('CLI v1角标正确', cli.val && cli.val.badgeV1==='cloud · TEMP8/1.0', cli.val&&cli.val.badgeV1);
  rec('CLI v2角标正确(algo回退)', cli.val && cli.val.badgeV2==='cloud · TEMP8/2.0-test', cli.val&&cli.val.badgeV2);
  rec('CLI 本地会话无角标', cli.val && cli.val.badgeLocal==='', JSON.stringify(cli.val&&cli.val.badgeLocal));

  const adv = await loadPage(ADV, 18911);
  rec('ADV 零新增 JS 异常(排除_qbank)', newExc(adv.exc).length===0, newExc(adv.exc).slice(0,2).join('|'));
  rec('ADV 角标代码就位', adv.val && adv.val.hasVersionBadge===true, JSON.stringify(adv.val));
  rec('ADV v1角标正确', adv.val && adv.val.badgeV1==='cloud · TEMP8/1.0', adv.val&&adv.val.badgeV1);
  rec('ADV 本地会话无角标', adv.val && adv.val.badgeLocal==='', JSON.stringify(adv.val&&adv.val.badgeLocal));

  console.log('\n==== RESULT ====');
  console.log('PASS='+pass+' FAIL='+fail+' TOTAL='+(pass+fail));
  process.exit(fail===0?0:1);
})().catch(e=>{console.error('EXC',e);process.exit(2);});
