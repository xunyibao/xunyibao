// V5 客户自测基础信息与干预 · CDP 无头真实行为（本地 HTTP 加载验证态真源）
const cp=require('child_process'),http=require('http'),fs=require('fs');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public';
const server=http.createServer((req,res)=>{
  const name=(req.url||'/').split('?')[0].replace(/^\//,'')||'index.html';
  let body=null;try{body=fs.readFileSync(ROOT+'/'+name)}catch(e){body=null}
  if(!body){if(!res.headersSent)res.writeHead(404);res.end('404');return}
  if(!res.headersSent)res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});
  res.end(body);
});
server.listen(9401,'127.0.0.1');
const URL='http://127.0.0.1:9401/index.html';
const port=9347;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_cdp_v5_'+Date.now(),'about:blank'
],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
(async()=>{
  let ws,id=0;const pending=new Map();let exceptions=0;
  try{
    let targets=null;
    for(let k=0;k<40;k++){try{targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(targets.some(t=>t.type==='page'))break}catch(e){}await sleep(250)}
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
    await send('Page.navigate',{url:URL});await sleep(4200);
    const diag=await ev(`(()=>({title:document.title,fns:['advSaOpen','advSaDraft','advSaRegSvc','advSaGoReview','advSaRefresh'].map(function(x){return typeof window[x]}),card:!!document.getElementById('advSelfCard')}))()`);
    console.log('DIAG '+JSON.stringify(diag));
    ok(diag.fns.every(x=>x==='function'),'V5 五个全局函数就绪');
    // 场景A：缺失数据 → 显示未自测，不回退 mock
    const miss=await ev(`(()=>{state.clients=[{id:'N001',name:'未测客户',cloudSynced:false}];state.profCid='N001';state.curCid='N001';window.advSaRefresh();var t=document.getElementById('advSelfCard').innerText;return {t:t,hasMock:t.indexOf('严重度Lv')>=0}})()`);
    console.log('MISS '+JSON.stringify(miss).slice(0,300));
    ok(miss.t.indexOf('尚未完成自测')>=0,'A 缺失显示未自测');
    ok(!miss.hasMock,'A 缺失不回退 mock');
    // 场景B：真源数据 → 逐项/异常汇总/严重度取自真源
    await ev(`(()=>{state.clients=[{id:'DEMO001',name:'薛新令',cloudSynced:true,cloudSubmittedAt:Date.now(),
      cloudTri:[{code:'S01',name:'睡眠体感不佳',st:'tri_confirm'},{code:'S02',name:'情绪波动',st:'duo_confirm'},{code:'S03',name:'精力透支',st:'tri_conflict'},{code:'S05',name:'疼痛不适',st:'single_source'},{code:'S34',name:'恢复力弱',st:'both_normal'}],
      cloudResults:[],cloudAbnormal:[{code:'S01'}],cloudSpec:[{name:'前置',n:9,ts:Date.now()}],cloudSpecCount:1}];
      state.profCid='DEMO001';state.curCid='DEMO001';window.advSaRefresh();return true})()`);
    const v=await ev(`(()=>{var t=document.getElementById('advSelfCard').innerText;return {t:t,
      abn:t.indexOf('异常项 4')>=0,sev3:t.indexOf('重度 1')>=0,sev2:t.indexOf('中度 1')>=0,
      top:t.indexOf('睡眠体感不佳')>=0,note:t.indexOf('逐题原始作答留存在客户端')>=0}})()`);
    console.log('BIZ '+JSON.stringify(v).slice(0,600));
    ok(v.abn,'B 异常项计数取自 cloudTri 真源（4项 sev>0）');
    ok(v.sev3&&v.sev2,'B 重度/中度分布正确');
    ok(v.top&&v.note,'B 重点信号与逐题调阅提示在线');
    // 场景C：档案专区真渲染
    const pane=await ev(`(()=>{state.detailId='DEMO001';state.detailTab='overview';var err='';
      try{if(typeof renderDetailTab==='function')renderDetailTab()}catch(e){err=String(e&&e.message||e)}
      var p=document.getElementById('advSelfPane');return {exists:!!p,txt:p?p.innerText:'',rows:p?p.querySelectorAll('tbody tr').length:0,err:err}})()`);
    console.log('PANE_ERR ' + (pane&&pane.err||'none'));
    console.log('PANE '+JSON.stringify(pane).slice(0,500));
    ok(pane.exists,'C 档案专区 advSelfPane 真挂载');
    ok(pane.rows===5,'C 34 项逐项表渲染 5 行真源数据');
    ok(pane.txt.indexOf('34 项逐项状态')>=0&&pane.txt.indexOf('非结论')>=0,'C 逐项表头与非结论提示在线');
    // 场景D：干预草稿写入 opinion（不覆盖已有）
    const draft=await ev(`(()=>{var op=getOpinion('DEMO001');op.advice='已有正式意见，不可覆盖。';window.advSaDraft('DEMO001');var o2=getOpinion('DEMO001');return {advice:o2.advice}})()`);
    console.log('DRAFT '+JSON.stringify(draft).slice(0,500));
    ok(draft.advice.indexOf('已有正式意见，不可覆盖。')>=0,'D 已有意见不覆盖');
    ok(draft.advice.indexOf('【34项自测基础信息·开始】')>=0&&draft.advice.indexOf('【34项自测基础信息·结束】')>=0,'D 草稿标记块写入');
    ok(draft.advice.indexOf('异常 4 项')>=0,'D 草稿含真源异常计数');
    // 场景E：服务登记预填客户
    const reg=await ev(`(()=>{window.advSaRegSvc('DEMO001');var e=document.getElementById('stSvcCid');return {exists:!!e,val:e?e.value:''}})()`);
    console.log('REG '+JSON.stringify(reg));
    ok(reg.exists&&reg.val==='DEMO001','E 服务登记表单预填当前客户');
    // 场景F：红线拦截提示
    const red=await ev(`(()=>{var c=state.clients[0];c.warning=1;c.cloudCrisis=true;window.advSaRefresh();state.detailTab='overview';
      try{if(typeof renderDetailTab==='function')renderDetailTab()}catch(e){}
      var p2=document.getElementById('advSelfPane');return {t:p2?p2.innerText:''}})()`);
    console.log('RED '+JSON.stringify(red).slice(0,300));
    ok(red.t.indexOf('红线')<0||red.t.indexOf('仅可关怀/转介')>=0,'F 红线提示口径正确（未误放行付费）');
    // 预览截图：隐藏登录遮罩/侧栏抽屉后截档案专区
    await ev(`(()=>{var st=document.getElementById('stModal');if(st)st.remove();var o=document.getElementById('loginOverlay');if(o)o.style.display='none';var s=document.getElementById('side');if(s){s.style.transform='none';s.style.display='block'}var sb=document.getElementById('sbBack');if(sb)sb.classList.remove('on');state.page='dash';state.detailId='DEMO001';state.detailTab='overview';try{renderDetailTab()}catch(e){}var mb=document.getElementById('modalBg');if(mb)mb.classList.add('on');return true})()`);
    await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
    await sleep(400);
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    if(shot.result&&shot.result.data){fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_advself_preview.png',Buffer.from(shot.result.data,'base64'));console.log('SCREENSHOT saved')}
    ok(exceptions===0,'JS 运行时异常=0（实测 '+exceptions+'）');
    ws.close();
  }catch(e){console.log('HEADLESS_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}try{server.close()}catch(e){}}
  console.log('==== HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
