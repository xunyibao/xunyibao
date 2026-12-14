// V7 侧栏字号/宽度/重排 · CDP 无头真实行为（本地 HTTP 加载验证态真源）
const cp=require('child_process'),http=require('http'),fs=require('fs');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public';
const server=http.createServer((req,res)=>{
  const name=(req.url||'/').split('?')[0].replace(/^\//,'')||'index.html';
  let body=null;try{body=fs.readFileSync(ROOT+'/'+name)}catch(e){body=null}
  if(!body){if(!res.headersSent)res.writeHead(404);res.end('404');return}
  if(!res.headersSent)res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});
  res.end(body);
});
server.listen(9427,'127.0.0.1');
const URL='http://127.0.0.1:9427/index.html';
const port=9367;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_v7_'+Date.now(),'about:blank'
],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
(async()=>{
  let ws,id=0;const pending=new Map();let exceptions=0;
  try{
    let targets=null;
    for(let k=0;k<50;k++){try{targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(targets&&targets.some(t=>t.type==='page'))break}catch(e){}await sleep(250)}
    const page=targets&&targets.find(t=>t.type==='page');ok(!!page,'CDP page target');
    ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
    ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}if(o.method==='Runtime.exceptionThrown')exceptions++};
    const send=(m,p={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:p}))});
    const ev=async expression=>{const r=await Promise.race([send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}),sleep(9000).then(()=>({timeout:true}))]);if(r.timeout)throw new Error('EVAL_TIMEOUT '+expression.slice(0,80));if(r.result&&r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.text);return r.result&&r.result.result&&r.result.result.value};
    await send('Runtime.enable');await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:URL});await sleep(4500);

    // 注入极简数据触发工作台挂载（不依赖登录/云）
    await ev(`(()=>{var lo=document.getElementById('loginOverlay');if(lo)lo.style.display='none';
      if(typeof state==='undefined')window.state={};
      state.clients=[{id:'DEMO001',name:'薛新令',phone:'138****',score:0,cloudFamily:''}];
      state.profCid='DEMO001';state.curCid='DEMO001';state.books=[];
      if(typeof buildNav==='function')buildNav();
      if(typeof window.advSideScrollApply==='function')window.advSideScrollApply();
      if(typeof window.advSideLayoutApply==='function')window.advSideLayoutApply();
      return true})()`);
    await sleep(500);

    // 1. V7 样式注入与幂等
    const css=await ev(`(()=>{var st=document.getElementById('advSideLayoutCss');
      var all=document.querySelectorAll('#advSideLayoutCss').length;
      var txt=st?st.textContent:'';
      window.advSideLayoutApply();
      var all2=document.querySelectorAll('#advSideLayoutCss').length;
      return {exists:!!st,count:all,countAfter:all2,applyFn:typeof window.advSideLayoutApply,
        has260:txt.indexOf('.side{width:260px!important}')>=0,
        hasMain:txt.indexOf('.main{margin-left:260px!important}')>=0,
        hasOrder:txt.indexOf('#advSelfCard{order:2}')>=0}})()`);
    console.log('CSS '+JSON.stringify(css));
    ok(css.exists,'1 样式块 advSideLayoutCss 已注入');
    ok(css.count===1&&css.countAfter===1,'1b 幂等：重复调用不重复注入');
    ok(css.applyFn==='function','1c apply 函数就绪');
    ok(css.has260&&css.hasMain&&css.hasOrder,'1d CSS 宽度/避让/order 三要素齐全');

    // 2. 字号达标
    const fontObj=await ev(`(()=>{function f(sel){var e=document.querySelector(sel);return e?parseFloat(getComputedStyle(e).fontSize):null}
      return {title:f('.side-h h1'),navitem:f('.side-nav .nav-item'),navgrp:f('.nav-grp'),foot:f('.side-f'),
        cardh:f('.advhub-h'),bizt:f('.advbiz-t'),bizline:f('.advbiz-line')}})()`);
    console.log('FONT '+JSON.stringify(fontObj));
    ok(fontObj.title===17,'2 侧栏标题 17px');
    ok(fontObj.navitem>=14.5&&fontObj.navitem<=15.5,'2b 导航项 ~15px（实测'+fontObj.navitem+'）');
    ok(fontObj.navgrp===13,'2c 分组 13px');
    ok(fontObj.cardh===15,'2d 卡片标题 15px');
    ok(fontObj.bizline===13,'2e 卡片正文 13px');

    // 3. 宽度同步 + 无遮挡 + 无横向溢出
    const geo=await ev(`(()=>{var side=document.getElementById('side'),main=document.querySelector('.main'),hub=document.getElementById('advHubRoot'),nav=document.getElementById('nav');
      var sr=side.getBoundingClientRect(),mr=main.getBoundingClientRect();
      return {sideW:Math.round(sr.width),mainLeft:Math.round(mr.left),sideRight:Math.round(sr.right),
        noOverlap:mr.left>=sr.right, hubOverflowX:hub.scrollWidth>hub.clientWidth+1,
        navOverflowX:nav?nav.scrollWidth>nav.clientWidth+1:false,
        hubDisplay:getComputedStyle(hub).display,hubDir:getComputedStyle(hub).flexDirection,
        hubOvY:getComputedStyle(hub).overflowY,hubCanScroll:hub.scrollHeight>hub.clientHeight,
        bodyScrollW:document.body.scrollWidth,winW:window.innerWidth}})()`);
    console.log('GEO '+JSON.stringify(geo));
    ok(geo.sideW===260,'3 侧栏宽 260px（实测'+geo.sideW+'）');
    ok(geo.mainLeft===260,'3b main 避让 260px（实测'+geo.mainLeft+'）');
    ok(geo.noOverlap,'3c 内容区未被侧栏遮挡');
    ok(!geo.hubOverflowX&&!geo.navOverflowX,'3d 无横向溢出');
    ok(geo.bodyScrollW<=geo.winW,'3e 页面无横向滚动');
    ok(geo.hubDisplay==='flex'&&geo.hubDir==='column','3f flex 列容器生效');
    ok(geo.hubOvY==='auto'&&geo.hubCanScroll,'3g V6 滚动仍可用');

    // 4. 六块 order 顺序（按 top 排序）
    const seq=await ev(`(()=>{var hub=document.getElementById('advHubRoot');
      var arr=Array.prototype.slice.call(hub.children).map(function(c){return {id:c.id||c.className,order:getComputedStyle(c).order,top:Math.round(c.getBoundingClientRect().top)}});
      arr.sort(function(a,b){return a.top-b.top});
      return arr.map(function(x){return x.id+':'+x.order})})()`);
    console.log('SEQ '+JSON.stringify(seq));
    const expect=['advHubCard:1','advSelfCard:2','advBizRoot:3','advHubCont:4','advHubWork:5','advhub-more:6'];
    ok(JSON.stringify(seq)===JSON.stringify(expect),'4 六块按服务主线顺序重排');

    // 5. 移动端抽屉宽度（临时切 viewport 到 800px）
    await send('Emulation.setDeviceMetricsOverride',{width:800,height:900,deviceScaleFactor:1,mobile:false});
    await sleep(300);
    const mob=await ev(`(()=>{var side=document.getElementById('side'),main=document.querySelector('.main');
      return {sideW:Math.round(side.getBoundingClientRect().width),mainLeft:Math.round(main.getBoundingClientRect().left)}})()`);
    console.log('MOB '+JSON.stringify(mob));
    ok(mob.sideW===290,'5 移动抽屉宽 290px（实测'+mob.sideW+'）');
    ok(mob.mainLeft===0,'5b 移动端 main 无避让（实测'+mob.mainLeft+'）');
    await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
    await sleep(300);

    // 6. 截图：桌面工作台（滚到底 + 侧栏可见）
    await ev(`(()=>{var lo=document.getElementById('loginOverlay');if(lo)lo.style.display='none';
      var side=document.getElementById('side');if(side){side.style.transform='none';side.classList.add('open')}
      var host=document.getElementById('advHubRoot');if(host)host.scrollTop=0;return true})()`);
    await sleep(400);
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    if(shot.result&&shot.result.data){fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_advlayout_preview.png',Buffer.from(shot.result.data,'base64'));console.log('SCREENSHOT saved')}

    ok(exceptions===0,'6 JS 运行时异常=0（实测 '+exceptions+'）');
    ws.close();
  }catch(e){console.log('HEADLESS_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}try{server.close()}catch(e){}}
  console.log('==== V7 HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
