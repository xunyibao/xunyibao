// V19 · CLI/ADV 真页面 CDP 无头验证 + 截图（手机视口）
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const OUT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cliServer=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(ROOT+'/_publish_relay_oldcloud_export/index.html'))});
const advServer=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(ROOT+'/_publish_relay_newcloud/public/index.html'))});

(async()=>{
cliServer.listen(9491,'127.0.0.1');advServer.listen(9492,'127.0.0.1');
const port=9423;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,
  '--user-data-dir='+ROOT+'/_v19_chrome_'+Date.now(),'about:blank'],{stdio:'ignore'});
let id=0;const pending=new Map();
try{
  let t=null;
  for(let k=0;k<40;k++){try{t=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(t&&t.some(x=>x.type==='page'))break}catch(e){}await sleep(250)}
  const p=t.find(x=>x.type==='page');const ws=new WebSocket(p.webSocketDebuggerUrl);
  await new Promise(r=>ws.onopen=r);
  ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}};
  const send=(m,pa={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:pa}))});
  const ev=async e=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true}),sleep(8000).then(()=>({timeout:true}))]);if(r.timeout)return {ERR:'timeout'};if(r.result&&r.result.exceptionDetails)return {ERR:r.result.exceptionDetails.text};return r.result&&r.result.result&&r.result.result.value};
  await send('Runtime.enable');await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  const shot=async path=>{const r=await Promise.race([send('Page.captureScreenshot',{format:'png'}),sleep(5000).then(()=>({}))]);if(r.result&&r.result.data){fs.writeFileSync(path,Buffer.from(r.result.data,'base64'));return true}return false};

  // ================= CLI =================
  console.log('\n# CLI 分层字段与判定');
  await send('Page.navigate',{url:'http://127.0.0.1:9491/index.html'});await sleep(3500);
  await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});try{window.curUser=function(){return {id:'U123',phone:'13800000000'}}}catch(e){};return true})()`);
  await sleep(500);
  // 判定函数真渲染（senior+career 核心例）
  const c1=await ev(`(()=>{try{var r=pickV19Layer({age:62,lifeStage:['career'],stillWorking:true});var r2=pickV19Layer({age:65,lifeStage:['retire']});return {r:r,r2:r2}}catch(e){return {err:String(e)}}})()`);
  console.log('   c1=',JSON.stringify(c1));
  ok(c1&&c1.r&&c1.r.model==='B','CLI 真页面 senior+career → B 破局');
  ok(c1&&c1.r2&&c1.r2.model==='C','CLI 真页面 senior+retire → C 融通');
  ok(c1&&/不按普通退休/.test(c1.r.reason),'CLI reason 明确不按普通退休');
  // 打开家庭成员表单看三控件
  const c2=await ev(`(()=>{try{if(typeof showMemberForm==='function')showMemberForm()}catch(e){return {err:String(e)}}var a=document.querySelectorAll('.mfLS').length,b=!!document.getElementById('mfStillWorking'),c=!!document.getElementById('mfFamilyPhase');return {stages:a,work:b,phase:c,overflow:document.documentElement.scrollWidth-window.innerWidth}})()`);
  console.log('   c2=',JSON.stringify(c2));
  ok(c2&&!c2.err&&c2.stages>=6,'CLI 成员表单真渲染含6个人生期复选');
  ok(c2&&c2.work&&c2.phase,'CLI 成员表单真渲染含事业状态/家庭阶段控件');
  ok(c2&&c2.overflow<=1,'CLI 成员表单无横向溢出');
  ok(c1&&c1.err===undefined,'CLI 判定函数真页面无异常');
  await shot(OUT+'/_v19_cli_form.png');

  // ================= ADV =================
  console.log('\n# ADV 分层字段与档案卡');
  await send('Page.navigate',{url:'http://127.0.0.1:9492/index.html'});await sleep(3500);
  await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});return true})()`);
  await sleep(400);
  const a1=await ev(`(()=>{var h=document.body.innerHTML;return {stages:(h.match(/class="cfLS"/g)||[]).length,work:h.indexOf('cfStillWorking')>=0,phase:h.indexOf('cfFamilyPhase')>=0,block:h.indexOf('v19LayerCardBlock')>=0}})()`);
  console.log('   a1=',JSON.stringify(a1));
  ok(a1&&a1.stages>=6,'ADV 客户表单含6个人生期复选（源码级）');
  ok(a1&&a1.work&&a1.phase,'ADV 客户表单含事业状态/家庭阶段控件');
  ok(a1&&a1.block,'ADV 分层展示块已挂载到页面');
  // 分层卡真渲染：注入客户 + 展示块 API
  const a2=await ev(`(()=>{try{var c={id:'C1',name:'测试客户',age:62,lifeStage:['career'],stillWorking:true,familyPhase:'',fidData:{}};
    window.getCid=function(){return 'C1'};window.getClient=function(){return c};
    if(typeof state==='undefined')window.state={};state.detailId='C1';state.detailTab='overview';
    var body=document.getElementById('detailBody');
    if(!body){var d=document.createElement('div');d.id='detailBody';document.body.appendChild(d);body=d}
    var snap=document.createElement('div');snap.className='card';snap.innerHTML='<div class="card-h">家庭级快照（fid 归户 · P0-01）</div>';body.appendChild(snap);
    try{window.__v19LayerApi.apply()}catch(e){return {err:String(e)}}
    var pane=document.getElementById('v19LayerPane'),t=pane?pane.textContent:'';
    var cards=body.querySelectorAll('.card');var snapIdx=-1,cardIdx=-1;
    for(var i=0;i<cards.length;i++){var hd=cards[i].querySelector('.card-h');if(hd&&hd.textContent.indexOf('家庭级快照')>=0)snapIdx=i}
    return {text:t,hasTitle:/评估分层/.test(t),hasModel:/破局期/.test(t),hasReason:/不按普通退休/.test(t),pane:!!pane,afterSnap:!!(pane&&snap&&(snap.compareDocumentPosition(pane)&4))}
  }catch(e){return {err2:String(e)}}})()`);
  console.log('   a2=',JSON.stringify(a2));
  ok(a2&&!a2.err&&!a2.err2,'ADV 分层卡真渲染无异常');
  ok(a2&&a2.hasTitle&&a2.hasModel,'ADV 分层卡显示「评估分层」与「破局期」');
  ok(a2&&a2.hasReason,'ADV 分层卡显示不按普通退休依据');
  ok(a2&&a2.afterSnap,'ADV 分层卡在家庭级快照卡之后');
  // 浮层留证（断言后）
  await ev(`(()=>{var p=document.getElementById('v19LayerPane');if(!p)return false;var ov=document.createElement('div');ov.id='v19Shot';ov.style.cssText='position:fixed;inset:8px;z-index:99999;background:#fff;overflow:auto;border:1px solid #DDD6FE;border-radius:10px;padding:8px';ov.innerHTML=p.innerHTML;document.body.appendChild(ov);return true})()`);
  await sleep(200);
  await shot(OUT+'/_v19_adv_card.png');

  console.log('\nRESULT '+P+' PASS / '+F+' FAIL');
}catch(e){console.log('HEADLESS_ERR',e.message);F++}
finally{try{ws.close()}catch(e){}chrome.kill('SIGKILL');cliServer.close();advServer.close()}
process.exit(F?1:0);
})();
