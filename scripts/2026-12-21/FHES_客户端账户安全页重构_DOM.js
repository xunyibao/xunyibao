/* 真 DOM 决定性验收：CLI 账户与安全专属页 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FILE = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const PORT = 9388, url = "file:///" + FILE.replace(/\\/g, "/");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "acctsec-"));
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
  await send("Page.navigate", { url }); await sleep(4000);
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };

  let P = 0, F = 0; const ok = (c, m) => { if (c) { P++ } else { F++; console.error("FAIL:", m) } };

  try {
    // 标记与全局
    ok(await g("window.__FHES_ACCT_SEC_V1__===true") === true, "__FHES_ACCT_SEC_V1__ flag");
    ok(await g("typeof window.chAcctHtml==='function'") === true, "chAcctHtml global");
    // 悬浮按钮已移除（mount 里删掉）
    ok(await g("!document.getElementById('fhesConsentEntry')") === true, "floating entry removed");
    // 旧 tier 引导卡
    ok(await g("(function(){var e=document.getElementById('mineTierAcct');return !!e && e.textContent.indexOf('账户与安全已升级为独立页面')>=0})()") === true, "old tier guide");
    // 新页 registered
    ok(await g("typeof CH_PANEL_REG==='object' && typeof CH_PANEL_REG.acct==='object' && CH_PANEL_REG.acct.title==='账户与安全'") === true, "acct panel registered");
    // 打开新页
    await g("chPanelOpen('acct')"); await sleep(500);
    ok(await g("(function(){var b=document.getElementById('chPanelBody');return !!b && b.textContent.indexOf('数据授权管理')>=0})()") === true, "panel opened with content");
    // 4 大卡片标题
    ok(await g("(function(){var t=document.getElementById('chPanelBody').textContent;return t.indexOf('云端账户')>=0 && t.indexOf('数据授权管理')>=0 && t.indexOf('数据与备份')>=0 && t.indexOf('退出登录')>=0})()") === true, "four cards present");
    // 数据授权表单元素
    ok(await g("!!document.getElementById('fhesAcctConsentTo')") === true, "consent输入工号");
    ok(await g("document.querySelectorAll('.fhesAcctScope').length===5") === true, "consent 5 scopes");
    ok(await g("!!document.getElementById('fhesAcctConsentExplicit')") === true, "explicit checkbox");
    ok(await g("!!document.getElementById('fhesAcctGrant')&&!!document.getElementById('fhesAcctRevoke')&&!!document.getElementById('fhesAcctStatus')") === true, "consent 3 buttons");
    // scope 默认不勾选
    ok(await g("[].slice.call(document.querySelectorAll('.fhesAcctScope')).every(function(x){return !x.checked})") === true, "scopes default unchecked");
    // explicit 默认不勾选
    ok(await g("document.getElementById('fhesAcctConsentExplicit').checked===false") === true, "explicit default unchecked");
    // 按钮事件已绑定（onclick 存在）
    ok(await g("typeof document.getElementById('fhesAcctGrant').onclick==='function'") === true, "grant click bound");
    // 未登录点签署 → 提示（不会误发请求）
    await g("(function(){window.__fhesConsent.uid=function(){return ''};document.getElementById('fhesAcctConsentTo').value='212602';var c=document.querySelector('.fhesAcctScope');c.checked=true;document.getElementById('fhesAcctConsentExplicit').checked=true;document.getElementById('fhesAcctGrant').click();})()");
    await sleep(200);
    ok(await g("document.getElementById('fhesAcctConsentMsg').textContent.indexOf('请先登录')>=0") === true, "grant guard: need login");
    // 桩 uid + grant，验证显式同意守卫与成功路径
    await g(`(function(){
      window.__fhesConsent.uid=function(){return 'UMTLI6RD877J'};
      window.__fhesConsent.grant=function(o){window.__lastGrant=o;return Promise.resolve({ok:true,version:7})};
      document.getElementById('fhesAcctConsentExplicit').checked=false;
      document.getElementById('fhesAcctGrant').click();
    })()`);
    await sleep(200);
    ok(await g("document.getElementById('fhesAcctConsentMsg').textContent.indexOf('显式同意')>=0") === true, "grant guard: explicit required");
    await g("document.getElementById('fhesAcctConsentExplicit').checked=true;document.getElementById('fhesAcctGrant').click()");
    await sleep(200);
    ok(await g("window.__lastGrant && window.__lastGrant.grant_to==='212602' && window.__lastGrant.scope.length===1") === true, "grant payload correct");
    ok(await g("document.getElementById('fhesAcctConsentMsg').textContent.indexOf('签署成功')>=0") === true, "grant success msg");
    // 我的面板两处入口已改
    ok(await g("chMineHtml().indexOf(\"chPanelOpen('acct')\")>=0") === true, "mine panel entry -> acct");
    ok(await g("chMineHtml().indexOf('openHomeMine()')<0") === true, "no openHomeMine in mine panel");
    // 旧 tier 引导按钮指向新页
    ok(await g("(function(){var e=document.getElementById('mineTierAcct');return e.innerHTML.indexOf(\"chPanelOpen('acct')\")>=0})()") === true, "old tier guide -> acct");
  } catch (e) { F++; console.error("EXCEPTION:", e.message); }
  console.log(`RESULT P=${P} F=${F}`);
  ws.close(); chrome.kill("SIGKILL");
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  process.exit(F ? 1 : 0);
})().catch(e => { console.error("FATAL", e); process.exit(2); });
