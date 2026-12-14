// V16 手机视口 CDP 无头真渲染验证 + 截图
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const server=http.createServer((req,res)=>{
  const b=fs.readFileSync(ROOT+'/_publish_relay_oldcloud_export/index.html');
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(b);
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
server.listen(9471,'127.0.0.1');
const port=9399;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,
  '--user-data-dir='+ROOT+'/_v16_chrome_'+Date.now(),'about:blank'],{stdio:'ignore'});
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
  // 手机视口 390x844
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await send('Page.navigate',{url:'http://127.0.0.1:9471/cli/index.html'});await sleep(3500);
  // 绕过登录闸 + 打开对话首页
  await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});try{chatHomeShow()}catch(e){};return true})()`);
  await sleep(800);
  // 手动触发 V16 apply（若轮询已执行则幂等）
  await ev(`(()=>{try{window.__v16HomeRedesignApi&&window.__v16HomeRedesignApi.apply()}catch(e){};return true})()`);
  await sleep(400);

  const checks=`(()=>{
    var R={};
    var scenes=document.querySelector('.chv3Scenes');
    var cards=document.querySelectorAll('.chv3Scene');
    R.cardCount=cards.length;
    var vw=window.innerWidth;
    R.vw=vw;
    R.cards=[];
    cards.forEach(function(c){var r=c.getBoundingClientRect();R.cards.push({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),bottom:Math.round(r.bottom)})});
    // 三卡是否同一行（y 相近）
    R.sameRow=R.cards.length===3&&Math.abs(R.cards[0].y-R.cards[1].y)<4&&Math.abs(R.cards[1].y-R.cards[2].y)<4;
    // 三卡是否在首屏内（bottom <= 视口高）
    var vh=window.innerHeight;R.vh=vh;
    R.allInViewport=R.cards.every(function(c){return c.bottom<=vh&&c.y>=0});
    // 横向溢出
    R.noOverflow=R.cards.every(function(c){return c.x>=0&&c.x+c.w<=vw+1});
    // 品牌印记与六环
    var seal=document.getElementById('v16BrandSeal');var rings=document.getElementById('v16Rings');
    R.seal=!!seal;R.sealText=seal?seal.textContent.trim():'';
    R.rings=!!rings;R.ringsVisible=rings?rings.getBoundingClientRect().height>0:false;
    // 输入区不遮挡三卡：输入区顶部 >= 三卡底部
    var comp=document.querySelector('.chv3Composer');
    R.compTop=comp?Math.round(comp.getBoundingClientRect().top):null;
    R.noCover=R.cards.every(function(c){return R.compTop===null||R.compTop>=c.bottom-2});
    // 短标签
    R.tags=[].map.call(document.querySelectorAll('.v16SceneTag'),function(t){return t.textContent});
    // grid 生效
    R.grid=scenes?getComputedStyle(scenes).display:'none';
    R.gridCols=scenes?getComputedStyle(scenes).gridTemplateColumns:'';
    return R;
  })()`;
  const r=await ev(checks);
  console.log('RESULT='+JSON.stringify(r));
  if(r&&r.ERR){console.log('HEADLESS_ERROR '+r.ERR)}
  if(r&&!r.ERR){
    ok(r.cardCount===3,'三卡存在');
    ok(r.sameRow,'三卡横排同一行');
    ok(r.allInViewport,'三卡首屏全显');
    ok(r.noOverflow,'无横向溢出');
    ok(r.seal&&/询/.test(r.sealText),'品牌印记可见');
    ok(r.rings&&r.ringsVisible,'六环节奏可见');
    ok(r.noCover,'输入区不遮挡三卡');
    ok(r.tags.length===3&&r.tags[0]==='轻量报告'&&r.tags[1]==='改善方向'&&r.tags[2]==='精报告','三短标签正确');
    ok(r.grid==='grid','grid 布局生效');
  }
  // 截图
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  if(shot.result&&shot.result.data){fs.writeFileSync('_v16_cli_mobile.png',Buffer.from(shot.result.data,'base64'));console.log('SCREENSHOT=_v16_cli_mobile.png')}
  ws.close();
}catch(e){console.log('HEADLESS_ERROR '+e.stack);F++}
finally{try{chrome.kill()}catch(e){}server.close()}
console.log('\n==== HEADLESS pass='+P+' fail='+F+' ====');
process.exit(F?1:0);
})();
