/* E5 U1 真 DOM 验收：Chrome headless + CDP，真值核 8 项 QW 缺口聚合 + 算法零波及 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9453;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "u1dom-"));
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
  const ADD = {
    harmony:   ['digestion', 'bowel', 'nutrition', 'rhythm', 'loneliness', 'eye'],
    vitality:  ['digestion', 'bowel', 'nutrition', 'rhythm', 'stamina', 'activity', 'eye'],
    growth:    ['stamina', 'activity'],
    abundance: ['digestion', 'bowel', 'nutrition', 'rhythm', 'loneliness'],
    insight:   ['eye'],
    influence: ['loneliness'],
  };
  try {
    await send("Page.navigate", { url: "file:///" + FIXED.replace(/\\/g, "/") }); await sleep(4500);
    const r = await g(`(function(){
      var out={};
      out.loaded = typeof QW_TO_SPEC!=='undefined' && typeof QW_TO_SPEC_TRUTH!=='undefined' && typeof tanweiTruthFlags==='function';
      out.qw = {}; out.qwTruth = {};
      ['harmony','vitality','growth','abundance','insight','influence'].forEach(function(k){
        out.qw[k]=(QW_TO_SPEC[k]||[]).slice();
        out.qwTruth[k]=(QW_TO_SPEC_TRUTH[k]||[]).slice();
      });
      out.qwReason = (typeof QW_REASON!=='undefined') ? Object.keys(QW_REASON).map(function(k){return [k,QW_REASON[k]]}) : [];
      out.twSpecTruthHarmony = (typeof TW_SPEC_TRUTH!=='undefined' && TW_SPEC_TRUTH.harmony) ? TW_SPEC_TRUTH.harmony.slice() : [];
      out.specSeverityFn = typeof specSeverity==='function';
      out.quantFn = (typeof FHES_QUANT!=='undefined' && typeof FHES_QUANT.quantOf==='function');
      try{ var c=window.chatModelCandidates('addiction')||[]; out.cLen=c.length;
        out.disclaimer = c.length ? (c[0].disclaimer||'') : ''; }catch(e){ out.cErr=String(e); }
      return out;
    })()`);
    console.log('DOM-PROBE', JSON.stringify(r));
    ok(r.loaded, "真实页面加载 + QW_TO_SPEC/TRUTH + tanweiTruthFlags 在链");
    for (const k of Object.keys(ADD)) {
      ok(ADD[k].every(x => r.qw[k].includes(x)), "QW_TO_SPEC." + k + " 真 DOM 含 8 缺口聚合项");
      ok(ADD[k].every(x => r.qwTruth[k].includes(x)), "QW_TO_SPEC_TRUTH." + k + " 口径登记含聚合项");
    }
    ok(['addiction','substance'].every(x => r.qw.growth.includes(x) && r.qw.insight.includes(x) && r.qw.harmony.includes(x)),
       "R1 既有 3 键 addiction/substance 保留");
    ok(r.twSpecTruthHarmony.includes('addiction') && r.twSpecTruthHarmony.includes('substance'),
       "TW_SPEC_TRUTH.harmony 运行时真值源零波及");
    ok(r.qwReason.length===6 && r.qwReason.every(p => p[1].indexOf('可按需完成相关前置自查')>=0),
       "QW_REASON 六键保守扩写一致");
    ok(r.qwReason.every(p => !/疗效|治愈|诊断|治疗|好转|排毒|瞑眩|六维|五层|时气形神场空/.test(p[1])),
       "QW_REASON 红线词0(真 DOM 求值)");
    ok(r.specSeverityFn && r.quantFn, "specSeverity / FHES_QUANT.quantOf 在链(算法不动)");
    ok(!r.cErr && r.disclaimer==='仅为生活方式自我观察参考，不构成医学或心理诊断。',
       "免责尾句逐字在候选免责字段(真 DOM 求值)");
  } catch (e) { F++; console.error('FAIL EXCEPTION', e.message); }
  console.log('=== U1 DOM:', P, 'PASS', F, 'FAIL ===');
  ws.close(); chrome.kill('SIGKILL');
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  process.exit(F ? 1 : 0);
})();
