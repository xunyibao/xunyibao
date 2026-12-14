// V4 业务总览 · CDP 无头真实行为核验（本地验证态）
const cp = require('child_process'), http = require('http'), fs = require('fs');
const ROOT = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public';
const server = http.createServer((req, res) => {
  const name = (req.url || '/').split('?')[0].replace(/^\//, '') || 'index.html';
  const p = ROOT + '/' + name;
  let body = null;
  try { body = fs.readFileSync(p); } catch (e) { body = null; }
  if (!body) { if (!res.headersSent) res.writeHead(404); res.end('404'); return; }
  if (!res.headersSent) res.writeHead(200, { 'Content-Type': name.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript' });
  res.end(body);
});
server.listen(9399, '127.0.0.1');
const URL = 'http://127.0.0.1:9399/index.html';
const port = 9344;
const chrome = cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--allow-file-access-from-files', '--remote-debugging-port=' + port,
  '--user-data-dir=/tmp/fhes_cdp_v4_' + Date.now(), 'about:blank'
], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let P = 0, F = 0;
function ok(c, n) { if (c) { P++; console.log('PASS ' + n); } else { F++; console.log('FAIL ' + n); } }
(async () => {
  let ws, id = 0; const pending = new Map(); let exceptions = 0;
  try {
    let targets = null;
    for (let k = 0; k < 40; k++) {
      try { targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json(); if (targets.some(t => t.type === 'page')) break; } catch (e) {}
      await sleep(250);
    }
    const page = targets && targets.find(t => t.type === 'page');
    ok(!!page, 'CDP page target');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    ws.onmessage = ev => {
      const o = JSON.parse(ev.data);
      if (o.id && pending.has(o.id)) { pending.get(o.id)(o); pending.delete(o.id); }
      if (o.method === 'Runtime.exceptionThrown') exceptions++;
    };
    const send = (method, params = {}) => new Promise(r => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
    await send('Runtime.enable'); await send('Page.enable');
    await send('Page.navigate', { url: URL });
    await sleep(4000);
    const ev = async expression => {
      const r = await Promise.race([
        send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }),
        sleep(8000).then(() => ({ timeout: true }))
      ]);
      if (r.timeout) throw new Error('EVAL_TIMEOUT: ' + expression.slice(0, 80));
      if (r.result && r.result.exceptionDetails) { console.log('EVAL_EX ' + JSON.stringify(r.result.exceptionDetails).slice(0, 900)); throw new Error(r.result.exceptionDetails.text); }
      return r.result && r.result.result && r.result.result.value;
    };
    const diag = await ev(`(()=>({title:document.title,bodyLen:document.body?document.body.innerHTML.length:0,scripts:document.querySelectorAll('script').length,stateType:typeof state,exceptions:${exceptions},url:location.href.slice(0,120)}))()`);
    console.log('DIAG ' + JSON.stringify(diag));
    // 注入演示数据：真实走 V4 取数口径
    await ev(`(()=>{state.clients=[{id:'DEMO001',name:'薛新令',phone:'13800000001',score:78,auditStatus:'pending_review',cloudFamily:JSON.stringify({groups:[{id:'g1',group:{name:'薛家'},members:[{id:'m1',name:'甲',phone:'13900000001'},{id:'m2',name:'乙',isMinor:true}]}]}),cloudFamilyTs:Date.now()},
      {id:'DEMO002',name:'用户6841',phone:'13800000002',score:65,auditStatus:'published',cloudFamily:''}];
      state.profCid='DEMO001'; state.curCid='DEMO001';
      state.books=[{id:'bk1',status:'pending',kind:'service'},{id:'bk2',status:'confirmed',kind:'wendao_salon'},{id:'bk3',status:'pending',kind:'anomaly',aiUnsolved:true}];
      state.cqData={DEMO001:{S01:{0:'yes'},S02:{0:'na'}}};
      window.advBizRefresh(); return true})()`);
    await sleep(500);
    const v = await ev(`(()=>{var o={};var b=document.getElementById('advBizRoot');o.exists=!!b;o.txt=b?b.innerText:'';
      o.titles=['① 报告与进程','② 预约与活动','③ 码全流程','④ 审核与二次确认','⑤ 家庭索引与管理'].map(function(x){return o.txt.indexOf(x)>=0});
      o.fns=['advBizGo','advBizCode','advBizRoleHistory','advBizAudit','advBizRefresh'].map(function(x){return typeof window[x]});
      o.counts={cq:o.txt.indexOf('1 项已答')>=0,pending:o.txt.indexOf('待确认 2')>=0,salon:o.txt.indexOf('沙龙留资 1')>=0,
        audit:o.txt.indexOf('待审 1')>=0&&o.txt.indexOf('审核中 0')>=0&&o.txt.indexOf('已发布 1')>=0,
        fam:o.txt.indexOf('家庭组 1')>=0&&o.txt.indexOf('成员 2')>=0&&o.txt.indexOf('未成年 1')>=0};
      o.bar=(document.getElementById('advRptIsoBar')||{}).id||'';
      return o})()`);
    console.log('BIZ_VALUE ' + JSON.stringify(v).slice(0, 1200));
    ok(v.exists, '五卡容器 advBizRoot 真实挂载');
    ok(v.titles.every(Boolean), '五卡标题全部真实渲染');
    ok(v.fns.every(x => x === 'function'), '五个直达函数就绪');
    ok(v.counts.cq, '快测计数取自 cqData 真源');
    ok(v.counts.pending && v.counts.salon, '预约/沙龙计数取自 books 真源');
    ok(v.counts.audit, '审核计数取自 auditStatus 真源');
    ok(v.counts.fam, '家庭索引取自 cloudFamily 真源');
    await ev(`(()=>{var o=document.getElementById('loginOverlay');if(o)o.style.display='none';var s=document.getElementById('side');if(s){s.style.transform='none';s.style.display='block'}var sb=document.getElementById('sbBack');if(sb)sb.classList.remove('on');return true})()`);
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    if (shot.result && shot.result.data) {
      fs.writeFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_advbiz_preview.png', Buffer.from(shot.result.data, 'base64'));
      console.log('SCREENSHOT saved');
    }
    // 直达行为
    const nav1 = await ev(`(()=>{window.advBizGo('assess','qtest');return {page:state.page,tab:state.assessTab}})()`);
    console.log('NAV1 ' + JSON.stringify(nav1));
    ok(nav1.page === 'assess' && nav1.tab === 'qtest', '快测直达 mgGo(assess,qtest) 生效');
    const nav2 = await ev(`(()=>{window.advBizGo('workqueue','booking');return {page:state.page,tab:state.workqueueTab}})()`);
    console.log('NAV2 ' + JSON.stringify(nav2));
    ok(nav2.page === 'workqueue' && nav2.tab === 'booking', '预约中心直达 mgGo(workqueue,booking) 生效');
    const nav3 = await ev(`(()=>{window.advBizGo('clients','family');return {page:state.page,tab:state.clientsTab}})()`);
    console.log('NAV3 ' + JSON.stringify(nav3));
    ok(nav3.page === 'clients' && nav3.tab === 'family', '家庭索引直达 mgGo(clients,family) 生效');
    const repl = await ev(`(()=>{var h=document.getElementById('advBizRoot').innerHTML;window.advBizRefresh();return {same:h===document.getElementById('advBizRoot').innerHTML}})()`);
    ok(repl.same, '内容未变不重写 DOM（防重入）');
    ok(exceptions === 0, 'JS 运行时异常=0（实测 ' + exceptions + '）');
    ws.close();
  } catch (e) { console.log('HEADLESS_ERROR ' + e.stack); F++; }
  finally { try { chrome.kill(); } catch (e) {} try { server.close(); } catch (e) {} }
  console.log('==== HEADLESS RESULT: ' + P + ' PASS / ' + F + ' FAIL ====');
  process.exit(F ? 1 : 0);
})();
