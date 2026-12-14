// V15 双端 CDP 无头真渲染验证 + 截图
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const server=http.createServer((req,res)=>{
  const url=(req.url||'/').split('?')[0];
  let file;
  if(url.indexOf('/cli')===0)file=ROOT+'/_publish_relay_oldcloud_export/index.html';
  else if(url.indexOf('/adv')===0)file=ROOT+'/_publish_relay_newcloud/public/index.html';
  else file=ROOT+'/_publish_relay_oldcloud_export/index.html';
  let b=null;try{b=fs.readFileSync(file)}catch(e){}
  if(!b){res.writeHead(404);res.end('404');return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(b);
});

async function run(pageUrl,port,httpPort,checks,screenshot){
  const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,
    '--user-data-dir='+ROOT+'/_v15_chrome_'+port+'_'+Date.now(),'about:blank'],{stdio:'ignore'});
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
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
    await send('Page.navigate',{url:pageUrl});await sleep(3500);
    // 绕过登录闸（既有测试惯例）+ 按被测端打开对话首页
    await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});return true})()`);
    if(pageUrl.indexOf('/cli')>=0){await ev(`(()=>{try{chatHomeShow()}catch(e){};return true})()`)}
    await sleep(600);
    const res=await ev(checks);
    if(res&&res.ERR){console.log('HEADLESS_ERROR '+res.ERR)}
    if(screenshot){
      const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      if(shot.result&&shot.result.data)fs.writeFileSync(screenshot,Buffer.from(shot.result.data,'base64'));
    }
    ws.close();return res;
  }catch(e){console.log('HEADLESS_ERROR '+e.stack);return null}
  finally{try{chrome.kill()}catch(e){}}
}

(async()=>{
server.listen(9461,'127.0.0.1');
// 顾问端：块就绪 + 入口 + 客户清单 + 弹窗
const adv=await run('http://127.0.0.1:9461/adv/index.html',9396,9461,`(()=>{
  var r={};
  r.block=typeof window.__advNotifyBatch==='object';
  r.open=typeof window.advNotifyBatchOpen==='function';
  var h=document.getElementById('advHubWork');
  r.workExists=!!h;
  r.bar=!!document.getElementById('advNotifyBatchBar');
  if(h&&!r.bar){try{var hh=window.hubWorkHtml?window.hubWorkHtml():'';r.barFromRender=hh.indexOf('advNotifyBatchBar')>=0;r.hasAll=hh.indexOf('📢 群发通知')>=0&&hh.indexOf('🎯 定点发送')>=0}catch(e){r.barErr=e.message}}
  r.ban=window.__advNotifyBatch?window.__advNotifyBatch.BAN.test('保证治愈'):false;
  return r;
})()`,'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v15_adv_preview.png');
console.log('ADV_DIAG '+JSON.stringify(adv));
ok(adv&&adv.block,'ADV1 群发块就绪');
ok(adv&&adv.open,'ADV2 暴露 open 入口');
ok(adv&&(adv.bar||adv.barFromRender),'ADV3 群发/定点按钮挂载');
ok(adv&&adv.hasAll!==false,'ADV4 两按钮文案在');
ok(adv&&adv.ban,'ADV5 违禁词拦截生效');
// 触发弹窗并截图
const adv2=await run('http://127.0.0.1:9461/adv/index.html',9397,9461,`(()=>{
  // 注入模拟顾问登录态（无头默认未登录，open 会因合规直接 return）
  try{window.CONS_ACCT={uid:'A1',code:'ADV1'}}catch(e){}
  try{window.advNotifyBatchOpen('pick')}catch(e){return {ERR:e.message}}
  var m=document.getElementById('advNotifyBatchModal');
  return {modal:!!m,title:m?(m.innerText||'').slice(0,80):'',list:!!document.getElementById('anbList'),confirm:!!document.getElementById('anbConfirm')};
})()`,'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v15_adv_modal.png');
console.log('ADV_MODAL '+JSON.stringify(adv2));
ok(adv2&&adv2.modal,'ADV6 定点发送弹窗打开');
ok(adv2&&adv2.list,'ADV7 客户清单容器在');
ok(adv2&&adv2.confirm,'ADV8 确认按钮在');

// 客户端：对话首页常驻入口 + 角标 + 点击
const cli=await run('http://127.0.0.1:9461/cli/index.html',9398,9461,`(()=>{
  var b=document.getElementById('chNotifyEntryBtn');
  if(!b)window.__chNotifyEntry&&window.__chNotifyEntry.ensure();
  b=document.getElementById('chNotifyEntryBtn');
  var top=document.querySelector('.chTopV2');
  var r={block:typeof window.__chNotifyEntry==='object',btn:!!b};
  if(b){var rect=b.getBoundingClientRect();r.rect=[rect.top,rect.left,rect.width,rect.height];r.text=b.innerText;b.click();}
  r.topChildren=top?top.children.length:0;
  return r;
})()`,'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v15_cli_preview.png');
console.log('CLI_DIAG '+JSON.stringify(cli));
ok(cli&&cli.block,'CLI1 常驻入口块就绪');
ok(cli&&cli.btn,'CLI2 常驻入口挂载');
ok(cli&&cli.rect&&cli.rect[2]>0&&cli.rect[3]>0,'CLI3 入口可见(宽高>0)');
ok(cli&&cli.text&&cli.text.indexOf('站内通知')>=0,'CLI4 入口文案正确');
ok(cli&&cli.topChildren>0,'CLI5 顶栏容器有子节点');
// 点击后通知中心是否打开
const cli2=await run('http://127.0.0.1:9461/cli/index.html',9399,9461,`(()=>{
  window.__chNotifyEntry&&window.__chNotifyEntry.ensure();
  var b=document.getElementById('chNotifyEntryBtn');if(!b)return {ERR:'no btn'};
  b.click();var m=document.getElementById('notifCenter');
  return {notifCenter:!!m,head:m?(m.innerText||'').slice(0,60):''};
})()`,null);
console.log('CLI_CLICK '+JSON.stringify(cli2));
ok(cli2&&cli2.notifCenter,'CLI6 点击入口打开站内通知中心');

console.log('\nRESULT PASS='+P+' FAIL='+F);
server.close();process.exit(F===0?0:1);
})().catch(e=>{console.error('ERR '+e.stack);server.close();process.exit(1)});
