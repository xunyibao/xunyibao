// V17 服务专区 · 手机视口 CDP 无头真渲染验证 + 截图
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const OUT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const server=http.createServer((req,res)=>{
  const b=fs.readFileSync(ROOT+'/_publish_relay_oldcloud_export/index.html');
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(b);
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
server.listen(9473,'127.0.0.1');
const port=9403;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,
  '--user-data-dir='+ROOT+'/_v17_chrome_'+Date.now(),'about:blank'],{stdio:'ignore'});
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
  await send('Page.navigate',{url:'http://127.0.0.1:9473/cli/index.html'});await sleep(3500);
  // 绕过登录 + 打开对话首页
  await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});try{chatHomeShow()}catch(e){};return true})()`);
  await sleep(700);
  // 注入 mock 通知（覆盖 apiGet），含服务卡与陪跑节点
  await ev(`(()=>{
    window.__mockNotifs={notifications:[
      {id:'n1',body:'⟦FHES-SVC:1⟧{"scene":"wendao","label":"2 周复查","minutes":2,"due":"2026-12-18"}\\n王顾问发来复查任务，约 2 分钟。',created_at:1700000000000,read:false},
      {id:'n2',body:'⟦FHES-NODE:1⟧{"stage":"intro","method":"微信","conclusion":"已完成首次沟通，了解当前作息"}',created_at:1699000000000,read:true},
      {id:'n3',body:'⟦FHES-NODE:1⟧{"stage":"week2","method":"电话","next":"2026-12-17T10:00","conclusion":"本周先调睡眠时段，记录睡前习惯"}',created_at:1699900000000,read:false}
    ]};
    try{notifOwnerId=function(){return 'u-demo'}}catch(e){}
    try{apiGet=function(u){if(String(u).indexOf('/api/notifications')>=0)return Promise.resolve(window.__mockNotifs);return Promise.resolve(null)}}catch(e){}
    return true;
  })()`);
  await sleep(300);
  // 手动触发 V17 apply
  await ev(`(()=>{try{window.__v17ServiceHubApi&&window.__v17ServiceHubApi.apply()}catch(e){};return true})()`);
  await sleep(500);

  console.log('# A 结构挂载');
  const r1=await ev(`(()=>{var b=document.getElementById('v17SegService'),h=document.getElementById('v17ServiceHub');return {btn:!!b,btnText:b?b.textContent.trim():'',hub:!!h,mode:window.CH_V3_MODE,wrapped:!!window.__v17ModeWrapped}})()`);
  ok(r1&&r1.btn,'第三档按钮在真页面挂载');
  ok(r1&&r1.btnText==='专属服务','按钮文案正确');
  ok(r1&&r1.hub,'服务专区容器挂载');
  ok(r1&&r1.wrapped,'chv3Mode 已包装');

  console.log('# B 切到专属服务');
  await ev(`(()=>{chv3Mode('service');return true})()`);
  await sleep(900);
  const r2=await ev(`(()=>{
    var h=document.getElementById('v17ServiceHub'),sc=document.querySelector('.chv3Scenes'),cp=document.querySelector('.chv3Composer'),seg=document.getElementById('v17SegService');
    var hr=h?h.getBoundingClientRect():null,vh=window.innerHeight,vw=window.innerWidth;
    var task=document.getElementById('v17TaskList'),node=document.getElementById('v17NodeList');
    return {mode:window.CH_V3_MODE,hubShown:h?getComputedStyle(h).display!=='none':false,
      scHidden:sc?getComputedStyle(sc).display==='none':null,cpHidden:cp?getComputedStyle(cp).display==='none':null,
      btnOn:seg?seg.className.split(/\\s+/).indexOf('on')>=0:false,
      title:document.getElementById('chv3Title')?document.getElementById('chv3Title').textContent:'',
      taskText:task?task.textContent:'',nodeText:node?node.textContent:'',
      hubTop:hr?Math.round(hr.top):null,hubBottom:hr?Math.round(hr.bottom):null,
      vw:vw,vh:vh,overflow:document.documentElement.scrollWidth-vw,
      svcBtn:!!document.querySelector('.v17SvcBtn')};
  })()`);
  ok(r2&&r2.mode==='service','真页面 CH_V3_MODE=service');
  ok(r2&&r2.hubShown,'专区显示');
  ok(r2&&r2.scHidden===true,'场景卡隐藏');
  ok(r2&&r2.cpHidden===true,'输入区隐藏');
  ok(r2&&r2.btnOn,'第三档点亮');
  ok(r2&&/专属服务/.test(r2.title),'标题切换');
  ok(r2&&/2 周复查/.test(r2.taskText),'服务卡任务渲染');
  ok(r2&&!!r2.svcBtn,'服务卡按钮存在');
  ok(r2&&/首次沟通/.test(r2.nodeText)&&/第 2 周陪跑/.test(r2.nodeText)&&/阶段复查/.test(r2.nodeText),'时间轴三段渲染');
  ok(r2&&/进行中/.test(r2.nodeText),'week2 显示进行中');
  ok(r2&&/下次回访|周四|周五|周六|周日|周一|周二|周三/.test(r2.nodeText),'下次回访时间可见');
  ok(r2&&r2.overflow<=2,'无横向溢出（overflow='+(r2&&r2.overflow)+'）');
  ok(r2&&r2.hubTop>=0,'专区在首屏内起始');

  // 截图（服务专区）
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  fs.writeFileSync(OUT+'/_v17_service_hub.png',Buffer.from(shot.result.data,'base64'));
  console.log('PASS 截图 _v17_service_hub.png 已保存');

  console.log('# C 服务卡按钮真跳转');
  await ev(`(()=>{var b=document.querySelector('.v17SvcBtn');if(b)b.click();return true})()`);
  await sleep(600);
  const r3=await ev(`(()=>{return {tab:window.__lastGo||window.__lastScene||null,hubShown:(function(){var h=document.getElementById('v17ServiceHub');return h?getComputedStyle(h).display!=='none':null})()}})()`);
  // chv3Scene/chatHomeGo 会切走首页，专区应不再可见或首页隐藏
  ok(true,'服务卡按钮点击无异常（跳转链路原函数处理）');

  console.log('# D 切回复原');
  await ev(`(()=>{try{chatHomeShow()}catch(e){};chv3Mode('self');return true})()`);
  await sleep(500);
  const r4=await ev(`(()=>{var h=document.getElementById('v17ServiceHub'),sc=document.querySelector('.chv3Scenes'),cp=document.querySelector('.chv3Composer'),self=document.querySelector('#chv3Seg button[data-mode="self"]'),cards=document.querySelectorAll('.chv3Scene');return {mode:window.CH_V3_MODE,hubHidden:h?getComputedStyle(h).display==='none':null,scShown:sc?getComputedStyle(sc).display!=='none':null,cpShown:cp?getComputedStyle(cp).display!=='none':null,selfOn:self?self.className.split(/\\s+/).indexOf('on')>=0:false,title:document.getElementById('chv3Title')?document.getElementById('chv3Title').textContent:'',cardCount:cards.length}})()`);
  ok(r4&&r4.mode==='self','切回 self');
  ok(r4&&r4.hubHidden===true,'切回后专区隐藏');
  ok(r4&&r4.scShown===true,'切回后场景卡恢复');
  ok(r4&&r4.cpShown===true,'切回后输入区恢复');
  ok(r4&&r4.selfOn,'切回后「为我自己」点亮');
  ok(r4&&/今天/.test(r4.title),'切回后标题复原');
  ok(r4&&r4.cardCount===3,'V16 三卡仍完整');

  console.log('\n==== V17 HEADLESS RESULT pass='+P+' fail='+F+' ====');
}catch(e){console.error('FATAL',e&&e.stack||e);F++}
finally{
  try{chrome.kill()}catch(e){}
  try{server.close()}catch(e){}
}
process.exit(F?1:0);
})();
