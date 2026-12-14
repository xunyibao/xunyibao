// V6 顾问端侧栏滚动修复 · 上线后线上取证（HTTP/指纹/逐字节/关键串/整页编译/CDP 真行为）
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),cp=require('child_process');
const URL='https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E';
const LOCAL='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const EXPECT='ef300526c300a88f302b260f4d264679';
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
  ok(buf.length===1532022,'线上字节 '+buf.length);

  const cnt=s=>html.split(s).length-1;
  for(const s of [
    'advSideScrollScript','advSideScrollCss','advSideScrollApply','advSideScrollApply',
    '#advHubRoot{max-height:calc(100vh - 160px)!important;overflow-y:auto!important;overscroll-behavior:contain!important}',
    'advSelfAssessScript','advBizOverviewScript','advHubRptIsoScript','advHubV2Script','advHubRoot',
    'FHES_QUANT','explainOf','CH_DEMO_GATE','顾问内部诊断'
  ]) ok(cnt(s)>=1,'关键串 '+s.slice(0,40)+'×'+cnt(s));
  ok(cnt('advSideScrollScript')===1,'V6 注入块唯一 ×1');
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

  // CDP 无头真实行为核验
  const port=9363;
  const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_v6on_'+Date.now(),'about:blank'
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
        if(typeof window.advSideScrollApply==='function')window.advSideScrollApply();return true})()`);
      await sleep(400);

      // 1. 样式注入与幂等
      const css=await ev(`(()=>{var st=document.getElementById('advSideScrollCss');var txt=st?st.textContent:'';
        var c1=document.querySelectorAll('#advSideScrollCss').length;
        window.advSideScrollApply();var c2=document.querySelectorAll('#advSideScrollCss').length;
        return {exists:!!st,c1:c1,c2:c2,
          hasMax:txt.indexOf('max-height:calc(100vh - 160px)')>=0,
          hasOv:txt.indexOf('overflow-y:auto')>=0,
          hasOs:txt.indexOf('overscroll-behavior:contain')>=0,
          fn:typeof window.advSideScrollApply}})()`);
      console.log('CSS '+JSON.stringify(css));
      ok(css.exists,'CDP 1 样式块线上已注入');
      ok(css.c1===1&&css.c2===1,'CDP 1b 幂等：重复调用不重复注入');
      ok(css.hasMax&&css.hasOv&&css.hasOs,'CDP 1c CSS 四要素齐全');
      ok(css.fn==='function','CDP 1d apply 函数就绪');

      // 2. 标题/底栏/工作台区几何（线上真实）
      const geo=await ev(`(()=>{function box(el){if(!el)return null;var cs=getComputedStyle(el);var b=el.getBoundingClientRect();return {top:Math.round(b.top),bottom:Math.round(b.bottom),clientH:el.clientHeight,scrollH:el.scrollHeight,ovY:cs.overflowY}}
        var h=document.querySelector('.side-h'),host=document.getElementById('advHubRoot'),f=document.getElementById('sideFoot');
        return {head:box(h),host:box(host),foot:box(f),vh:window.innerHeight}})()`);
      console.log('GEO '+JSON.stringify(geo));
      ok(geo.head&&geo.head.bottom<200,'CDP 2 标题栏固定在顶部');
      ok(geo.host&&geo.host.ovY==='auto','CDP 2b 工作台区 overflow-y=auto');
      ok(geo.host&&geo.host.scrollH>geo.host.clientH,'CDP 2c 工作台内容可滚动');
      ok(geo.foot&&geo.foot.top>geo.head.bottom,'CDP 2d 底栏未被裁掉');

      // 3. 滚到底第⑤卡完整可见
      const scroll=await ev(`(()=>{var host=document.getElementById('advHubRoot');host.scrollTop=host.scrollHeight;
        var cards=document.querySelectorAll('#advBizRoot .advbiz-card');var c5=cards[4];var r5=c5?c5.getBoundingClientRect():null;var vh=window.innerHeight;
        return {count:cards.length,scrollTop:host.scrollTop,c5Top:r5?Math.round(r5.top):null,c5Bottom:r5?Math.round(r5.bottom):null,
          c5Visible:r5?(r5.top>=0&&r5.bottom<=vh):false,
          headTop:Math.round(document.querySelector('.side-h').getBoundingClientRect().top),
          footBottom:Math.round(document.getElementById('sideFoot').getBoundingClientRect().bottom)}})()`);
      console.log('SCROLL '+JSON.stringify(scroll));
      ok(scroll.count===5,'CDP 3 五卡全部存在');
      ok(scroll.scrollTop>0,'CDP 3b 工作台区发生滚动');
      ok(scroll.c5Visible,'CDP 3c 滚到底第⑤卡完整可见（'+scroll.c5Top+'/'+scroll.c5Bottom+'）');
      ok(scroll.headTop===0,'CDP 3d 标题栏滚动后仍在顶部');
      ok(scroll.footBottom<=900,'CDP 3e 底栏仍在视口内');

      // 兼容：V5/V4 块在线
      const compat=await ev(`(()=>({v5:!!document.getElementById('advSelfCard'),v4:!!document.getElementById('advBizRoot'),
        quant:typeof window.FHES_QUANT,explain:typeof window.explainOf}))()`);
      console.log('COMPAT '+JSON.stringify(compat));
      ok(compat.v5&&compat.v4,'CDP 4 V4/V5 功能容器兼容仍在');
      ok(exceptions===0,'CDP 运行时异常=0（实测 '+exceptions+'）');
      console.log('CDP_RESOURCE_FAILS '+JSON.stringify(resources));
      ws.close();
    }
  }catch(e){console.log('CDP_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}}
  console.log('==== ONLINE RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
