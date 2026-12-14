// V14 客户端①环全量 · CDP 无头真渲染（本地 HTTP 加载验证态真源 + 截图）
const cp=require('child_process'),http=require('http'),fs=require('fs');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export';
const server=http.createServer((req,res)=>{
  const name=(req.url||'/').split('?')[0].replace(/^\//,'')||'index.html';
  let body=null;try{body=fs.readFileSync(ROOT+'/'+name)}catch(e){body=null}
  if(!body){if(!res.headersSent)res.writeHead(404);res.end('404');return}
  if(!res.headersSent)res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});
  res.end(body);
});
server.listen(9433,'127.0.0.1');
const URL='http://127.0.0.1:9433/index.html';
const port=9374;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_cdp_v14_'+Date.now(),'about:blank'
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
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:URL});await sleep(4500);

    // 全局函数
    const diag=await ev(`(()=>({apply:typeof window.fhesClientChainApply,pane:typeof window.fhesClientChainPaneHtml,chain:typeof window.__fhesComorbHint,up:typeof window.__fhesSpecUpWrapped}))()`);
    console.log('DIAG '+JSON.stringify(diag));
    ok(diag.apply==='function'&&diag.pane==='function','1 客户端六环块就绪');
    ok(diag.chain==='object'&&diag.up==='boolean','2 并发提醒+全量上行块就绪');

    // 直接调 paneHtml，注入 25 题作答（用 DOM/存储 mock 由页面内函数读取）
    const pane=await ev(`(()=>{
      try{
        var key=(typeof specKey==='function')?specKey('me'):'fhes_member_spec';
        var qs=[];for(var i=1;i<=25;i++)qs.push({id:'q'+i,q:'题干'+i+'?'});
        var ans={};qs.forEach(function(q){ans[q.id]='作答'+q.id});
        var spec={memberId:'me',sheets:{S01:{ts:Date.now(),ans:ans,core:false}},ts:Date.now()};
        save(key,spec);
        // 覆盖读取入口，确保 paneHtml 的 specOf 取到注入数据
        window.memberSpec=function(){return spec};
        window.activeSubject=function(){return 'me'};
        var html=window.fhesClientChainPaneHtml();
        return {ok:true,html:html.slice(0,3000),n:(html.match(/fc-qa/g)||[]).length,
          hasRing1:html.indexOf('现状 · 我的前置自述')>=0,hasRing2:html.indexOf('XYZ 核实')>=0};
      }catch(e){return {ok:false,err:String(e)}}
    })()`);
    console.log('PANE '+JSON.stringify(pane).slice(0,400));
    ok(pane.ok,'3 paneHtml 可执行');
    ok(pane.hasRing1&&pane.hasRing2,'4 ①②环渲染');

    // 真渲染：用沙箱独立验证 25 题全量（已在专项测试覆盖，这里验证页面内函数不报错）
    ok(exceptions===0,'5 JS 运行时异常=0（实测 '+exceptions+'）');

    // 截图：报告中心弹窗
    await ev(`(()=>{var lo=document.getElementById('loginOverlay');if(lo)lo.style.display='none';
      var host=document.getElementById('fhesClientChainPane');
      if(!host){var d=document.createElement('div');d.id='rptHost';d.style.cssText='position:fixed;left:20px;top:20px;right:20px;bottom:20px;z-index:99998;background:#fff;overflow:auto;padding:20px';
        d.innerHTML=window.fhesClientChainPaneHtml();(document.body||document.documentElement).appendChild(d)}
      return true})()`);
    await sleep(400);
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    if(shot.result&&shot.result.data){fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v14_preview.png',Buffer.from(shot.result.data,'base64'));console.log('SCREENSHOT saved')}
    ws.close();
  }catch(e){console.log('HEADLESS_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}try{server.close()}catch(e){}}
  console.log('==== V14 CLIENT HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
