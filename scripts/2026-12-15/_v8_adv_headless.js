// V8 顾问端服务逻辑链 · CDP 无头真实行为（本地 HTTP 加载验证态真源）
const cp=require('child_process'),http=require('http'),fs=require('fs');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public';
const server=http.createServer((req,res)=>{
  const name=(req.url||'/').split('?')[0].replace(/^\//,'')||'index.html';
  let body=null;try{body=fs.readFileSync(ROOT+'/'+name)}catch(e){body=null}
  if(!body){if(!res.headersSent)res.writeHead(404);res.end('404');return}
  if(!res.headersSent)res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});
  res.end(body);
});
server.listen(9429,'127.0.0.1');
const URL='http://127.0.0.1:9429/index.html';
const port=9370;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_cdp_v8_'+Date.now(),'about:blank'
],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
(async()=>{
  let ws,id=0;const pending=new Map();let exceptions=0;
  try{
    let targets=null;
    for(let k=0;k<40;k++){try{targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(targets&&targets.some(t=>t.type==='page'))break}catch(e){}await sleep(250)}
    const page=targets&&targets.find(t=>t.type==='page');ok(!!page,'CDP page target');
    ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
    ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}if(o.method==='Runtime.exceptionThrown')exceptions++};
    const send=(m,p={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:p}))});
    const ev=async expression=>{
      const r=await Promise.race([send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}),sleep(9000).then(()=>({timeout:true}))]);
      if(r.timeout)throw new Error('EVAL_TIMEOUT '+expression.slice(0,80));
      if(r.result&&r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.text);
      return r.result&&r.result.result&&r.result.result.value;
    };
    await send('Runtime.enable');await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:URL});await sleep(4500);

    // 0. 全局函数与样式
    const diag=await ev(`(()=>({fns:['advChainOpen','advChainGoOpinion','advChainGoReview','advChainRegSvc','advChainRefresh','advChainApply'].map(function(x){return typeof window[x]}),
      css:!!document.getElementById('advChainCss'),wrapped:!!window.__advChainGetWrapped,map:typeof window.__advSpecAnsMap}))()`);
    console.log('DIAG '+JSON.stringify(diag));
    ok(diag.fns.every(x=>x==='function'),'1 六全局函数就绪');
    ok(diag.css,'1b 样式块注入');
    ok(diag.wrapped&&diag.map==='object','1c apiGet 包裹 + specAns 映射就绪');

    // 1. 模拟 /api/all 返回含 specAns 的提交，验证包裹缓存
    const cached=await ev(`(()=>{window.__advSpecAnsMap={};
      var db={submits:{k1:{id:'DEMO001',name:'薛新令',specAns:JSON.stringify([{sid:'H',n:2,ts:Date.now(),core:true,items:[{q:'S01',qt:'入睡困难超30分钟?',v:'经常'},{q:'S04',qt:'消化不适',v:'偶尔'}]}])}}};
      var origFetch=window.fetch;
      window.fetch=function(){return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve(db)}})};
      return apiGet('/api/all').then(function(){var a=window.__advSpecAnsMap['DEMO001']||[];window.fetch=origFetch;
        return {n:a.length,items:(a[0]&&a[0].items||[]).length,q:(a[0]&&a[0].items&&a[0].items[0]&&a[0].items[0].qt)||''}})
        .catch(function(){window.fetch=origFetch;return {n:-1}});
    })()`);
    console.log('CACHED '+JSON.stringify(cached));
    ok(cached&&cached.n===1&&cached.items===2&&cached.q.indexOf('入睡困难')>=0,'2 apiGet 包裹缓存 specAns 逐题作答');

    // 2. 缺失态：未同步作答 → ①环显示未同步、不回退 mock
    await ev(`(()=>{window.__advSpecAnsMap={};state.clients=[{id:'N001',name:'未测客户',cloudSynced:false}];state.detailId='N001';state.profCid='N001';state.curCid='N001';state.detailTab='overview';window.advChainRefresh();return true})()`);
    await sleep(300);
    const miss=await ev(`(()=>{var p=document.getElementById('advChainPane');var t=p?p.innerText:'';return {exists:!!p,t:t.slice(0,500)}})()`);
    console.log('MISS '+JSON.stringify(miss).slice(0,400));
    ok(miss.exists,'3 六环专区挂载');
    ok(miss.t.indexOf('尚未同步前置作答')>=0,'3b 缺失显示未同步');
    ok(miss.t.indexOf('不显示演示数据')>=0,'3c 不回退 mock');

    // 3. 真源：六环全部渲染、真值取自数据
    await ev(`(()=>{window.__advSpecAnsMap={};window.__advSpecAnsMap['DEMO001']=[{sid:'H',n:2,ts:Date.now(),core:true,items:[{q:'S01',qt:'入睡困难超30分钟?',v:'经常'},{q:'S04',qt:'消化不适',v:'偶尔'}]}];
      state.clients=[{id:'DEMO001',name:'薛新令',cloudSynced:true,cloudSubmittedAt:Date.now(),
        cloudTri:[{code:'S01',name:'睡眠体感不佳',st:'tri_confirm'},{code:'S17',name:'压力信号偏重',st:'duo_confirm'}],
        cloudAbnormal:[{id:'S01',name:'睡眠体感不佳',score:4}],
        cloudLiugen:{scores:{eye:6,ear:5,nose:5,tongue:6,body:4,mind:7},total:33},
        cloudTanwei:{hunpo:{taiguang:72,shuangling:65,fushi:48,queyin:80}},
        cloudResults:[],cloudSpec:[{name:'前置',n:9,ts:Date.now()}],cloudSpecCount:1}];
      state.detailId='DEMO001';state.profCid='DEMO001';state.curCid='DEMO001';state.detailTab='overview';window.advChainRefresh();return true})()`);
    await sleep(400);
    const full=await ev(`(()=>{var p=document.getElementById('advChainPane');var t=p?p.innerText:'';var rings=p?p.querySelectorAll('.ac-ring').length:0;var rows=p?p.querySelectorAll('.ac-tbl tr').length:0;
      return {rings:rings,rows:rows,hasQa:t.indexOf('入睡困难超30分钟?')>=0,hasAns:t.indexOf('经常')>=0,
        hasXYZ:t.indexOf('XYZ 核实')>=0,hasCross:(t.indexOf('肉身硬件层')>=0||t.indexOf('觉知心智中枢')>=0),
        hasRoot:t.indexOf('根因定位')>=0,hasScore:t.indexOf('打分评价')>=0,hasConc:t.indexOf('结论')>=0,hasAct:t.indexOf('改善措施')>=0,
        hasXn:t.indexOf('X 本体')>=0,hasYn:t.indexOf('Y 表层')>=0,hasZn:t.indexOf('Z 内核')>=0,
        evidence:t.indexOf('三轴证据概览')>=0,yCount:t.indexOf('6/6 根')>=0,
        xSig:t.indexOf('睡眠体感不佳:4')>=0||t.indexOf('睡眠体感不佳')>=0}})()`);
    console.log('FULL '+JSON.stringify(full));
    ok(full.rings===6,'4 六环全部渲染（'+full.rings+'）');
    ok(full.hasQa&&full.hasAns,'4b ①环客户自述题干+作答真渲染');
    ok(full.hasXYZ&&full.hasCross,'4c ②环 XYZ + 交叉主轴渲染');
    ok(full.hasXn&&full.hasYn&&full.hasZn,'4d X/Y/Z 三轴列名在');
    ok(full.hasRoot&&full.hasScore&&full.hasConc&&full.hasAct,'4e ③④⑤⑥环在');
    ok(full.evidence&&full.yCount&&full.xSig,'4f 三轴证据概览取真源（六根6/6 + 三源信号）');

    // 4. 结论读取真源
    const op=await ev(`(()=>{try{var o=getOpinion('DEMO001');o.main='测试主结论：睡眠优先';}catch(e){}window.advChainRefresh();return true})()`);
    await sleep(300);
    const conc=await ev(`(()=>{var p=document.getElementById('advChainPane');return {t:p?p.innerText:''}})()`);
    ok(conc.t.indexOf('测试主结论')>=0,'5 ⑤环读取顾问意见真源');

    // 5. 红线口径
    await ev(`(()=>{state.clients[0].warning=1;state.clients[0].cloudCrisis=true;window.advChainRefresh();return true})()`);
    await sleep(300);
    const red=await ev(`(()=>{var p=document.getElementById('advChainPane');return {t:p?p.innerText:''}})()`);
    ok(red.t.indexOf('禁止付费产品推送')>=0,'6 红线口径：禁付费推送');

    // 6. 工作台卡与直达函数
    const card=await ev(`(()=>{var c=document.getElementById('advChainCard');return {exists:!!c,t:c?c.innerText:''}})()`);
    console.log('CARD '+JSON.stringify(card).slice(0,260));
    ok(card.exists&&card.t.indexOf('服务逻辑链')>=0,'7 工作台汇总卡挂载');
    ok(card.t.indexOf('前置自述')>=0&&card.t.indexOf('XYZ 量化')>=0,'7b 卡内显示核心状态');

    // 9. 截图：打开详情弹窗，展示六环专区
    await ev(`(()=>{var lo=document.getElementById('loginOverlay');if(lo)lo.style.display='none';
      var side=document.getElementById('side');if(side){side.style.transform='none';side.classList.add('open')}
      state.clients[0].warning=0;state.clients[0].cloudCrisis=false;
      state.detailTab='overview';
      try{if(typeof openDetail==='function')openDetail('DEMO001');else if(typeof renderDetailTab==='function')renderDetailTab()}catch(e){}
      window.advChainRefresh();
      var m=document.getElementById('detailModal')||document.querySelector('.modal-bg')||document.querySelector('.modal');
      if(m){m.style.display='flex';m.classList.add('on')}
      return {modal:!!m,pane:!!document.getElementById('advChainPane')}})()`);
    await sleep(500);
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    if(shot.result&&shot.result.data){fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v8_preview.png',Buffer.from(shot.result.data,'base64'));console.log('SCREENSHOT saved')}

    ok(exceptions===0,'8 JS 运行时异常=0（实测 '+exceptions+'）');
    ws.close();
  }catch(e){console.log('HEADLESS_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}try{server.close()}catch(e){}}
  console.log('==== V8 ADV HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
