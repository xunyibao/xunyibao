/* 六维本源对客描述真 DOM 验收：Chrome headless + CDP，measured/reference 两档 + 五层不受波及 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9473;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fl6dom-"));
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
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  let P = 0, F = 0; const ok = (c, m) => { if (c) { P++; console.log('PASS', m) } else { F++; console.error("FAIL:", m) } };
  try {
    await send("Page.navigate", { url: "file:///" + FIXED.replace(/\\/g, "/") }); await sleep(4500);
    const r = await g(`(function(){
      var out={};
      try{
        // measured：stub 探微六指数实测（按 TQ_INDICES 顺序）
        window.memberTanwei=function(mid){return {indices:[
          {key:'harmony',name:'身心和谐',score:88},
          {key:'vitality',name:'活力指数',score:52},
          {key:'growth',name:'自我成长',score:78},
          {key:'abundance',name:'生活丰盈度',score:61},
          {key:'insight',name:'洞察判断力',score:49},
          {key:'influence',name:'社会影响力',score:72}
        ]}};
        out.measured = window.chSixReportHtml();
        // reference：无探微、无 34 项，仅家道六维 gateHistory
        window.memberTanwei=function(){return null};
        window.assess=function(){return {abnormal:[],answers:{}}};
        window.ansCount=function(){return 0};
        window.gateHistory=function(){return [{dims:{shi:66,qi:58,xing:71,shen:63,chang:44,kong:80},total:64}]};
        out.reference = window.chSixReportHtml();
        // 五层报告不受波及
        window.layerScore=function(){return {scores:{body:12,sense:10,action:9,social:11,balance:22},total:64,imbalanced:['body']}};
        out.five = window.chFiveReportHtml();
        out.quant=(window.FHES_QUANT&&window.FHES_QUANT.quantOf)?window.FHES_QUANT.quantOf({stress:"有一点",duration:"几周"}):null;
      }catch(e){out.err=String(e)+' | '+(e.stack||'')}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const svgText = h => (h.match(/<text[^>]*>[^<]*<\/text>/g)||[]).map(x=>x.replace(/<[^>]+>/g,'')).join('|');
    const mt = svgText(r.measured), rt = svgText(r.reference), ft = svgText(r.five);
    console.log('MEASURED RADAR', mt.slice(0,300));
    console.log('REFERENCE RADAR', rt.slice(0,300));
    // measured：六轴为探微六指数生活化名
    for (const w of ['身心和谐','活力','自我成长','生活丰盈度','洞察判断力','社会影响力'])
      ok(mt.includes(w), 'measured 雷达轴客户词: ' + w);
    ok(r.measured.includes('相对需要留意：<b>洞察判断力、活力</b>'), 'measured 结论 weak 为最低两生活化指数');
    ok(r.measured.includes('探微六指数实测'), 'measured 数据来源标注保留');
    for (const w of ['时 / 气','时气形神场空','相对需要留意：<b>场']) ok(!r.measured.includes(w), 'measured 零坐标残留: ' + w);
    // reference：六轴为六项生活维度名
    for (const w of ['作息节律','饮食结构','动静平衡','情绪代谢','家庭协同','环境共振'])
      ok(rt.includes(w), 'reference 雷达轴客户词: ' + w);
    ok(r.reference.includes('作息节律 66'), 'gateNote 英文键转生活名');
    for (const w of ['shi 66','qi 58','时 / 气','时气形神场空']) ok(!r.reference.includes(w), 'reference 零坐标/英文键残留: ' + w);
    // 五层不受波及
    for (const w of ['生理机能','感官体验','能量管理','身心投射','身心平衡'])
      ok(ft.includes(w), '五层雷达不受波及: ' + w);
    ok(!!r.quant, 'FHES_QUANT.quantOf 正常（算法零波及）');
  } finally {
    chrome.kill('SIGKILL');
    console.log('RESULT', P, 'PASS', F, 'FAIL');
    process.exit(F ? 1 : 0);
  }
})().catch(e => { console.error(e); chrome.kill('SIGKILL'); process.exit(1); });
