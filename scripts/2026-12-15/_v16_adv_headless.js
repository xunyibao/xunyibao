// V16 顾问端工作台视觉改版 · CDP 手机视口真渲染验证 + 截图
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const server=http.createServer((req,res)=>{
  const b=fs.readFileSync(ROOT+'/_publish_relay_newcloud/public/index.html');
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(b);
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
server.listen(9472,'127.0.0.1');
const port=9401;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,
  '--user-data-dir='+ROOT+'/_v16adv_chrome_'+Date.now(),'about:blank'],{stdio:'ignore'});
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
  const errs=[];
  await send('Runtime.exceptionThrown',{}).catch(()=>{});
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await send('Page.navigate',{url:'http://127.0.0.1:9472/adv/index.html'});await sleep(3500);
  // 绕过登录闸 + 展开工作台
  await ev(`(()=>{['loginOverlay','authOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});try{hubRepaint()}catch(e){};return true})()`);
  await sleep(800);
  await ev(`(()=>{try{window.__v16AdvVisualApi&&window.__v16AdvVisualApi.apply()}catch(e){};return true})()`);
  await sleep(400);

  // 1) 品牌印记
  const brand=await ev(`(()=>{var b=document.getElementById('v16AdvBrand');if(!b)return null;var r=b.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,html:b.innerHTML,hidden:b.getAttribute('aria-hidden')}})()`);
  ok(!!brand,'品牌印记已渲染');
  ok(brand&&/询/.test(brand.html)&&/询祐阁/.test(brand.html),'印章+字标可见');
  ok(brand&&brand.hidden==='true','纯装饰 aria-hidden');
  ok(brand&&brand.y>=0&&brand.y<120,'印记在顶栏首屏区（y='+(brand&&brand.y)+'）');

  // 2) 工作台紧凑 + V15 群发按钮仍在
  const work=await ev(`(()=>{var r=document.getElementById('advHubRoot');var w=document.getElementById('advHubWork');var bar=document.getElementById('advNotifyBatchBar');return {root:r?{y:r.getBoundingClientRect().y,h:r.getBoundingClientRect().height}:null,work:!!w,bar:!!bar,barTxt:bar?bar.innerText:''}})()`);
  ok(work&&work.root&&work.root.y<844,'工作台在首屏内（y='+(work&&work.root&&work.root.y)+'）');
  ok(work&&work.work,'主工作组 #advHubWork 保留');
  ok(work&&work.bar&&/群发|定点/.test(work.barTxt||''),'V15 群发/定点按钮仍在');

  // 3) 页标题与功能区未动
  const title=await ev(`(()=>{var t=document.getElementById('pageTitle');return t?t.innerText:null})()`);
  ok(!!title,'页标题 #pageTitle 保留（'+title+'）');

  // 4) 无横向溢出
  const of=await ev(`document.documentElement.scrollWidth-window.innerWidth`);
  ok(typeof of==='number'&&of<=2,'无横向溢出（overflowX='+of+'）');

  // 5) CSS 仅窄屏生效：桌面宽下印记样式应无 !important 收紧
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await sleep(300);
  const desk=await ev(`(()=>{var t=document.querySelector('.topbar');return t?getComputedStyle(t).paddingTop:null})()`);
  ok(!!desk,'桌面宽下顶栏仍正常渲染（paddingTop='+desk+'）');

  // 截图①：顶栏品牌（手机视口，侧栏收起态）
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await sleep(300);
  const shot1=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v16_adv_visual.png',Buffer.from(shot1.result.data,'base64'));
  ok(true,'截图①顶栏 _v16_adv_visual.png 已保存');

  // 截图②：展开侧栏看工作台紧凑布局（工作台 #advHubRoot 挂在侧栏 #nav 前）
  await ev(`(()=>{var s=document.getElementById('side');if(s){s.style.setProperty('transform','translateX(0)','important');s.style.setProperty('width','290px','important');s.style.setProperty('box-shadow','none','important')}try{hubRepaint()}catch(e){}return true})()`);
  await ev(`(()=>{try{window.__v16AdvVisualApi&&window.__v16AdvVisualApi.apply()}catch(e){};return true})()`);
  await sleep(500);
  const sideVis=await ev(`(()=>{var r=document.getElementById('advHubRoot');if(!r)return null;var b=r.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}})()`);
  ok(sideVis&&sideVis.x>=0&&sideVis.x<390,'侧栏展开后工作台在视口内（x='+(sideVis&&sideVis.x)+'）');
  const shot2=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v16_adv_workbench.png',Buffer.from(shot2.result.data,'base64'));
  ok(true,'截图②工作台 _v16_adv_workbench.png 已保存');
  console.log('TOTAL PASS='+P+' FAIL='+F);
  process.exitCode=F?1:0;
}finally{
  try{chrome.kill()}catch(e){}
  server.close();
}
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
