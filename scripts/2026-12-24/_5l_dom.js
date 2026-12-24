/* 五层能量场对客描述真 DOM 验收：Chrome headless + CDP */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9457;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fl5dom-"));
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
        // 仅 stub 用户身份，算法/评分/渲染全走真链路
        window.curUser=function(){return {id:"U_TEST"}};
        var ans=[]; for(var i=0;i<18;i++) ans.push(2+(i%4));
        localStorage.setItem(PREFIX+"u_U_TEST_liugen_me",JSON.stringify({ans:ans,scaleVer:2,ts:Date.now()}));
        out.uid="U_TEST";
        out.ls=layerScore("me");
        out.chV2=chV2Scores();
        out.five=window.chFiveReportHtml?window.chFiveReportHtml():"";
        out.concl=formatLayerConclusion(out.ls);
        out.guide=(window.CH_PANEL_REG&&window.CH_PANEL_REG.conceptsGuide&&window.CH_PANEL_REG.conceptsGuide.render)?window.CH_PANEL_REG.conceptsGuide.render():"";
        out.quant=(window.FHES_QUANT&&window.FHES_QUANT.quantOf)?window.FHES_QUANT.quantOf({stress:"有一点",duration:"几周"}):null;
      }catch(e){out.err=String(e)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    console.log('UID', r.uid, 'LS', JSON.stringify(r.ls));
    const all = [r.chV2, r.five, r.concl, r.guide].join('\n');
    // 必须出现的客户词
    for (const w of ['生理机能','感官体验','能量管理','身心投射','身心平衡','能量底座','五大能量门户','收支账本','情绪转化器','情绪总开关','内外双向'])
      ok(all.includes(w), '客户词/内外双向出现: ' + w);
    // 不得出现对客单字坐标串
    for (const w of ['体 / 觉 / 行 / 社 / 环','体/觉/行/社/环','体 觉 行 社 环','体觉行社环'])
      ok(!all.includes(w), '对客单字坐标零残留: ' + w);
    // 雷达轴标签为客户词
    const svgText = (r.five.match(/<text[^>]*>[^<]*<\/text>/g)||[]).map(x=>x.replace(/<[^>]+>/g,'')).join('|');
    console.log('RADAR LABELS', svgText.slice(0,300));
    for (const w of ['生理机能','感官体验','能量管理','身心投射','身心平衡'])
      ok(svgText.includes(w), '雷达轴客户词: ' + w);
    ok(r.five.includes('内外双向一起看'), '五层独立报告含内外双向说明');
    ok(r.chV2.includes('生理机能 · 感官体验'), '首页五层卡片描述为客户词');
    ok(r.chV2.includes('生理 感官 能量 投射 平衡'), '首页五层 micro 短标签为客户词');
    ok(!r.concl.includes('体层（'), '结论卡不含单字坐标');
    ok(!!r.quant, 'FHES_QUANT.quantOf 正常（算法零波及）');
  } finally {
    chrome.kill('SIGKILL');
    console.log('RESULT', P, 'PASS', F, 'FAIL');
    process.exit(F ? 1 : 0);
  }
})().catch(e => { console.error(e); chrome.kill('SIGKILL'); process.exit(1); });
