// V3 顾问端报告查询客户隔离 · 上线后线上取证（HTTP/指纹/逐字节/关键串/整页编译/CDP 真行为）
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), cp = require('child_process');
const URL = 'https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E';
const LOCAL = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const EXPECT = 'ca7c0fd1f7ec8fbd15e418266972408a';
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
let P = 0, F = 0;
function ok(c, n) { if (c) { P++; console.log('PASS ' + n); } else { F++; console.log('FAIL ' + n); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const res = await fetch(URL, { redirect: 'follow' });
  const buf = Buffer.from(await res.arrayBuffer());
  const html = buf.toString('utf8');
  const local = fs.readFileSync(LOCAL);
  ok(res.status === 200, 'HTTP 200 (' + res.status + ')');
  ok(md5(buf) === EXPECT, '线上 md5=' + md5(buf).slice(0, 8));
  ok(buf.equals(local), '线上与本地真源逐字节全等');
  ok(buf.length === 1507591, '线上字节 ' + buf.length);

  const cnt = s => html.split(s).length - 1;
  for (const [s, n] of [
    ['advHubRptIsoScript', 1], ['advRptIsoBar', 1], ['navRptAll', 1],
    ['advRptIsoSet', 1], ['advRptIsoAll', 1], ['全员报告查询', 1],
    ['advHubV2Script', 1], ['v2PaintCont', 1], ['advHubRoot', 1],
    ['FHES_QUANT', 1], ['explainOf', 1], ['CH_DEMO_GATE', 1], ['顾问内部诊断', 1]
  ]) ok(cnt(s) >= 1, '关键串 ' + s + '×' + cnt(s) + '（期望≥' + n + '）');
  ok(cnt('advHubV2Script') === 1, 'V2 注入块保留 ×1');
  ok(cnt('advHubRoot') === 3, 'V1 工作台块保留 ×3');
  ok((html.match(/(^|[^\r])\n/g) || []).length === 0, 'CRLF 保真 loneLF=0');

  let i = 0, bad = 0;
  const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) { i++; try { new vm.Script(m[1]); } catch (e) { bad++; console.log('BAD#' + i + ':' + e.message); } }
  ok(bad === 0, '整页 script 编译 ' + i + '/' + i + ' bad=0');

  // CDP 无头真实行为核验
  const port = 9333;
  const chrome = cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + port, '--user-data-dir=/tmp/fhes_cdp_v3_' + Date.now(), 'about:blank'
  ], { stdio: 'ignore' });
  let ws, id = 0;
  const pending = new Map();
  let exceptions = 0, resources = [];
  try {
    let targets = null;
    for (let k = 0; k < 40; k++) {
      try { targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json(); if (targets.some(t => t.type === 'page')) break; } catch (e) {}
      await sleep(250);
    }
    const page = targets && targets.find(t => t.type === 'page');
    ok(!!page, 'CDP page target 建立');
    if (page) {
      ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
      ws.onmessage = ev => {
        const o = JSON.parse(ev.data);
        if (o.id && pending.has(o.id)) { pending.get(o.id)(o); pending.delete(o.id); }
        if (o.method === 'Runtime.exceptionThrown') exceptions++;
        if (o.method === 'Network.loadingFailed') resources.push(o.params.errorText);
      };
      const send = (method, params = {}) => new Promise(r => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
      await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
      await send('Page.navigate', { url: URL });
      await sleep(4500);
      const expr = `(()=>{const o={};o.navRptAll=!!document.getElementById('navRptAll');o.navText=(document.getElementById('navRptAll')||{}).textContent||'';o.navHtml=(document.getElementById('navRptAll')||{}).innerHTML||'';o.fns=[typeof window.advHubGoReports,typeof window.advRptIsoSet,typeof window.advRptIsoAll];try{window.advHubGoReports('DEMO001')}catch(e){o.e1=String(e)}o.afterGo=state&&state.rpt?{onlyCur:state.rpt.onlyCur,cid:state.rpt.cid,q:state.rpt.q}:null;o.bar=!!document.getElementById('advRptIsoBar');try{window.advRptIsoSet(false)}catch(e){o.e2=String(e)}o.afterAll=state&&state.rpt?{onlyCur:state.rpt.onlyCur,cid:state.rpt.cid,q:state.rpt.q}:null;try{window.advRptIsoSet(true)}catch(e){o.e3=String(e)}o.afterCur=state&&state.rpt?{onlyCur:state.rpt.onlyCur,cid:state.rpt.cid,q:state.rpt.q}:null;return o})()`;
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      const v = r.result && r.result.result && r.result.result.value;
      console.log('CDP_VALUE ' + JSON.stringify(v));
      ok(!!v && v.navRptAll === true, 'CDP 侧栏「全员报告查询」存在');
      ok(!!v && (String(v.navText).indexOf('全员报告查询') >= 0 || String(v.navHtml).indexOf('全员报告查询') >= 0), 'CDP 全员入口文案正确(textContent/HTML)');
      ok(!!v && v.fns && v.fns.every(x => x === 'function'), 'CDP V3 三个全局函数就绪');
      ok(!!v && v.afterGo && v.afterGo.onlyCur === true && v.afterGo.cid === 'DEMO001' && v.afterGo.q === 'DEMO001', 'CDP 工作台进入锁定当前客户');
      ok(!!v && v.bar === true, 'CDP 页内隔离切换条已挂载');
      ok(!!v && v.afterAll && v.afterAll.onlyCur === false && v.afterAll.cid === '', 'CDP 切「查看全部」恢复全员');
      ok(!!v && v.afterCur && v.afterCur.onlyCur === true && v.afterCur.cid === 'DEMO001', 'CDP 切回「仅当前客户」再隔离');
      ok(!v || (!v.e1 && !v.e2 && !v.e3), 'CDP 调用无 JS 异常');
      ok(exceptions === 0, 'CDP 页面运行时异常=0（实测 ' + exceptions + '）');
      console.log('CDP_RESOURCE_FAILS ' + JSON.stringify(resources));
      ws.close();
    }
  } catch (e) { console.log('CDP_ERROR ' + e.stack); F++; }
  finally { try { chrome.kill(); } catch (e) {} }
  console.log('==== ONLINE RESULT: ' + P + ' PASS / ' + F + ' FAIL ====');
  process.exit(F ? 1 : 0);
})();
