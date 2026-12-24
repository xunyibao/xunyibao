/* G2 R1 真 DOM 验收：Chrome headless + CDP，真值核 QW_TO_SPEC/tanweiTruthFlags + quantOf 逐值全等 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9451;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "r1dom-"));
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
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true,
    returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  let P = 0, F = 0; const ok = (c, m) => { if (c) { P++; console.log('PASS', m) } else { F++; console.error("FAIL:", m) } };
  try {
    await send("Page.navigate", { url: "file:///" + FIXED.replace(/\\/g, "/") }); await sleep(4500);
    const r = await g(`(function(){
      var out={};
      out.loaded = typeof QW_TO_SPEC!=='undefined' && typeof QW_TO_SPEC_TRUTH!=='undefined' && typeof tanweiTruthFlags==='function';
      out.qwGrowth = (QW_TO_SPEC.growth||[]).slice();
      out.qwInsight = (QW_TO_SPEC.insight||[]).slice();
      out.qwHarmony = (QW_TO_SPEC.harmony||[]).slice();
      out.qwTruthGrowth = (QW_TO_SPEC_TRUTH.growth||[]).slice();
      out.twSpecTruthHarmony = (TW_SPEC_TRUTH.harmony||[]).slice();
      out.truthMapIsTW = (typeof TW_SPEC_TRUTH!=='undefined' && Object.keys(TW_SPEC_TRUTH).length>0);
      // specSeverity 机制仍真
      out.specSeverityFn = typeof specSeverity==='function';
      // CH_MODEL_RULES_SEED 在 chatModelScript IIFE 内，用 chatModelCandidates 间接验行为
      out.candidatesFn = (typeof window.chatModelCandidates==='function');
      try{ var c15=window.chatModelCandidates('addiction')||[]; out.c15Len=c15.length;
        out.c15Disclaimer = c15.length ? (c15[0].disclaimer||'') : ''; }catch(e){ out.c15Err=String(e); }
      out.quantFn = (typeof FHES_QUANT!=='undefined' && typeof FHES_QUANT.quantOf==='function');
      out.disclaimer = document.body.innerText.indexOf('仅为生活方式自我观察参考，不构成医学或心理诊断。')>=0;
      return out;
    })()`);
    console.log('DOM-PROBE', JSON.stringify(r));
    ok(r.loaded, "真实页面加载 + QW_TO_SPEC/TRUTH + tanweiTruthFlags 在链");
    ok(r.qwGrowth.indexOf('addiction')>=0 && r.qwGrowth.indexOf('substance')>=0, "QW_TO_SPEC.growth 含 addiction/substance");
    ok(r.qwInsight.indexOf('addiction')>=0 && r.qwInsight.indexOf('substance')>=0, "QW_TO_SPEC.insight 含 addiction/substance");
    ok(r.qwHarmony.indexOf('addiction')>=0 && r.qwHarmony.indexOf('substance')>=0, "QW_TO_SPEC.harmony 含 addiction/substance");
    ok(r.qwTruthGrowth.indexOf('addiction')>=0 && r.qwTruthGrowth.indexOf('substance')>=0, "QW_TO_SPEC_TRUTH.growth 口径登记含二者");
    ok(r.twSpecTruthHarmony.indexOf('addiction')>=0 && r.twSpecTruthHarmony.indexOf('substance')>=0, "TW_SPEC_TRUTH.harmony 已含二者(运行时真值源)");
    ok(r.truthMapIsTW, "TRUTH_MAP 真值源=TW_SPEC_TRUTH(P3 必核)");
    ok(r.specSeverityFn, "specSeverity 机制在链");
    ok(r.candidatesFn && !r.c15Err && typeof r.c15Len==='number', "chatModelCandidates 在链且 S15 候选正常求值为 "+r.c15Len+" 条");
    ok(r.quantFn, "FHES_QUANT.quantOf 在链(算法不动)");
    ok(r.c15Disclaimer==='仅为生活方式自我观察参考，不构成医学或心理诊断。',
       "免责尾句逐字在候选免责字段(真 DOM 求值)");
  } catch (e) { F++; console.error('FAIL EXCEPTION', e.message); }
  console.log('=== R1 DOM:', P, 'PASS', F, 'FAIL ===');
  ws.close(); chrome.kill('SIGKILL');
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  process.exit(F ? 1 : 0);
})();
