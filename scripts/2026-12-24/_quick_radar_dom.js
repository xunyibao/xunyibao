/* 四份快速报告 真DOM验收：雷达实测分/满分刻度/总分/未测完/短板提升/深入核查 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9498;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "quickradar-"));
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
        // 有数据态
        window.layerScore=function(){return {total:72,scores:{body:6,sense:11,action:10,social:9,balance:12},imbalanced:['body','balance']}};
        window.memberTanwei=function(){return {indices:[
          {name:'身心和谐',score:72},{name:'活力指数',score:55},{name:'自我成长',score:72},
          {name:'生活丰盈度',score:68},{name:'洞察判断力',score:71},{name:'社会影响力',score:65}]}};
        window.hunpoOf=function(){return {vals:{taiguang:82,shuangling:76,youjing:68,shigou:44,fushi:71,queyin:39,tunzei:66,feidu:73,chuhui:70},src:'实测'}};
        out.five=window.chFiveReportHtml();
        out.six=window.chSixReportHtml();
        out.ten=window.chTenDimReportHtml();
        // 家道六维：两轮历史
        window.famData=function(){return {id:'T1',name:'测试户'}};
        window.gateHistory=function(){return [
          {ts:1760323200000,total:89,dims:{shi:90,qi:88,xing:85,shen:90,chang:92,kong:89},top2:['shi','xing']},
          {ts:1798118400000,total:82,dims:{shi:64,qi:88,xing:71,shen:85,chang:92,kong:92},top2:['shi','xing']}
        ]};
        out.fam=window.chFamFieldHtml?window.chFamFieldHtml():'NOFN';
        out.helpers=[typeof window.chQuickScoreBar,typeof window.chQuickMoreHtml];
        out.algo=['gateScore','layerScore','famIndexDetail','hunpoOf','memberTanwei','deriveHunpoTen','openRoleIntentQuiz']
          .filter(function(k){return typeof window[k]==='function'});
        out.quant=(window.FHES_QUANT&&window.FHES_QUANT.quantOf)?window.FHES_QUANT.quantOf({stress:'有一点',duration:'几周'}):null;
      }catch(e){out.err=String(e)+' '+String(e&&e.stack).slice(0,400)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const FIVE=r.five||'', SIX=r.six||'', TEN=r.ten||'', FAM=r.fam||'', NONE=(r.fiveNone||'')+(r.sixNone||'')+(r.tenNone||'');
    const FAM_RADAR=FAM.slice(0,FAM.indexOf('成员矩阵')>0?FAM.indexOf('成员矩阵'):FAM.length);
    const ALL=FIVE+SIX+TEN+FAM_RADAR;
    // 1) 总分条
    ok(/总分<\/b>：实测合计 \d+ \/ 满分 500 · 均分 \d+ \/ 100（共 5 项，每项满分 100；已测 5 项）/.test(FIVE), '五层总分条(500满分/均分/已测5项)');
    ok(/总分<\/b>：实测合计 \d+ \/ 满分 600 · 均分 \d+ \/ 100（共 6 项，每项满分 100；已测 6 项）/.test(SIX), '六维总分条(600满分/均分/已测6项)');
    ok(/总分<\/b>：实测合计 \d+ \/ 满分 1000 · 均分 \d+ \/ 100（共 10 项，每项满分 100；已测 9 项）/.test(TEN), '十维总分条(1000满分/已测9项，1项未作答)');
    ok(/总分<\/b>：实测合计 \d+ \/ 满分 600 · 均分 \d+ \/ 100（共 6 项，每项满分 100；已测 6 项）/.test(FAM), '家道六维总分条(600满分/已测6项)');
    // 2) 雷达图轴实测分 + 满分刻度
    ok(/生理机能<tspan[^>]*>40\/100<\/tspan>/.test(FIVE) && />100<\/text>/.test(FIVE), '五层雷达图轴实测分/100 + 满分刻度100');
    ok(/身心和谐<tspan[^>]*>72\/100<\/tspan>/.test(SIX) && />100<\/text>/.test(SIX), '六维雷达图轴实测分/100 + 满分刻度100');
    ok(/意识清晰/.test(TEN) && /每项满分 100 分/.test(TEN) && /—/.test(TEN), '十维满分说明 + 未作答「—」');
    ok(/作息节律<tspan[^>]*>64\/100<\/tspan>/.test(FAM) && />100<\/text>/.test(FAM), '家道六维雷达图轴实测分/100 + 满分刻度100');
    // 3) 未测完 / 短板提升 / 更精确结论
    for (var nm of ['FIVE','SIX','TEN','FAM']) {
      var H=({FIVE:FIVE,SIX:SIX,TEN:TEN,FAM:FAM})[nm];
      ok(/<b>还有哪些没测完<\/b>/.test(H), nm+' 含「还有哪些没测完」');
      ok(/<b>短板如何提升<\/b>/.test(H), nm+' 含「短板如何提升」');
      ok(/<b>更精确的结论<\/b>/.test(H), nm+' 含「更精确的结论」');
    }
    ok(/尚未测完：呼吸循环/.test(TEN), '十维明确列出未测完维度「呼吸循环」');
    ok(/作息节律：/.test(FAM) && /动静平衡：/.test(FAM), '家道六维短板提升挂接在链练习(GATE_TO_PRACTICE去锚点)');
    ok(/锁定作息节律最需留意的家庭成员做探微/.test(FAM), '家道六维深入核查引导');
    ok(/家庭六 6 卷 116 题/.test(FAM), '家道六维两级阶梯提示');
    ok(!/总分<\/b>：实测合计/.test(NONE), '无数据态三报告不臆造总分');
    ok(/<b>还有哪些没测完<\/b>/.test(FIVE) && /<b>还有哪些没测完<\/b>/.test(SIX), '五层/六维无数据态仍提示未测完与入口');
    const forb=['时气形神场空','三魂七魄','疗效','治愈','处方','治疗','好转','排毒','瞑眩','作息规律','MC_','GATE_TO_PRACTICE','A级','B级','C级','不臆造','¥','￥'];
    var ALLC=ALL.split('以上为生活方式状态自查的非诊断性总结，仅供自我观察与沟通参考，不构成医疗诊断或治疗建议。').join('').split('仅为生活方式自我观察参考，不构成医学或心理诊断。').join('');
    const hits=forb.filter(function(w){return ALLC.indexOf(w)>=0});
    ok(hits.length===0, '四报告对客输出零体系词/红线词/内部锚点/价格 '+JSON.stringify(hits));
    ok(r.quant && typeof r.quant==='object', 'FHES_QUANT.quantOf 正常');
    ok((r.algo||[]).length===7, '算法/内核7函数全在');
    ok(r.helpers.join(',')==='function,function', '全局辅助函数已挂载');
    console.log('LEN five=%d six=%d ten=%d fam=%d',FIVE.length,SIX.length,TEN.length,FAM.length);
  } catch(e) { F++; console.error('ERR', e && e.message || e); }
  console.log('TOTAL PASS=%d FAIL=%d', P, F);
  try{ chrome.kill(); }catch(e){}
  process.exit(F===0?0:1);
})();
