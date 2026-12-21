/* 五层 / 六维两份独立报告 + 三档门槛 + 家道六维移位：真 DOM 决定性验收 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ROOT = "C:/Users/24826/WorkBuddy/2026-12-05-22-34-25";
const SRC = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const BASE = ROOT + "/.five_six_radar_baseline_20261221/index.html";
const PORT = 9399;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fsreport-"));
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
  const load = async f => { await send("Page.navigate", { url: "file:///" + f.replace(/\\/g, "/") }); await sleep(3500); };
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  const panel = async (name) => { await g(`chPanelOpen('${name}')`); await sleep(350); return String(await g("document.getElementById('chPanelBody').textContent") || ""); };
  let P = 0, F = 0; const ok = (c, m) => { if (c) P++; else { F++; console.error("FAIL:", m); } };
  try {
    await load(SRC);
    // 基础：两份报告已注册、服务专区两行各自指向对应报告
    ok(await g("typeof window.chFiveReportHtml==='function' && typeof window.chSixReportHtml==='function'") === true, "two report renderers exposed");
    ok(await g("CH_PANEL_REG.fiveLayer && CH_PANEL_REG.sixRoot && CH_PANEL_REG.fiveLayer.title==='五层能量场报告' && CH_PANEL_REG.sixRoot.title==='六维本源报告'") === true, "two panels registered");
    const source = fs.readFileSync(SRC, "utf8");
    ok(source.includes("chPanelOpen(\\'fiveLayer\\')") && source.includes("查看五层报告"), "service row 1 -> five report");
    ok(source.includes("chPanelOpen(\\'sixRoot\\')") && source.includes("查看六维报告"), "service row 2 -> six report");
    ok(!source.includes('onclick="chatHomeBrief()">如何获得'), "old how-to link removed");
    // 无数据档：门槛 + 链接 + 无图
    await g("window.memberAssessment=function(){return null};window.layerScore=function(){return null};window.memberTanwei=function(){return null};window.gateHistory=function(){return []};window.famData=function(){return{id:'F'}}");
    let t = await panel("fiveLayer");
    ok(t.includes("出图条件") && t.includes("当前未读到可出图的真实数据"), "no-data gate copy");
    ok(t.includes("去做 34 项") && t.includes("查看完整报告"), "no-data action links");
    ok(await g("document.querySelectorAll('#chPanelBody svg').length") === 0, "no fabricated radar when no data");
    // 34 项部分档：≥3 项且 ≥1 达标 → 部分证据轴
    await g("window.memberAssessment=function(){return {results:[1,2,3,4],abnormal:[{id:'sleep',name:'睡眠'}]}}");
    t = await panel("fiveLayer");
    ok(t.includes("34 项部分作答") && t.includes("已观察到") && t.includes("体"), "partial axis from 34 items");
    ok(t.includes("不代表分值高低") && t.includes("本档不出完整分析"), "partial axis disclaimer");
    ok(await g("!!document.querySelector('#chPanelBody svg polygon')") === true, "partial evidence radar drawn");
    // 仅 2 项作答 → 不达门槛，不假出图
    await g("window.memberAssessment=function(){return {results:[1,2],abnormal:[{id:'sleep'}]}}");
    t = await panel("fiveLayer");
    ok(t.includes("当前未读到可出图的真实数据"), "2 answers below threshold");
    // 六根实测档
    await g("window.memberAssessment=function(){return null};window.layerScore=function(){return {scores:{body:12,sense:9,action:8,social:7,balance:20},total:56,imbalanced:['body']}}");
    t = await panel("fiveLayer");
    ok(t.includes("六根体感实测") && t.includes("相对需要留意") && t.includes("体"), "measured five-layer radar + analysis");
    // 探微实测档
    await g("window.memberTanwei=function(){return {indices:[{name:'时',score:80},{name:'气',score:70},{name:'形',score:75},{name:'神',score:60},{name:'场',score:65},{name:'空',score:55}]}}");
    t = await panel("sixRoot");
    ok(t.includes("探微六指数实测") && t.includes("相对需要留意") && t.includes("空"), "measured six-root radar + analysis");
    // 家道六维参考档（明确非本体系实测）
    await g("window.layerScore=function(){return null};window.memberTanwei=function(){return null};window.gateHistory=function(){return [{dims:{shi:80,qi:70,xing:60,shen:50,chang:40,kong:30},total:55}]}");
    t = await panel("sixRoot");
    ok(t.includes("家道六维映射参考") && t.includes("不是探微六指数"), "reference档 disclosure");
    ok(t.includes("shi 80"), "reference values shown from gate");
    // 家道六维雷达移位：轻报告不再含，家庭能量场必须含
    await g("window.gateHistory=function(){return [{dims:{shi:80,qi:70,xing:60,shen:50,chang:40,kong:30},total:55,top2:['shi','kong']}]}");
    ok(!source.includes("/*FHES_LITE_RADAR_V1*/h+=chGateRadarHtml();"), "gate radar call removed from lite summary");
    ok(source.includes(">五层报告 →</button>") && source.includes(">六维报告 →</button>"), "lite summary links to two reports");
    const famHtml = String(await g("window.chFamFieldHtml?chFamFieldHtml():''"));
    ok(famHtml.includes("家道六维 · 状态雷达"), "gate radar mounted in family field");
    // 变异反证：回退基线没有新报告，断言必须能捕获
    await load(BASE);
    ok(await g("typeof window.chFiveReportHtml") === "undefined", "baseline mutation detected (no reports)");
  } finally {
    try { ws.close(); } catch (e) {}
    try { chrome.kill("SIGKILL"); } catch (e) {}
  }
  console.log("RESULT P=" + P + " F=" + F);
  process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); try { chrome.kill("SIGKILL"); } catch (_) {} process.exit(1); });
