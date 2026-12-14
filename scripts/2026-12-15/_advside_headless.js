// V6 侧栏滚动修复 · CDP 无头真实行为（本地 HTTP 加载验证态真源）
const cp=require('child_process'),http=require('http'),fs=require('fs');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public';
const server=http.createServer((req,res)=>{
  const name=(req.url||'/').split('?')[0].replace(/^\//,'')||'index.html';
  let body=null;try{body=fs.readFileSync(ROOT+'/'+name)}catch(e){body=null}
  if(!body){if(!res.headersSent)res.writeHead(404);res.end('404');return}
  if(!res.headersSent)res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});
  res.end(body);
});
server.listen(9421,'127.0.0.1');
const URL='http://127.0.0.1:9421/index.html';
const port=9361;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_v6_'+Date.now(),'about:blank'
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
      return true})()`);
    await sleep(500);

    // 1. 样式注入与幂等
    const css=await ev(`(()=>{var st=document.getElementById('advSideScrollCss');
      var all=document.querySelectorAll('#advSideScrollCss').length;
      var txt=st?st.textContent:'';
      window.advSideScrollApply(); // 再调一次应幂等
      var all2=document.querySelectorAll('#advSideScrollCss').length;
      return {exists:!!st,count:all,countAfter:all2,
        hasMax:txt.indexOf('max-height:calc(100vh - 160px)')>=0,
        hasOv:txt.indexOf('overflow-y:auto')>=0,
        hasOverscroll:txt.indexOf('overscroll-behavior:contain')>=0,
        applyFn:typeof window.advSideScrollApply}})()`);
    console.log('CSS '+JSON.stringify(css));
    ok(css.exists,'1 样式块 advSideScrollCss 已注入');
    ok(css.count===1,'1b 样式块唯一 ×1');
    ok(css.countAfter===1,'1c 幂等：重复调用不重复注入');
    ok(css.hasMax&&css.hasOv&&css.hasOverscroll,'1d CSS 四要素齐全');
    ok(css.applyFn==='function','1e apply 函数就绪');

    // 2. 标题/底栏/工作台区几何
    const geo=await ev(`(()=>{function box(el){if(!el)return null;var cs=getComputedStyle(el);return {top:Math.round(el.getBoundingClientRect().top),bottom:Math.round(el.getBoundingClientRect().bottom),clientH:el.clientHeight,scrollH:el.scrollHeight,ovY:cs.overflowY}}
      var h=document.querySelector('.side-h'),host=document.getElementById('advHubRoot'),f=document.getElementById('sideFoot');
      return {head:box(h),host:box(host),foot:box(f),vh:window.innerHeight}})()`);
    console.log('GEO '+JSON.stringify(geo));
    ok(geo.head.bottom<200,'2 标题栏固定在顶部（bottom<200）');
    ok(geo.host.ovY==='auto','2b 工作台区 overflow-y=auto');
    ok(geo.host.scrollH>geo.host.clientH,'2c 工作台内容超出容器（可滚动）');
    ok(geo.foot.top>geo.head.bottom,'2d 底栏在标题栏下方（未被裁掉）');

    // 3. 滚到底第⑤卡完整可见
    const scroll=await ev(`(()=>{var host=document.getElementById('advHubRoot');
      host.scrollTop=host.scrollHeight;
      var cards=document.querySelectorAll('#advBizRoot .advbiz-card');
      var c5=cards[4];var r5=c5?c5.getBoundingClientRect():null;
      var vh=window.innerHeight;
      return {count:cards.length,scrollTop:host.scrollTop,
        c5Top:r5?Math.round(r5.top):null,c5Bottom:r5?Math.round(r5.bottom):null,
        c5Visible:r5?(r5.top>=0&&r5.bottom<=vh):false,
        headTop:Math.round(document.querySelector('.side-h').getBoundingClientRect().top),
        footBottom:Math.round(document.getElementById('sideFoot').getBoundingClientRect().bottom)}})()`);
    console.log('SCROLL '+JSON.stringify(scroll));
    ok(scroll.count===5,'3 五卡全部存在于 DOM');
    ok(scroll.scrollTop>0,'3b 工作台区发生滚动');
    ok(scroll.c5Visible,'3c 滚到底第⑤卡完整可见（top'+scroll.c5Top+'/bottom'+scroll.c5Bottom+'）');
    ok(scroll.headTop===0,'3d 滚动后标题栏仍在顶部（未随滚）');
    ok(scroll.footBottom<=900,'3e 滚动后底栏仍在视口内（未随滚）');

    // 4. 截图：滚到底状态
    await ev(`(()=>{var lo=document.getElementById('loginOverlay');if(lo)lo.style.display='none';
      var side=document.getElementById('side');if(side){side.style.transform='none';side.classList.add('open')}
      var host=document.getElementById('advHubRoot');if(host)host.scrollTop=host.scrollHeight;return true})()`);
    await sleep(400);
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    if(shot.result&&shot.result.data){fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_advside_preview.png',Buffer.from(shot.result.data,'base64'));console.log('SCREENSHOT saved')}

    ok(exceptions===0,'4 JS 运行时异常=0（实测 '+exceptions+'）');
    ws.close();
  }catch(e){console.log('HEADLESS_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}try{server.close()}catch(e){}}
  console.log('==== V6 HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
