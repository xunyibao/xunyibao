'use strict';
/* H-码发码入口停用 · 前端真机验收（CDP）：加载注入后 ADV，桩 apiGet，
 * 真调用 renderRoleCodes()，验收发码入口不渲染、停发提示在、存量管理保留、零新增异常。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const ADV=process.env.ADV_SRC||(ROOT+'/.hcode_work/index.html');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function serve(file){return new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(file))});s.listen(0,'127.0.0.1',()=>res(s))})}
class C{
  constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}
      if(m.method==='Runtime.exceptionThrown'){const d=(m.params||{}).exceptionDetails||{};this.exc.push((((d.exception||{}).description)||d.text||'err').slice(0,200))}}}
  cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}
  async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}
}
async function openPage(url,portTag){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hcode-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--force-device-scale-factor=1','--remote-debugging-port='+portTag,'--user-data-dir='+dir,'--window-size=1360,960',url],{stdio:'ignore'});
  let t=null;for(let i=0;i<200;i++){try{const j=await(await fetch('http://127.0.0.1:'+portTag+'/json/list')).json();t=j.find(x=>x.type==='page');if(t)break}catch(e){}await sleep(250)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET '+portTag)}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(1000);
  return {c,ws,ch};
}
(async()=>{
  const s=await serve(ADV),port=s.address().port;
  const {c,ws,ch}=await openPage('http://127.0.0.1:'+port+'/',9475);
  const base=c.exc.length;
  // 桩 apiGet：云端返回一张历史 H- 码 + 一条使用记录
  await c.ev(`(function(){
    window.CONS_ACCT={uid:'2126755838533046272',code:'212675'};
    apiGet=function(p){
      if(p.indexOf('/api/all')>=0) return Promise.resolve({
        submits:{'fhes_role_codes':{ver:3,map:{'H-FAM-01':{code:'H-FAM-01',role:'family',status:'active',boundPhone:'13800000000',issuedAt:Date.now(),ver:1}}}},
        events:[]
      });
      return Promise.resolve(null);
    };
    var host=document.createElement('div');host.id='rcHost';document.body.appendChild(host);
    return 1;
  })()`);
  // 真调用渲染
  await c.ev(`renderRoleCodes(document.getElementById('rcHost')); 'called'`);
  await sleep(700);
  const html=await c.ev(`document.getElementById('rcHost').innerHTML||''`);
  const info=await c.ev(`(function(){
    var h=document.getElementById('rcHost').innerHTML;
    return {
      len:h.length,
      hasStopHint:(h.indexOf('旧 H- 格式角色授权码已全面停用')>=0||h.indexOf('旧 H- 码发码入口已停用')>=0),
      hasNewGuide:h.indexOf('发码中心 → 角色权益')>=0,
      hasIssueForm:!!document.querySelector('#rcHost #rc-role')||h.indexOf('rc-role')>=0,
      hasSeedBtn:h.indexOf('一键导入示例码')>=0,
      hasDisabledCard:h.indexOf('停用 / 收回')>=0,
      hasUsageCard:h.indexOf('使用记录')>=0,
      hasTierCard:h.indexOf('码值 → 客户端档位对照')>=0,
      legacyCodeShown:h.indexOf('H-FAM-01')>=0
    };
  })()`);
  rec('停发提示在', info.hasStopHint);
  rec('新码指引在', info.hasNewGuide);
  rec('发码表单未渲染', !info.hasIssueForm, 'rc-role present='+info.hasIssueForm);
  rec('示例码按钮未渲染', !info.hasSeedBtn);
  rec('存量码列表仍在', info.legacyCodeShown);
  rec('存量停用/收回区仍在', info.hasDisabledCard);
  rec('存量使用记录仍在', info.hasUsageCard);
  rec('存量档位对照仍在', info.hasTierCard);
  const newExc=c.exc.slice(base);
  rec('零新增JS异常', newExc.length===0, newExc.join(' | ').slice(0,200));
  console.log('RESULT '+pass+'/'+(pass+fail));
  try{require('fs').writeFileSync(ROOT+'/.hcode_live_shot.png',Buffer.alloc(0))}catch(e){}
  ws.close();ch.kill('SIGTERM');s.close();
  process.exit(fail?1:0);
})().catch(e=>{console.error('ERR',e.message);process.exit(2)});
