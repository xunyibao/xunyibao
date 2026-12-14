// V11 顾问端②环三轴全量 · CDP 无头真实行为（8项X信号 + 10维Z，验证全量渲染并截图）
const cp=require('child_process'),http=require('http'),fs=require('fs');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public';
const server=http.createServer((req,res)=>{
  const name=(req.url||'/').split('?')[0].replace(/^\//,'')||'index.html';
  let body=null;try{body=fs.readFileSync(ROOT+'/'+name)}catch(e){body=null}
  if(!body){if(!res.headersSent)res.writeHead(404);res.end('404');return}
  if(!res.headersSent)res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});
  res.end(body);
});
server.listen(9431,'127.0.0.1');
const URL='http://127.0.0.1:9431/index.html';
const port=9372;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_cdp_v11_'+Date.now(),'about:blank'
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

    // 构造 8 项 X 三源信号 + 6 根 Y + 10 维 Z 的真源客户
    await ev(`(()=>{
      window.__advSpecAnsMap={};
      var tri=[];for(var i=1;i<=8;i++)tri.push({code:'S'+String(i).padStart(2,'0'),name:'信号'+i,st:(i%2?'tri_confirm':'duo_confirm')});
      var abn=[];for(var j=1;j<=34;j++)abn.push({id:'S'+String(j).padStart(2,'0'),name:'异常'+j,score:(j%5)+1});
      state.clients=[{id:'V11DEMO',name:'全量验证客户',cloudSynced:true,cloudSubmittedAt:Date.now(),
        cloudTri:tri,cloudAbnormal:abn,
        cloudLiugen:{scores:{eye:6,ear:5,nose:5,tongue:6,body:4,mind:7},total:33},
        cloudTanwei:{hunpo:{taiguang:72,shuangling:65,fushi:48,queyin:80}},
        cloudResults:[],cloudSpec:[{name:'前置',n:9,ts:Date.now()}],cloudSpecCount:1}];
      state.detailId='V11DEMO';state.profCid='V11DEMO';state.curCid='V11DEMO';state.detailTab='overview';
      window.__advSpecAnsMap['V11DEMO']=[{sid:'H',n:2,ts:Date.now(),core:true,items:[{q:'S01',qt:'入睡困难超30分钟?',v:'经常'}]}];
      window.advChainRefresh();return true})()`);
    await sleep(450);

    // ②环三轴表：X 全 8 项、Z 全 10 维、末项在、无截断省略号
    const ring2=await ev(`(()=>{var p=document.getElementById('advChainPane');var rings=p?p.querySelectorAll('.ac-ring'):[];
      var r2=rings[1]||null;var t=r2?r2.innerText:'';
      var cells=r2?r2.querySelectorAll('.ac-tbl td.ac-meta'):[];
      return {exists:!!r2,text:t.slice(0,1200),xCount:(t.match(/信号\\d+/g)||[]).length,zCount:(t.match(/维\\d+|维度?\\d+/g)||[]).length,
        xLast:t.indexOf('信号8')>=0,zLast:t.indexOf('维10')>=0,metaLen:cells.length?cells[0].innerText.length:0,
        fullMeta:cells.length?cells[0].innerText:'',zMeta:cells.length>2?cells[2].innerText:''}})()`);
    console.log('RING2 '+JSON.stringify(ring2));
    ok(ring2.exists,'1 ②环渲染');
    ok(ring2.xCount===8,'2 X 8 项三源信号全量（不再只4）实际='+ring2.xCount);
    const zItems=ring2.zMeta?ring2.zMeta.split(' · ').length:0;
    ok(zItems===10,'3 Z 10维全量（不再只5）实际='+zItems);
    ok(ring2.metaLen>40,'4 关键读数单元格承载加长文本（len='+ring2.metaLen+'）');
    ok(ring2.fullMeta.indexOf('信号8')>=0,'5 X 关键读数含末项信号8');
    ok(ring2.zMeta.indexOf('呼吸循环')>=0,'5b Z 关键读数含末维(呼吸循环=第10维)');

    // ③环：34 项异常全量（V10 已在，顺带回归）
    const ring3=await ev(`(()=>{var p=document.getElementById('advChainPane');var rings=p?p.querySelectorAll('.ac-ring'):[];var r3=rings[2]||null;
      var t=r3?r3.innerText:'';return {count:(t.match(/异常\\d+/g)||[]).length,last:t.indexOf('异常34')>=0}})()`);
    console.log('RING3 '+JSON.stringify(ring3));
    ok(ring3.count===34&&ring3.last,'6 ③环 34 项异常全量（V10 回归）');

    // 布局：三轴表无横向溢出、行高正常
    const layout=await ev(`(()=>{var p=document.getElementById('advChainPane');var rings=p?p.querySelectorAll('.ac-ring'):[];var r2=rings[1];
      if(!r2)return{overflow:null};var tbl=r2.querySelector('.ac-tbl');
      var pane=p.getBoundingClientRect();var tr=tbl?tbl.getBoundingClientRect():null;
      return {paneW:Math.round(pane.width),tblW:tr?Math.round(tr.width):0,rows:r2.querySelectorAll('.ac-tbl tr').length,
        scrollW:p.scrollWidth,clientW:p.clientWidth}})()`);
    console.log('LAYOUT '+JSON.stringify(layout));
    ok(layout.rows>=4,'7 三轴表行数完整（表头+3轴）');
    // 溢出检测在截图前弹窗打开、元素可见时再测（见下 layout2）

    // 截图
    await ev(`(()=>{var lo=document.getElementById('loginOverlay');if(lo)lo.style.display='none';
      var side=document.getElementById('side');if(side){side.style.transform='none';side.classList.add('open')}
      state.detailTab='overview';
      try{if(typeof openDetail==='function')openDetail('V11DEMO');else if(typeof renderDetailTab==='function')renderDetailTab()}catch(e){}
      window.advChainRefresh();
      var m=document.getElementById('detailModal')||document.querySelector('.modal-bg')||document.querySelector('.modal');
      if(m){m.style.display='flex';m.classList.add('on')}
      return {modal:!!m}})()`);
    await sleep(500);
    const layout2=await ev(`(()=>{var p=document.getElementById('advChainPane');if(!p)return{vis:false};
      var r2=p.querySelectorAll('.ac-ring')[1];var tbl=r2?r2.querySelector('.ac-tbl'):null;
      var pr=p.getBoundingClientRect(),tr=tbl?tbl.getBoundingClientRect():null;
      return {vis:pr.width>0,paneW:Math.round(pr.width),tblW:tr?Math.round(tr.width):0,
        scrollW:p.scrollWidth,clientW:p.clientWidth}})()`);
    console.log('LAYOUT2 '+JSON.stringify(layout2));
    ok(layout2.vis&&layout2.tblW<=layout2.paneW+40,'8 三轴表弹窗内未横向溢出（tbl='+layout2.tblW+' pane='+layout2.paneW+'）');
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    if(shot.result&&shot.result.data){fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v11_preview.png',Buffer.from(shot.result.data,'base64'));console.log('SCREENSHOT saved')}
    ok(exceptions===0,'9 JS 运行时异常=0（实测 '+exceptions+'）');
    ws.close();
  }catch(e){console.log('HEADLESS_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}try{server.close()}catch(e){}}
  console.log('==== V11 ADV HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
