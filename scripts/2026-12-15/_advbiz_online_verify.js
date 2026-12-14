// V4 顾问端业务总览 · 上线后线上取证（HTTP/指纹/逐字节/关键串/整页编译/CDP 真行为）
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), cp = require('child_process');
const URL = 'https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E';
const LOCAL = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const EXPECT = '648cfb2db28638880736e437b26ed099';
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
  ok(buf.length === 1518687, '线上字节 ' + buf.length);

  const cnt = s => html.split(s).length - 1;
  for (const s of [
    'advBizOverviewScript', 'advBizRoot', 'advBizCss', 'advBizGo', 'advBizCode',
    'advBizRoleHistory', 'advBizAudit', 'advBizRefresh',
    '① 报告与进程', '② 预约与活动', '③ 码全流程', '④ 审核与二次确认', '⑤ 家庭索引与管理',
    'advHubRptIsoScript', 'navRptAll', 'advHubV2Script', 'v2PaintCont', 'advHubRoot',
    'FHES_QUANT', 'explainOf', 'CH_DEMO_GATE', '顾问内部诊断'
  ]) ok(cnt(s) >= 1, '关键串 ' + s + '×' + cnt(s));
  ok(cnt('advBizOverviewScript') === 1, 'V4 注入块唯一 ×1');
  ok(cnt('advHubV2Script') === 1, 'V2 注入块保留 ×1');
  ok(cnt('advHubRptIsoScript') === 1, 'V3 注入块保留 ×1');
  ok(cnt('advHubRoot') >= 3, 'V1 工作台块保留 ×' + cnt('advHubRoot'));
  ok((html.match(/(^|[^\r])\n/g) || []).length === 0, 'CRLF 保真 loneLF=0');

  let i = 0, bad = 0;
  const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) { i++; try { new vm.Script(m[1]); } catch (e) { bad++; console.log('BAD#' + i + ':' + e.message); } }
  ok(bad === 0, '整页 script 编译 ' + i + '/' + i + ' bad=0');

  // CDP 无头真实行为核验
  const port = 9345;
  const chrome = cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + port, '--user-data-dir=/tmp/fhes_cdp_v4on_' + Date.now(), 'about:blank'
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
      const ev = async expression => {
        const r = await Promise.race([
          send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }),
          sleep(9000).then(() => ({ timeout: true }))
        ]);
        if (r.timeout) throw new Error('EVAL_TIMEOUT: ' + expression.slice(0, 90));
        if (r.result && r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
        return r.result && r.result.result && r.result.result.value;
      };
      await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
      await send('Page.navigate', { url: URL });
      await sleep(5000);
      const diag = await ev(`(()=>({title:document.title,scripts:document.querySelectorAll('script').length,stateType:typeof state,bizRoot:!!document.getElementById('advBizRoot')}))()`);
      console.log('DIAG ' + JSON.stringify(diag));
      ok(diag && diag.bizRoot === true, 'CDP 线上五卡容器已挂载');

      // 注入演示真源数据，走 V4 真实取数口径（线上云轮询可能覆盖，注入后立即读）
      await ev(`(()=>{if(typeof state==='undefined')window.state={};
        state.clients=[{id:'DEMO001',name:'薛新令',phone:'13800000001',score:78,auditStatus:'pending_review',cloudFamily:JSON.stringify({groups:[{id:'g1',group:{name:'薛家'},members:[{id:'m1',name:'甲',phone:'13900000001'},{id:'m2',name:'乙',isMinor:true}]}]}),cloudFamilyTs:Date.now()},
          {id:'DEMO002',name:'用户6841',phone:'13800000002',score:65,auditStatus:'published',cloudFamily:''}];
        state.profCid='DEMO001'; state.curCid='DEMO001';
        state.books=[{id:'bk1',status:'pending',kind:'service'},{id:'bk2',status:'confirmed',kind:'wendao_salon'},{id:'bk3',status:'pending',kind:'anomaly',aiUnsolved:true}];
        state.cqData={DEMO001:{S01:{0:'yes'},S02:{0:'na'}}};
        window.advBizRefresh(); return true})()`);
      const v = await ev(`(()=>{var b=document.getElementById('advBizRoot'),t=b?b.innerText:'';
        return {exists:!!b,txtlen:t.length,
          titles:['① 报告与进程','② 预约与活动','③ 码全流程','④ 审核与二次确认','⑤ 家庭索引与管理'].map(function(x){return t.indexOf(x)>=0}),
          fns:['advBizGo','advBizCode','advBizRoleHistory','advBizAudit','advBizRefresh'].map(function(x){return typeof window[x]}),
          cq:t.indexOf('1 项已答')>=0,pend:t.indexOf('待确认 2')>=0,salon:t.indexOf('沙龙留资 1')>=0,
          audit:t.indexOf('待审 1')>=0&&t.indexOf('已发布 1')>=0,
          fam:t.indexOf('家庭组 1')>=0&&t.indexOf('成员 2')>=0&&t.indexOf('未成年 1')>=0,
          bar:!!document.getElementById('advRptIsoBar')}})()`);
      console.log('CDP_VALUE ' + JSON.stringify(v).slice(0, 1200));
      ok(!!v && v.exists, 'CDP 五卡容器真实挂载');
      ok(!!v && v.titles.every(Boolean), 'CDP 五卡标题全部渲染');
      ok(!!v && v.fns.every(x => x === 'function'), 'CDP 五个直达函数就绪');
      ok(!!v && v.cq, 'CDP 快测计数取自 cqData 真源');
      ok(!!v && v.pend && v.salon, 'CDP 预约/沙龙计数取自 books 真源');
      ok(!!v && v.audit, 'CDP 审核计数取自 auditStatus 真源');
      ok(!!v && v.fam, 'CDP 家庭索引取自 cloudFamily 真源');
      // V3 隔离条只在进入报告页时挂载，先复现该前提再核验兼容
      const iso = await ev(`(()=>{try{if(typeof window.advHubGoReports==='function')window.advHubGoReports('DEMO001')}catch(e){}return {bar:!!document.getElementById('advRptIsoBar'),onlyCur:state&&state.rpt?state.rpt.onlyCur:null}})()`);
      console.log('ISO ' + JSON.stringify(iso));
      ok(!!iso && iso.bar === true, 'CDP V3 隔离切换条仍在（兼容）');
      const nav1 = await ev(`(()=>{window.advBizGo('assess','qtest');return {page:state.page,tab:state.assessTab}})()`);
      console.log('NAV1 ' + JSON.stringify(nav1));
      ok(nav1 && nav1.page === 'assess' && nav1.tab === 'qtest', 'CDP 快测直达生效');
      const nav2 = await ev(`(()=>{window.advBizGo('workqueue','booking');return {page:state.page,tab:state.workqueueTab}})()`);
      console.log('NAV2 ' + JSON.stringify(nav2));
      ok(nav2 && nav2.page === 'workqueue' && nav2.tab === 'booking', 'CDP 预约中心直达生效');
      const nav3 = await ev(`(()=>{window.advBizGo('clients','family');return {page:state.page,tab:state.clientsTab}})()`);
      console.log('NAV3 ' + JSON.stringify(nav3));
      ok(nav3 && nav3.page === 'clients' && nav3.tab === 'family', 'CDP 家庭索引直达生效');
      const repl = await ev(`(()=>{var h=document.getElementById('advBizRoot').innerHTML;window.advBizRefresh();return {same:h===document.getElementById('advBizRoot').innerHTML}})()`);
      ok(!!repl && repl.same, 'CDP 内容未变不重写 DOM（防重入）');
      ok(exceptions === 0, 'CDP 运行时异常=0（实测 ' + exceptions + '）');
      console.log('CDP_RESOURCE_FAILS ' + JSON.stringify(resources));
      ws.close();
    }
  } catch (e) { console.log('CDP_ERROR ' + e.stack); F++; }
  finally { try { chrome.kill(); } catch (e) {} }
  console.log('==== ONLINE RESULT: ' + P + ' PASS / ' + F + ' FAIL ====');
  process.exit(F ? 1 : 0);
})();
