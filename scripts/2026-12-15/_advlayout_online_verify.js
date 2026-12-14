// V7 顾问端侧栏字号/宽度/重排 · 上线后线上取证（HTTP/指纹/逐字节/关键串/整页编译/CDP 真行为）
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),cp=require('child_process');
const URL='https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E';
const LOCAL='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const EXPECT='49e5c7c1180abf43b470b47ad86d0b8b';
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
let P=0,F=0;
function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  const res=await fetch(URL,{redirect:'follow'});
  const buf=Buffer.from(await res.arrayBuffer());
  const html=buf.toString('utf8');
  const local=fs.readFileSync(LOCAL);
  ok(res.status===200,'HTTP 200 ('+res.status+')');
  ok(md5(buf)===EXPECT,'线上 md5='+md5(buf).slice(0,8));
  ok(buf.equals(local),'线上与本地真源逐字节全等');
  ok(buf.length===1534184,'线上字节 '+buf.length);

  const cnt=s=>html.split(s).length-1;
  for(const s of [
    'advSideLayoutScript','advSideLayoutCss','advSideLayoutApply',
    '.side{width:260px!important}','.main{margin-left:260px!important}','#advSelfCard{order:2}',
    '.side-nav .nav-item{font-size:15px!important}',
    'advSideScrollScript','advSideScrollCss','advSideScrollApply',
    'advSelfAssessScript','advBizOverviewScript','advHubRptIsoScript','advHubV2Script','advHubRoot',
    'FHES_QUANT','explainOf','CH_DEMO_GATE','顾问内部诊断'
  ]) ok(cnt(s)>=1,'关键串 '+s.slice(0,44)+'×'+cnt(s));
  ok(cnt('advSideLayoutScript')===1,'V7 注入块唯一 ×1');
  ok(cnt('advSideScrollScript')===1,'V6 注入块保留 ×1');
  ok(cnt('advSelfAssessScript')===1,'V5 注入块保留 ×1');
  ok(cnt('advBizOverviewScript')===1,'V4 注入块保留 ×1');
  ok(cnt('advHubV2Script')===1,'V2 注入块保留 ×1');
  ok(cnt('advHubRptIsoScript')===1,'V3 注入块保留 ×1');
  ok(cnt('advHubRoot')>=3,'V1 工作台块保留 ×'+cnt('advHubRoot'));
  ok((html.match(/(^|[^\r])\n/g)||[]).length===0,'CRLF 保真 loneLF=0');

  let i=0,bad=0;
  const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;
  while((m=re.exec(html))){i++;try{new vm.Script(m[1])}catch(e){bad++;console.log('BAD#'+i+':'+e.message)}}
  ok(bad===0,'整页 script 编译 '+i+'/'+i+' bad=0');

  // CDP 无头真实行为核验（线上）
  const port=9368;
  const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_v7on_'+Date.now(),'about:blank'
  ],{stdio:'ignore'});
  let ws,id=0;const pending=new Map();let exceptions=0,resources=[];
  try{
    let targets=null;
    for(let k=0;k<50;k++){try{targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(targets&&targets.some(t=>t.type==='page'))break}catch(e){}await sleep(250)}
    const page=targets&&targets.find(t=>t.type==='page');
    ok(!!page,'CDP page target 建立');
    if(page){
      ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
      ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}if(o.method==='Runtime.exceptionThrown')exceptions++;if(o.method==='Network.loadingFailed')resources.push(o.params.errorText)};
      const send=(m,p={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:p}))});
      const ev=async expression=>{
        const r=await Promise.race([send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}),sleep(9000).then(()=>({timeout:true}))]);
        if(r.timeout)throw new Error('EVAL_TIMEOUT '+expression.slice(0,90));
        if(r.result&&r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.text);
        return r.result&&r.result.result&&r.result.result.value;
      };
      await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
      await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
      await send('Page.navigate',{url:URL});await sleep(5000);

      // 注入极简数据触发工作台挂载（线上云轮询可能覆盖，注入后立即读）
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
      ok(css.exists,'CDP 1 样式块 advSideLayoutCss 线上已注入');
      ok(css.count===1&&css.countAfter===1,'CDP 1b 幂等：重复调用不重复注入');
      ok(css.applyFn==='function','CDP 1c apply 函数就绪');
      ok(css.has260&&css.hasMain&&css.hasOrder,'CDP 1d CSS 宽度/避让/order 三要素齐全');

      // 2. 字号达标
      const fontObj=await ev(`(()=>{function f(sel){var e=document.querySelector(sel);return e?parseFloat(getComputedStyle(e).fontSize):null}
        return {title:f('.side-h h1'),navitem:f('.side-nav .nav-item'),navgrp:f('.nav-grp'),foot:f('.side-f'),
          cardh:f('.advhub-h'),bizt:f('.advbiz-t'),bizline:f('.advbiz-line')}})()`);
      console.log('FONT '+JSON.stringify(fontObj));
      ok(fontObj.title===17,'CDP 2 侧栏标题 17px（实测'+fontObj.title+'）');
      ok(fontObj.navitem>=14.5&&fontObj.navitem<=15.5,'CDP 2b 导航项 ~15px（实测'+fontObj.navitem+'）');
      ok(fontObj.navgrp===13,'CDP 2c 分组 13px（实测'+fontObj.navgrp+'）');
      ok(fontObj.cardh===15,'CDP 2d 卡片标题 15px（实测'+fontObj.cardh+'）');
      ok(fontObj.bizline===13,'CDP 2e 卡片正文 13px（实测'+fontObj.bizline+'）');

      // 3. 宽度同步 + 无遮挡 + 无横向溢出 + flex + V6 滚动
      const geo=await ev(`(()=>{var side=document.getElementById('side'),main=document.querySelector('.main'),hub=document.getElementById('advHubRoot'),nav=document.getElementById('nav');
        var sr=side.getBoundingClientRect(),mr=main.getBoundingClientRect();
        return {sideW:Math.round(sr.width),mainLeft:Math.round(mr.left),sideRight:Math.round(sr.right),
          noOverlap:mr.left>=sr.right, hubOverflowX:hub.scrollWidth>hub.clientWidth+1,
          navOverflowX:nav?nav.scrollWidth>nav.clientWidth+1:false,
          hubDisplay:getComputedStyle(hub).display,hubDir:getComputedStyle(hub).flexDirection,
          hubOvY:getComputedStyle(hub).overflowY,hubCanScroll:hub.scrollHeight>hub.clientHeight,
          bodyScrollW:document.body.scrollWidth,winW:window.innerWidth}})()`);
      console.log('GEO '+JSON.stringify(geo));
      ok(geo.sideW===260,'CDP 3 侧栏宽 260px（实测'+geo.sideW+'）');
      ok(geo.mainLeft===260,'CDP 3b main 避让 260px（实测'+geo.mainLeft+'）');
      ok(geo.noOverlap,'CDP 3c 内容区未被侧栏遮挡');
      ok(!geo.hubOverflowX&&!geo.navOverflowX,'CDP 3d 无横向溢出');
      ok(geo.bodyScrollW<=geo.winW,'CDP 3e 页面无横向滚动');
      ok(geo.hubDisplay==='flex'&&geo.hubDir==='column','CDP 3f flex 列容器生效');
      ok(geo.hubOvY==='auto'&&geo.hubCanScroll,'CDP 3g V6 滚动仍可用');

      // 4. 六块 order 顺序（按 top 排序）
      const seq=await ev(`(()=>{var hub=document.getElementById('advHubRoot');
        var arr=Array.prototype.slice.call(hub.children).map(function(c){return {id:c.id||c.className,order:getComputedStyle(c).order,top:Math.round(c.getBoundingClientRect().top)}});
        arr.sort(function(a,b){return a.top-b.top});
        return arr.map(function(x){return x.id+':'+x.order})})()`);
      console.log('SEQ '+JSON.stringify(seq));
      const expect=['advHubCard:1','advSelfCard:2','advBizRoot:3','advHubCont:4','advHubWork:5','advhub-more:6'];
      ok(JSON.stringify(seq)===JSON.stringify(expect),'CDP 4 六块按服务主线顺序重排');

      // 5. 移动端抽屉宽度（临时切 viewport 到 800px）
      await send('Emulation.setDeviceMetricsOverride',{width:800,height:900,deviceScaleFactor:1,mobile:false});
      await sleep(300);
      const mob=await ev(`(()=>{var side=document.getElementById('side'),main=document.querySelector('.main');
        return {sideW:Math.round(side.getBoundingClientRect().width),mainLeft:Math.round(main.getBoundingClientRect().left)}})()`);
      console.log('MOB '+JSON.stringify(mob));
      ok(mob.sideW===290,'CDP 5 移动抽屉宽 290px（实测'+mob.sideW+'）');
      ok(mob.mainLeft===0,'CDP 5b 移动端 main 无避让（实测'+mob.mainLeft+'）');
      await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
      await sleep(300);

      // 6. 兼容：V4/V5 容器 + 量化引擎在线
      const compat=await ev(`(()=>({v5:!!document.getElementById('advSelfCard'),v4:!!document.getElementById('advBizRoot'),
        v2:!!document.getElementById('advHubCont'),quant:typeof window.FHES_QUANT,explain:typeof window.explainOf}))()`);
      console.log('COMPAT '+JSON.stringify(compat));
      ok(compat.v5&&compat.v4&&compat.v2,'CDP 6 V2/V4/V5 功能容器兼容仍在');
      ok(compat.quant==='object','CDP 6b 量化引擎 FHES_QUANT 在线（explainOf 为 IIFE 内部函数，源码关键串×5 已证）');
      ok(exceptions===0,'CDP 运行时异常=0（实测 '+exceptions+'）');
      console.log('CDP_RESOURCE_FAILS '+JSON.stringify(resources));
      ws.close();
    }
  }catch(e){console.log('CDP_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}}
  console.log('==== ONLINE RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();