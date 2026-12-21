/* Chrome headless 真 DOM 点击链路验证（CDP，Node 22 全局 WebSocket） */
const { spawn } = require("child_process");
const os = require("os");
const path = require("path");
const fs = require("fs");

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FILE = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const PORT = 9341;
const url = "file:///" + FILE.replace(/\\/g, "/");

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fhesfix3-"));
const chrome = spawn(CHROME, [
  "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
  "--allow-file-access-from-files", "--window-size=1400,1000",
  "--remote-debugging-port=" + PORT, "--user-data-dir=" + profile, "about:blank"
], { stdio: "ignore" });

let P = 0, F = 0;
function ok(n, c) { c ? (P++, console.log("PASS", n)) : (F++, console.log("FAIL", n)); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch("http://127.0.0.1:" + PORT + "/json/list");
      const j = await r.json();
      const t = j.find(x => x.type === "page");
      if (t && t.webSocketDebuggerUrl) return t.webSocketDebuggerUrl;
    } catch (e) { /* retry */ }
    await sleep(200);
  }
  throw new Error("CDP not ready");
}

(async () => {
  const u = await wsUrl();
  const ws = new WebSocket(u);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pend = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params }));
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url });
  await sleep(4200); // 等脚本块与面板注册完成

  const expr = `(() => {
    const o = {};
    const txt = el => (el && (el.textContent || el.innerText) || '').trim();
    // 桩：不触网、不触真云
    window.qtAcctState = () => ({ uid: 'u1', boundId: '', boundCode: '' });
    window.curUser = () => ({ id: 'u1', name: '张之千' });
    let bindClicked = 0;
    window.qtAcctToggle = () => { bindClicked++; };
    o.hasPanel = typeof chPanelOpen === 'function';
    o.hasAuditRender = typeof chAuditHtml === 'function';
    o.hasHow = typeof chHowToOpen === 'function';

    // 1) 侧栏「顾问审核」真实点击
    const side = Array.from(document.querySelectorAll('#chSvTasks button, button'))
      .find(b => txt(b).indexOf('顾问审核') >= 0);
    o.sideFound = !!side;
    if (side) {
      side.click();
      const bg = document.getElementById('chPanelBg');
      o.auditPanelOpen = !!(bg && bg.classList.contains('open'));
      o.auditTitle = txt(document.getElementById('chPanelTitle'));
      o.auditBody = (document.getElementById('chPanelBody') || {}).innerHTML || '';
    }
    if (typeof chPanelClose === 'function') chPanelClose();

    // 2) 我的服务 → 绑定顾问按钮真实点击
    if (typeof chPanelOpen === 'function') chPanelOpen('services');
    const body = document.getElementById('chPanelBody');
    const bindBtn = body && Array.from(body.querySelectorAll('button'))
      .find(b => txt(b) === '绑定顾问');
    o.bindBtnFound = !!bindBtn;
    if (bindBtn) { bindBtn.click(); o.bindClicked = bindClicked; }

    // 3) 查看如何开通真实点击
    const howBtn = body && Array.from(body.querySelectorAll('button'))
      .find(b => txt(b).indexOf('查看如何开通') >= 0);
    o.howBtnFound = !!howBtn;
    if (howBtn) {
      howBtn.click();
      const m = document.getElementById('dynModal');
      o.howModal = !!m;
      o.howText = m ? (m.textContent || '') : '';
    }
    return o;
  })()`;
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true });
  if (r.result && r.result.exceptionDetails) {
    console.log("EVAL_EXCEPTION", JSON.stringify(r.result.exceptionDetails).slice(0, 900));
  }
  const o = (r.result && r.result.result && r.result.result.value) || {};
  console.log("DOM_PROBE", JSON.stringify({
    hasPanel: o.hasPanel, hasAuditRender: o.hasAuditRender, hasHow: o.hasHow,
    sideFound: o.sideFound, auditPanelOpen: o.auditPanelOpen, auditTitle: o.auditTitle,
    auditLen: (o.auditBody || '').length,
    bindBtnFound: o.bindBtnFound, bindClicked: o.bindClicked,
    howBtnFound: o.howBtnFound, howModal: o.howModal, howLen: (o.howText || '').length
  }));

  ok("面板机制在", o.hasPanel === true);
  ok("顾问审核渲染函数在", o.hasAuditRender === true);
  ok("如何开通函数在", o.hasHow === true);
  ok("侧栏顾问审核按钮存在", o.sideFound === true);
  ok("点击后审核面板打开", o.auditPanelOpen === true);
  ok("面板标题为顾问审核", o.auditTitle === "顾问审核");
  ok("审核面板含审核状态与绑定卡", /审核状态/.test(o.auditBody || "") && /绑定顾问/.test(o.auditBody || ""));
  ok("服务面板绑定按钮存在", o.bindBtnFound === true);
  ok("点绑定按钮走既有绑定弹层", o.bindClicked === 1);
  ok("查看如何开通按钮存在", o.howBtnFound === true);
  ok("点击后说明弹层出现", o.howModal === true);
  ok("说明含四步与去核销", /如何开通服务/.test(o.howText || "") && /去核销产品码/.test(o.howText || ""));

  ws.close();
  chrome.kill("SIGKILL");
  console.log("\nRESULT " + P + " PASS / " + F + " FAIL");
  process.exit(F ? 1 : 0);
})().catch(e => { console.error("DOM_TEST_ERROR", e); chrome.kill("SIGKILL"); process.exit(1); });
