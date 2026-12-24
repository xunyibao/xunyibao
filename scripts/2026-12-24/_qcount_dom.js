/* 题库精确题量真 DOM 求值 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9475;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "qcnt-"));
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
  try {
    await send("Page.navigate", { url: "file:///" + FIXED.replace(/\\/g, "/") }); await sleep(4500);
    const out = await g(`(function(){
      var o={};
      var def=function(k,v){try{o[k]=v()}catch(e){o[k]='ERR:'+e.message}};
      def('QBANK_by_b',function(){var m={};QBANK.forEach(function(q){m[q.b]=(m[q.b]||0)+1});return{QBANK_total:QBANK.length,by:m}});
      def('SPEC_SHEETS',function(){return{count:SPEC_SHEETS.length,qs:SPEC_SHEETS.reduce(function(a,s){return a+s.qs.length},0),scored:SPEC_SHEETS.reduce(function(a,s){return a+s.qs.filter(function(x){return x.r===1}).length},0)}});
      def('POST_SHEETS',function(){return POST_SHEETS.reduce(function(a,s){return a+(s.qs?s.qs.length:(s.dims?s.dims.reduce(function(b,d){return b+(d.qs?d.qs.length:0)},0):0))},0)});
      def('GATE_Q',function(){var by={};GATE_Q.forEach(function(q){by[q.dim]=(by[q.dim]||0)+1});return{total:GATE_Q.length,by:by}});
      def('GATE_DIMS',function(){return GATE_DIMS.length});
      def('GATE_VER',function(){return typeof gateVerOf==='function'?{v1:gateVerOf(1),v2:gateVerOf(2)}:'NA'});
      def('LIUGEN_TEST',function(){var by={};LIUGEN_TEST.forEach(function(q){by[q.dim]=(by[q.dim]||0)+1});return{total:LIUGEN_TEST.length,by:by}});
      def('TW_BANK',function(){return TW_BANK.length});
      def('TQ_Q',function(){return TQ_Q.length});
      def('TQ_INDICES',function(){return TQ_INDICES.map(function(x){return x.name})});
      def('TANWEI_CORE',function(){return TANWEI_CORE.length});
      def('TANWEI_NEED',function(){var s=0,m={};Object.keys(TANWEI_NEED).forEach(function(k){s+=TANWEI_NEED[k];m[k]=TANWEI_NEED[k]});return{sum:s,by:m}});
      def('tanweiDrawIds',function(){var ids=tanweiDrawIds();return{len:ids.length,uniq:(function(){var u={};ids.forEach(function(x){u[x]=1});return Object.keys(u).length})()}});
      def('WEK_ITEMS',function(){return typeof WEK_ITEMS!=='undefined'?WEK_ITEMS.length:'in-sibling-js'});
      def('HUNPO_KEYS',function(){return HUNPO_KEYS.length});
      def('HUNPO_34_MAP',function(){return Object.keys(HUNPO_34_MAP).length});
      def('CH_MODEL_RULES_SEED',function(){return typeof CH_MODEL_RULES_SEED!=='undefined'?CH_MODEL_RULES_SEED.length:'NA'});
      def('ENERGY_LAYERS',function(){return ENERGY_LAYERS.length});
      def('EB_LAYERS',function(){return EB_LAYERS.length});
      def('EB_ATTR_LAYERS',function(){return Object.keys(EB_ATTR_LAYERS).length});
      def('FHES_SIX_INDEX_SURVEYS',function(){return typeof FHES_SIX_INDEX_SURVEYS!=='undefined'?{type:typeof FHES_SIX_INDEX_SURVEYS,len:FHES_SIX_INDEX_SURVEYS.length}:'NA'});
      def('TREND_CONFIG',function(){return typeof TREND_CONFIG!=='undefined'?TREND_CONFIG.length:'NA'});
      def('CH_RPT_TABS',function(){return typeof CH_RPT_TABS!=='undefined'?CH_RPT_TABS:'NA'});
      def('WY_DIM',function(){return Object.keys(WY_DIM||{}).length});
      return o;
    })()`);
    console.log(JSON.stringify(out, null, 2));
  } catch (e) { console.error("ERR", e.message); }
  ws.close(); chrome.kill(); process.exit(0);
})();
