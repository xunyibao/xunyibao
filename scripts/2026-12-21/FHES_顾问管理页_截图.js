/* 顾问管理页真实数据截图：用云端 profiles + 本地绑定统计的真实名册渲染，走 switchPage('advisors') 完整导航，整页截图 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FILE = "E:\\询祐阁文件\\中间件/FHES家庭健康赋能系统/询易宝小程序-数据包\\_publish_relay_newcloud\\public\\index.html";
const OUT = "C:\\Users\\24826\\WorkBuddy\\2026-12-05-22-34-25\\FHES_顾问管理页_名册表截图_20261221.png";
const PORT = 9379, url = "file:///" + FILE.replace(/\\/g, "/");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "advshot-"));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
  "--allow-file-access-from-files", "--window-size=1600,1200", "--hide-scrollbars", "--remote-debugging-port=" + PORT,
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
  await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url }); await sleep(3500);
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };

  // 真实名册数据（取自线上 profiles + 本地 advisor_of 统计 + 白名单）
  const roster = {
    ok: 1, source: 'profiles', degraded: false, count: 2,
    advisors: [
      { uid: '2126021601588674560', code: '212602', name: '', role: 'consultant', phone: '18875926867', boundClients: 1, whitelisted: true },
      { uid: '2126755838533046272', code: '212675', name: '', role: 'consultant', phone: '18875926867', boundClients: 2, whitelisted: true }
    ]
  };
  // 桩掉门禁与接口；姓名云端无字段→显示 —（真实表现）
  await g(`(function(){
    window.canAccess=function(){return true};
    window.consAdminApi=function(){return Promise.resolve(${JSON.stringify(roster)})};
    return 'stubbed';
  })()`);
  // 走真实导航切换，触发侧栏高亮 + 页面显示 + renderAdvisors
  await g("switchPage('advisors')"); await sleep(1200);
  // headless 无登录态，登录浮层盖住主界面；隐藏它以便截图名册表（仅视觉层，不改业务数据）
  await g("(function(){var o=document.getElementById('loginOverlay');if(o)o.style.display='none';var app=document.querySelector('.app');if(app)app.style.display='';return 'overlay hidden'})()");
  await sleep(400);

  // 诊断文本
  const diag = await g("(function(){var b=document.getElementById('page-advisors');return b?b.innerText.slice(0,700):'NO_BOX'})()");
  console.error("=== PAGE TEXT ===\n" + diag);
  const rows = await g("document.querySelectorAll('#page-advisors table.tbl tbody tr').length");
  console.error("rows=" + rows);
  const navOn = await g("(function(){var n=document.querySelector('.nav-item.on');return n?n.textContent.trim():'none'})()");
  console.error("active nav=" + navOn);

  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, fromSurface: true });
  fs.writeFileSync(OUT, Buffer.from(shot.result.data, "base64"));
  console.error("SAVED " + OUT + " bytes=" + fs.statSync(OUT).size);

  ws.close(); chrome.kill();
  setTimeout(() => process.exit(0), 300);
})().catch(e => { console.error("THROW", e); try { chrome.kill() } catch (_) {} setTimeout(() => process.exit(3), 300); });
