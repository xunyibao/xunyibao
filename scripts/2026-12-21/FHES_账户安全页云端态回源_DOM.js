/* 真 DOM 验收：账户与安全页云端态回源 + 关闭抽屉回首页（含变异反证） */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const BASE = "C:\\Users\\24826\\WorkBuddy\\2026-12-05-22-34-25\\.acct_state_close_baseline_20261221\\index.html";
const PORT = 9394;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "acctstate-"));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
  "--allow-file-access-from-files", "--window-size=1280,900", "--remote-debugging-port=" + PORT,
  "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch("http://127.0.0.1:" + PORT + "/json/list"); const j = await r.json();
      const t = j.find(x => x.type === "page"); if (t && t.webSocketDebuggerUrl) return t.webSocketDebuggerUrl;
    } catch (e) {} await sleep(200);
  }
  throw new Error("CDP not ready");
}
(async () => {
  const ws = new WebSocket(await wsUrl()); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (m, p = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  await send("Page.enable"); await send("Runtime.enable");
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  let P = 0, F = 0; const ok = (c, m) => { if (c) P++; else { F++; console.error("FAIL:", m) } };
  const url = f => "file:///" + f.replace(/\\/g, "/");
  const STUB = `(function(){
    window.__testAcct={uid:'U1',name:'张之千',phone:'',boundId:'',boundCode:''};
    window.qtAcctState=function(){return window.__testAcct};
    window.qtAcctBoot=function(){window.__booted=1};
    window.fhesAuth=function(){return {getSession:function(){return Promise.resolve({data:{session:{user:{id:'U1',phone:'13800000000'}}}})}}};
    window.apiGet=function(p){window.__apiPath=p;return Promise.resolve({U1:{bound_advisor_id:'212602'}})};
    window.__fhesConsent.uid=function(){return 'U1'};
    window.__fhesConsent.status=function(o){window.__statusArg=o;return Promise.resolve({ok:1,authorized:true,detail:{scope:['assess','temp8'],version:7}})};
    try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'U1',name:'张之千',phone:'13800000000'}]));
        localStorage.setItem('wb_fhes_session',JSON.stringify('U1'))}catch(e){}
  })()`;

  try {
    await send("Page.navigate", { url: url(FIXED) }); await sleep(3500);
    await g(STUB);
    await g("chatHomeShow();chPanelOpen('acct')"); await sleep(1100);

    ok(await g("window.__booted===1") === true, "qtAcctBoot invoked on open");
    ok(await g("window.__apiPath==='/api/users'") === true, "relay binding fallback queried");
    ok(await g("window.__testAcct.phone==='13800000000'") === true, "session phone filled");
    ok(await g("document.getElementById('fhesAcctCloudCard').textContent.indexOf('13800000000')>=0") === true, "phone displayed");
    ok(await g("window.__testAcct.boundId==='212602'") === true, "bound advisor from relay");
    ok(await g("document.getElementById('fhesAcctCloudCard').textContent.indexOf('顾问 212602')>=0") === true, "bound advisor displayed (no empty code)");
    ok(await g("window.__statusArg && window.__statusArg.customer_key==='U1' && window.__statusArg.grant_to==='212602'") === true, "consent status queried for bound advisor");
    ok(await g("document.getElementById('fhesAcctConsentTo').value==='212602'") === true, "advisor prefilled");
    ok(await g("document.getElementById('fhesAcctConsentMsg').textContent.indexOf('当前已授权')>=0 && document.getElementById('fhesAcctConsentMsg').textContent.indexOf('版本 7')>=0") === true, "existing grant shown");
    ok(await g("document.querySelector('.fhesAcctScope[value=assess]').checked && document.querySelector('.fhesAcctScope[value=temp8]').checked") === true, "existing scopes restored");
    ok(await g("document.getElementById('fhesAcctConsentExplicit').checked===false") === true, "explicit consent still unchecked");

    // 关闭抽屉回首页（对话首页被隐藏的场景）
    await g("chatHomeHide();chPanelOpen('acct');chPanelClose()"); await sleep(250);
    ok(await g("getComputedStyle(document.getElementById('chatHome')).display!=='none'") === true, "close acct panel returns to chat home");

    // 变异反证 1：无绑定数据时不得假报已授权
    await g("window.__testAcct.boundId='';window.__testAcct.boundCode='';window.apiGet=function(){return Promise.resolve({})};window.__statusArg=null;chPanelClose();chPanelOpen('acct')"); await sleep(1000);
    ok(await g("document.getElementById('fhesAcctConsentMsg').textContent.indexOf('当前已授权')<0") === true, "no binding => no false grant");

    // 变异反证 2：基线（未补丁）关闭后仍停在非首页
    await send("Page.navigate", { url: url(BASE) }); await sleep(3500);
    await g(STUB);
    await g("chatHomeHide();chPanelOpen('acct');chPanelClose()"); await sleep(250);
    ok(await g("getComputedStyle(document.getElementById('chatHome')).display==='none'") === true, "baseline mutation caught: close does not return home");
  } catch (e) { F++; console.error("EXCEPTION:", e.message); }
  console.log(`RESULT P=${P} F=${F}`);
  ws.close(); chrome.kill("SIGKILL");
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  process.exit(F ? 1 : 0);
})().catch(e => { console.error("FATAL", e); process.exit(2); });
