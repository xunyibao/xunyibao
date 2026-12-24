/* 桥接表对客落码 真DOM验收：五层/六维/十维报告卡片弱项建议 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9494;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "bridgeuidom-"));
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
        // 无数据态
        window.layerScore=function(){return null};
        window.memberTanwei=function(){return null};
        window.hunpoOf=function(){return {vals:null,src:null}};
        out.fiveNone=window.chFiveReportHtml?window.chFiveReportHtml():'NOFN';
        out.sixNone=window.chSixReportHtml?window.chSixReportHtml():'NOFN';
        out.tenNone=window.chTenDimReportHtml?window.chTenDimReportHtml():'NOFN';
        // 有数据态（构造判弱项）
        window.layerScore=function(){return {total:72,scores:{body:6,sense:11,action:10,social:9,balance:12},imbalanced:['body','balance']}};
        window.memberTanwei=function(){return {indices:[
          {name:'身心和谐',score:72},{name:'活力指数',score:55},{name:'自我成长',score:72},
          {name:'生活丰盈度',score:68},{name:'洞察判断力',score:71},{name:'社会影响力',score:65}]}};
        window.hunpoOf=function(){return {vals:{taiguang:82,shuangling:76,youjing:68,shigou:44,fushi:71,queyin:39,tunzei:66,feidu:73,chuhui:70,choufei:78},src:'实测'}};
        out.five=window.chFiveReportHtml();
        out.six=window.chSixReportHtml();
        out.ten=window.chTenDimReportHtml();
        out.algo=['gateScore','layerScore','famIndexDetail','hunpoOf','memberTanwei','deriveHunpoTen','openRoleIntentQuiz']
          .filter(function(k){return typeof window[k]==='function'});
        out.quant=(window.FHES_QUANT&&window.FHES_QUANT.quantOf)?window.FHES_QUANT.quantOf({stress:'有一点',duration:'几周'}):null;
      }catch(e){out.err=String(e)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const FIVE=r.five||'', SIX=r.six||'', TEN=r.ten||'', NONE=(r.fiveNone||'')+(r.sixNone||'')+(r.tenNone||'');
    const ALL=FIVE+SIX+TEN;
    ok(!/从一件小事开始/.test(NONE), '无数据态三报告均不挂弱项建议');
    ok(/从一件小事开始 · 弱项对应建议/.test(FIVE), '五层报告含弱项建议标题');
    ok(/生理机能 · 40 分/.test(FIVE) && /身心平衡 · 40 分/.test(FIVE), '五层<50两弱项命中且带分值');
    ok(/小动作：睡前把手机放到够不着的地方/.test(FIVE), '五层弱项挂接模型云A级动作句（去锚点）');
    ok(/可配合练习：腹式呼吸与 4-7-8 呼吸法/.test(FIVE), '五层弱项挂接在链练习（去Pxx编号）');
    ok(/可选配套：/.test(FIVE) && !/¥|￥/.test(FIVE), '五层弱项挂接产品名且不露价');
    ok(!/感官体验 ·/.test(FIVE), '五层非弱项(感官11→73分)不误挂');
    ok(/从一件小事开始 · 弱项对应建议/.test(SIX), '六维报告含弱项建议标题');
    ok(/活力 · 55 分/.test(SIX) && /生活丰盈度 · 68 分/.test(SIX) && /社会影响力 · 65 分/.test(SIX), '六维<70三弱项命中');
    ok(!/洞察判断力 ·/.test(SIX) && !/身心和谐 ·/.test(SIX), '六维非弱项(71/72)不误挂');
    ok(/从一件小事开始 · 弱项对应建议/.test(TEN), '十维报告含弱项建议标题');
    ok(/睡眠觉醒 · 44 分/.test(TEN) && /生殖内分泌 · 39 分/.test(TEN), '十维<50两弱项命中');
    ok(!/意识清晰 ·/.test(TEN) && !/呼吸循环 ·/.test(TEN), '十维非弱项(82/78)不误挂');
    // 生殖内分泌无A/B级对应 -> 该卡片不出现「小动作：」，但保留配套
    const idx=TEN.indexOf('生殖内分泌 · 39 分'), seg=TEN.slice(idx, TEN.indexOf('</div>', TEN.indexOf('可选配套：', idx))+6);
    ok(seg.indexOf('小动作：')<0 && seg.indexOf('可选配套：')>0, '无A/B级对应项不臆造动作、仅给可选配套');
    const forb=['时气形神场空','三魂七魄','疗效','治愈','处方','治疗','好转','排毒','瞑眩','作息规律','MC_','GATE_TO_PRACTICE','A级','B级','C级','不臆造','¥','￥'];
    const hits=forb.filter(function(w){return ALL.indexOf(w)>=0});
    ok(hits.length===0, '三报告对客输出零体系词/红线词/内部锚点/价格 '+JSON.stringify(hits));
    ok(r.quant && typeof r.quant==='object', 'FHES_QUANT.quantOf 正常');
    ok((r.algo||[]).length===7, '算法/内核7函数全在');
    console.log('LEN five=%d six=%d ten=%d',FIVE.length,SIX.length,TEN.length);
  } catch(e) { F++; console.error('ERR', e && e.message || e); }
  console.log('TOTAL PASS=%d FAIL=%d', P, F);
  try{ chrome.kill(); }catch(e){}
  process.exit(F===0?0:1);
})();
