/* 报告中心模块化汇总 真DOM验收 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9499;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "rpthub-"));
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
        out.hubHtml=window.chRptReportsHtml?window.chRptReportsHtml():'NOFN';
        out.mods=window.CH_RPT_HUB?window.CH_RPT_HUB.length:0;
        out.groups=window.CH_RPT_HUB_GROUPS?window.CH_RPT_HUB_GROUPS.length:0;
        out.keys=window.CH_RPT_HUB?window.CH_RPT_HUB.map(function(m){return m[0]}):[];
        out.statusSample=['five','six','ten','advisor','family'].map(function(k){return window.chRptHubStat(k)});
        // 侧边栏四卡按钮
        window.layerScore=function(){return {total:72,scores:{body:6,sense:11,action:10,social:9,balance:12},imbalanced:['body']}};
        window.memberTanwei=function(){return {indices:[{name:'身心和谐',score:72},{name:'活力',score:55}]}};
        window.hunpoOf=function(){return {vals:{taiguang:82,shigou:44},src:'实测'}};
        try{window.chV2Scores&&window.chV2Scores()}catch(e){}
        out.side=(document.getElementById('chSvScores')||{}).innerHTML||'';
        // quick 详情渲染
        out.quickFive=window.chRptRenderHubQuick?window.chRptRenderHubQuick('chFiveReportHtml()'):'NOFN';
        out.algo=['gateScore','layerScore','famIndexDetail','hunpoOf','memberTanwei','deriveHunpoTen','openRoleIntentQuiz']
          .filter(function(k){return typeof window[k]==='function'});
        out.quant=(window.FHES_QUANT&&window.FHES_QUANT.quantOf)?window.FHES_QUANT.quantOf({stress:'有一点',duration:'几周'}):null;
      }catch(e){out.err=String(e)+' '+String(e&&e.stack).slice(0,400)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const H = r.hubHtml||'', SIDE=r.side||'', QF=r.quickFive||'', ALL=H+SIDE+QF;
    ok(r.mods===29, '模块目录 29 张卡片在链');
    ok(r.groups===5, '5 个分组在链');
    ok(H.indexOf('这里是全部子报告与总报告的汇总地')>=0, '报告中心首屏含汇总地定位说明');
    ok((H.match(/class="chRptMod"/g)||[]).length===29, '真DOM渲染出 29 张模块卡');
    for (var grp of ['个人测评轴','家庭与地基','问道与深度','专项与角色','综合与总报告'])
      ok(H.indexOf(grp)>=0, '分组标题「'+grp+'」在DOM');
    for (var k of r.keys||[])
      ok(H.indexOf('id="chRptMod_'+k+'"')>=0, '模块卡 '+k+' 在DOM');
    ok(/id="chRptMod_fiveLayer"/.test(H) && /id="chRptMod_sixRoot"/.test(H) && /id="chRptMod_tenDim"/.test(H) && /id="chRptMod_familyField"/.test(H), '侧边栏四卡对应模块全在汇总地');
    ok(H.indexOf('顾问端')>=0 && H.indexOf('顾问自查')>=0, '顾问自查标注顾问端');
    ok(H.indexOf('家宅六（家庭六）')>=0 && H.indexOf('微壹生个人六（个人六）')>=0, '家宅六/微壹生个人六语义对应落卡');
    ok(SIDE.indexOf("chRptHubOpen(\\'fiveLayer\\')")>=0 || SIDE.indexOf("chRptHubOpen('fiveLayer')")>=0, '侧边栏五层卡汇聚到报告中心');
    ok(SIDE.indexOf("chRptHubOpen(\\'sixRoot\\')")>=0 || SIDE.indexOf("chRptHubOpen('sixRoot')")>=0, '侧边栏六维卡汇聚到报告中心');
    ok(SIDE.indexOf("chRptHubOpen(\\'tenDim\\')")>=0 || SIDE.indexOf("chRptHubOpen('tenDim')")>=0, '侧边栏十维卡汇聚到报告中心');
    ok(SIDE.indexOf("chRptHubOpen(\\'familyField\\')")>=0 || SIDE.indexOf("chRptHubOpen('familyField')")>=0, '侧边栏家能量卡汇聚到报告中心');
    ok(QF.indexOf('总分</b>：实测合计')>=0 && QF.indexOf('从一件小事开始')>=0, 'quick 详情内联展开既有报告(总分+弱项建议)');
    var forb=['时气形神场空','三魂七魄','疗效','治愈','处方','治疗','好转','排毒','瞑眩','作息规律','MC_','GATE_TO_PRACTICE','¥','￥'];
    var ALLC=ALL.split('以上为生活方式状态自查的非诊断性总结，仅供自我观察与沟通参考，不构成医疗诊断或治疗建议。').join('').split('仅为生活方式自我观察参考，不构成医学或心理诊断。').join('');
    var hits=forb.filter(function(w){return ALLC.indexOf(w)>=0});
    ok(hits.length===0, '模块化汇总+侧边栏零体系词/红线词/内部锚点/价格 '+JSON.stringify(hits));
    ok(r.quant && typeof r.quant==='object', 'FHES_QUANT.quantOf 正常');
    ok((r.algo||[]).length===7, '算法/内核7函数全在');
    console.log('LEN hub=%d side=%d quickFive=%d',H.length,SIDE.length,QF.length);
    console.log('STATUS',JSON.stringify(r.statusSample));
  } catch(e) { F++; console.error('ERR', e && e.message || e); }
  console.log('TOTAL PASS=%d FAIL=%d', P, F);
  try{ chrome.kill(); }catch(e){}
  process.exit(F===0?0:1);
})();
