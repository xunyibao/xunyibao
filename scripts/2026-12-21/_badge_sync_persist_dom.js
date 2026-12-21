/* 真 DOM：验证角标同步器超过原 9 秒停摆窗口后仍同步，且无 mutation 风暴回归 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FILE = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const PORT = 9364, url = "file:///" + FILE.replace(/\\/g, "/");
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fhesbadge-"));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
  "--allow-file-access-from-files", "--window-size=390,844", "--user-agent=" + UA,
  "--remote-debugging-port=" + PORT, "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch("http://127.0.0.1:" + PORT + "/json/list"); const j = await r.json();
      const t = j.find(x => x.type === "page"); if (t && t.webSocketDebuggerUrl) return t.webSocketDebuggerUrl;
    } catch (e) {} await sleep(200);
  }
  throw new Error("CDP not ready");
}
// Hook MutationObserver，统计角标节点写入次数
const HOOK = `(() => {const C={badge:0,mo:0};window.__M=C;
  const MO=window.MutationObserver;window.MutationObserver=class extends MO{constructor(cb){super(function(l){C.mo++;l.forEach(function(r){var id=r.target&&r.target.id||'';if(id==='chNotifyEntryBadge')C.badge++});return cb(l)})}};
  return true})()`;

(async () => {
  const ws = new WebSocket(await wsUrl()); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (m, p = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  await send("Page.navigate", { url });
  const g = async e => (await send("Runtime.evaluate", { expression: e, returnByValue: true })).result.result.value;

  // 等待 > 原停摆窗口（61×150ms≈9.15s），取 11s
  await sleep(11000);
  const domState = await g(`(function(){return JSON.stringify({
    badge:!!document.getElementById('notifBadge'),
    entry:!!document.getElementById('chNotifyEntryBadge'),
    panel:!!document.getElementById('v20PanelBadge')
  })})()`);
  console.log("DOM_STATE", domState);

  // 关键验证：停摆窗口之后改值，入口角标仍应同步
  await send("Runtime.evaluate", { expression: `(function(){var s=document.getElementById('notifBadge');if(!s)return 'NO_SRC';s.textContent='9';s.style.display='inline-block';return 'SET'})()`, returnByValue: true });
  await sleep(700);
  const func1 = await g(`(function(){var q=document.getElementById('chNotifyEntryBadge');return q?q.textContent+'/'+q.style.display:'NO_Q'})()`);
  console.log("AFTER_11S_CHANGE", func1);

  // 再等 4 秒（累计 >15s），二次改值，确认长期仍同步
  await sleep(4000);
  await send("Runtime.evaluate", { expression: `(function(){var s=document.getElementById('notifBadge');if(!s)return 'NO_SRC';s.textContent='7';s.style.display='inline-block';return 'SET'})()`, returnByValue: true });
  await sleep(700);
  const func2 = await g(`(function(){var q=document.getElementById('chNotifyEntryBadge');return q?q.textContent+'/'+q.style.display:'NO_Q'})()`);
  console.log("AFTER_15S_CHANGE", func2);

  // 值稳定后采样 5s，量化无谓 mutation（应≈0，证明持续运行无抖动回归）
  await send("Runtime.evaluate", { expression: "window.__M.badge=0;window.__M.mo=0;'RESET'", returnByValue: true });
  await sleep(5000);
  const m = JSON.parse(await g("JSON.stringify(window.__M)"));
  console.log("MUTATION_SAMPLE_5S", JSON.stringify(m));

  let P = 0, F = 0; const ok = (n, c) => { c ? (P++, console.log("PASS", n)) : (F++, console.log("FAIL", n)); };
  ok("11秒后改值仍同步(9/inline-block)", String(func1) === "9/inline-block");
  ok("15秒后二次改值仍同步(7/inline-block)", String(func2) === "7/inline-block");
  ok("值稳定后角标无谓mutation≈0(无抖动回归)", m.badge <= 3);
  console.log("RESULT " + P + " PASS / " + F + " FAIL");
  ws.close(); chrome.kill("SIGKILL"); process.exit(F ? 1 : 0);
})().catch(e => { console.error("FAIL", e); try { chrome.kill("SIGKILL"); } catch (_) {} process.exit(1); });
