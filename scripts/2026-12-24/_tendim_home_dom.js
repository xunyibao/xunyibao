/* 首页 Z 轴十维快速窗口真 DOM 验收：第四卡有/无数据两态 + 独立十维报告 + conceptsGuide 四段 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9487;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tddom-"));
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
        out.hasTenCardFn = typeof window._chTenDimHtml === 'function';
        out.hasTenReport = typeof window.chTenDimReportHtml === 'function';
        out.panelMounted = !!(window.CH_PANEL_REG && window.CH_PANEL_REG.tenDim);
        out.guideTitle = (window.CH_PANEL_REG && window.CH_PANEL_REG.conceptsGuide && window.CH_PANEL_REG.conceptsGuide.title) || '';
        // A. 未测评态：hunpoOf 返回 null
        window.hunpoOf = function(){return {vals:null,src:null}};
        out.cardNone = window._chTenDimHtml();
        out.reportNone = window.chTenDimReportHtml();
        // B. 有数据态：注入 10 键（含 2 项 <50 失衡）
        var hv={taiguang:82,shuangling:76,youjing:68,shigou:44,fushi:71,queyin:39,tunzei:66,feidu:73,chuhui:70,choufei:78};
        window.hunpoOf = function(){return {vals:hv,src:'实测'}};
        out.cardHas = window._chTenDimHtml();
        out.reportHas = window.chTenDimReportHtml();
        // C. 首页四卡渲染
        window.layerScore=function(){return null};
        window.memberTanwei=function(){return null};
        window.famData=function(){return {id:'fm1',members:[]}};
        var hs=document.getElementById('chSvScores');
        if(hs){window.chV2Scores(); out.homeScores=hs.innerHTML;}
        // D. conceptsGuide 四段
        out.concepts = (window.CH_PANEL_REG && window.CH_PANEL_REG.conceptsGuide && window.CH_PANEL_REG.conceptsGuide.render)
          ? window.CH_PANEL_REG.conceptsGuide.render('conceptsGuide') : '';
        out.quant = (window.FHES_QUANT && window.FHES_QUANT.quantOf) ? window.FHES_QUANT.quantOf({stress:'有一点',duration:'几周'}) : null;
      }catch(e){out.err=String(e)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const CN = r.cardNone || '', CH = r.cardHas || '', RN = r.reportNone || '', RH = r.reportHas || '';
    const H = r.homeScores || '', C = r.concepts || '';
    ok(r.hasTenCardFn, '_chTenDimHtml 已暴露');
    ok(r.hasTenReport, 'chTenDimReportHtml 已暴露');
    ok(r.panelMounted, 'tenDim 报告面板已注册');
    ok(r.guideTitle === '这四个分数分别是什么？', 'conceptsGuide 标题=这四个分数分别是什么？');
    // 未测评态
    ok(/十维生命状态/.test(CN), '第四卡未测评态标题=十维生命状态');
    ok(/本次需答 36 题探微初查（或 18 题体感自查推导）/.test(CN), '第四卡未测评态题量=36题/18题推导');
    ok(/去测评（36 题）→/.test(CN), '第四卡未测评态按钮=去测评（36 题）→');
    ok(/完成 36 题探微初查/.test(RN), '十维报告空态=完成36题后显示');
    ok(/不推断、不补值/.test(RN), '十维报告空态=不推断不补值');
    // 有数据态
    ok(/10 维 · 2 项留意/.test(CH), '第四卡有数据态=10维·2项留意');
    ok(/意识清晰 \/ 思维有序 \/ 生命热忱/.test(CH), '第四卡有数据态含本源3词');
    ok(/睡眠觉醒 \/ 代谢净化 \/ 生殖内分泌/.test(CH), '第四卡有数据态含身体词');
    ok(/来自探微初查 36 题实测/.test(CH), '第四卡有数据态来源=探微36题实测');
    ok(/chPanelOpen\('tenDim'\)/.test(CH) || /tenDim/.test(CH), '第四卡有数据态按钮跳十维报告面板');
    ok(/意识 思维 热忱 睡眠 代谢 内分泌 免疫 散结 排泄 呼吸/.test(CH), '第四卡微条10短标签');
    ok(/十维生命状态 · 独立报告/.test(RH), '十维独立报告标题');
    ok(/数据来源：来自探微初查 36 题实测/.test(RH), '十维独立报告来源');
    ok(/<svg /.test(RH), '十维独立报告含雷达SVG');
    ok(/睡眠觉醒 44、生殖内分泌 39/.test(RH), '十维独立报告标出2项<50留意');
    ok(/未作答项不猜、不补/.test(RH), '十维独立报告零臆造声明');
    ok(/去做 34 项/.test(RH), '十维独立报告复用links动作区');
    // 首页四卡 & conceptsGuide
    ok((H.match(/class="chSvScore"/g) || []).length === 4, '首页分数卡=4张');
    ok(/这四个分数分别是什么？点这里看说明 →/.test(H), '首页引导按钮=四个分数');
    ok(/首页这四个分数，分别是什么？/.test(C), '说明弹层标题=四个分数');
    ok(/④ 十维生命状态 · 看「身心十个方面各自怎么样」/.test(C), '说明弹层④十维理论');
    ok(/<b>四者的关系<\/b>/.test(C), '说明弹层=四者的关系');
    ok(/④ 十维生命状态 · 出分后怎么用/.test(C), '说明弹层④十维出分解读');
    ok(/十项反映身心十个方面的日常状态/.test(C), '说明弹层④定义');
    // 体系词 / 红线词不出现在对客渲染
    for (const w of ['三魂七魄','五行藏象','体 / 觉 / 行 / 社 / 环','时 / 气 / 形 / 神 / 场 / 空','疗效','治愈','处方','治疗']) {
      ok(!(CN+CH+RN+RH+C).includes(w), '对客渲染零体系/红线词: '+w);
    }
    ok(r.quant != null, 'FHES_QUANT.quantOf 正常');
    console.log('RESULT', P + ' PASS / ' + F + ' FAIL');
    if (F) process.exitCode = 1;
  } catch (e) { console.error('FATAL', e); process.exitCode = 1; }
  finally { try { chrome.kill() } catch (e) {} ws.close(); }
})();
