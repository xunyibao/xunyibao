/* 两级阶梯只读引导 + 作息节律 + 侧边栏家庭能量场位次 真DOM验收 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9493;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ladderdom-"));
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
        // 无数据态四卡顺序
        window.layerScore=function(){return null};
        window.memberTanwei=function(){return null};
        window.famData=function(){return {id:'fm1',members:[]}};
        window.hunpoOf=function(){return {vals:null,src:null}};
        var hs=document.getElementById('chSvScores');
        window.chV2Scores();
        out.orderNone = [].slice.call(hs.querySelectorAll('.chSvScore .chSvSn')).map(function(x){return x.textContent});
        out.scoresNone = hs.innerHTML;
        // 有数据态四卡顺序
        window.layerScore=function(){return {total:72,scores:{body:12,sense:11,action:10,social:9,balance:24}}};
        window.memberTanwei=function(){return {indices:[
          {name:'身心和谐',score:70},{name:'活力指数',score:66},{name:'自我成长',score:72},
          {name:'生活丰盈度',score:68},{name:'洞察判断力',score:71},{name:'社会影响力',score:65}]}};
        window.famData=function(){return {id:'fm1',members:[{id:'m1'},{id:'m2'}]}};
        window.famIndexDetail=function(){return {idx:74,n:2,total:2}};
        window.hunpoOf=function(){return {vals:{taiguang:82,shuangling:76,youjing:68,shigou:44,fushi:71,queyin:39,tunzei:66,feidu:73,chuhui:70,choufei:78},src:'实测'}};
        window.chV2Scores();
        out.orderHas = [].slice.call(hs.querySelectorAll('.chSvScore .chSvSn')).map(function(x){return x.textContent});
        out.scoresHas = hs.innerHTML;
        out.concepts = (window.CH_PANEL_REG && window.CH_PANEL_REG.conceptsGuide && window.CH_PANEL_REG.conceptsGuide.render)
          ? window.CH_PANEL_REG.conceptsGuide.render('conceptsGuide') : '';
        out.openRoleFn = typeof window.openRoleIntentQuiz === 'function';
        out.quant = (window.FHES_QUANT && window.FHES_QUANT.quantOf) ? window.FHES_QUANT.quantOf({stress:'有一点',duration:'几周'}) : null;
        out.algo = ['gateScore','layerScore','famIndexDetail','hunpoOf','memberTanwei','deriveHunpoTen','openRoleIntentQuiz']
          .filter(function(k){return typeof window[k] === 'function'});
        out.bodyText = document.body.innerText;
      }catch(e){out.err=String(e)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const expect = ['五层能量场','六维本源','十维生命状态','家庭能量场'];
    console.log('ACTUAL None=',JSON.stringify(r.orderNone));ok(JSON.stringify(r.orderNone)===JSON.stringify(expect), '无数据态侧边栏四卡顺序='+expect.join('→'));
    console.log('ACTUAL Has=',JSON.stringify(r.orderHas));ok(JSON.stringify(r.orderHas)===JSON.stringify(expect), '有数据态侧边栏四卡顺序='+expect.join('→'));
    const H = r.scoresHas || '', C = r.concepts || '';
    console.log('INDEX ten=',H.indexOf('十维生命状态'),'fam=',H.indexOf('家庭能量场'));ok(H.indexOf('十维生命状态') < H.indexOf('家庭能量场'), '家庭能量场渲染在十维生命状态之后');
    ok(/两级阶梯：先做「家庭地基入门自测」/.test(H), '家庭能量场卡含两级阶梯只读引导');
    ok(/27 题，作息节律 \/ 饮食结构 \/ 动静平衡 \/ 情绪代谢 \/ 家庭协同 \/ 环境共振/.test(H), '一级入口六项统一作息节律');
    ok(/家庭六 6 卷 116 题专项自查/.test(H), '二级阶梯=家庭六6卷116题');
    ok(/浅层地基 → 深层家庭能力/.test(H), '两级阶梯=浅层地基→深层家庭能力');
    ok(/不是一一对应，不推算、不诊断/.test(H), '两级阶梯明示不硬凑/不推算/不诊断');
    ok(/onclick="chFamilyChiefGuide\(\)">了解家庭主理人 →/.test(H), '含家庭主理人专项引导按钮');
    ok(r.openRoleFn, 'openRoleIntentQuiz 为全局函数可调用');
    ok(/家庭主理人 · 两级阶梯/.test(C), '说明弹层含家庭主理人两级阶梯段');
    ok(/家庭六 6 卷 116 题/.test(C), '说明弹层含家庭六116题');
    ok(!/作息规律/.test(C), '说明弹层无作息规律');
    ok(!/作息规律/.test(r.bodyText), '真DOM渲染文本无作息规律');
    ok(r.quant && typeof r.quant==='object', 'FHES_QUANT.quantOf 正常');
    ok((r.algo||[]).length===7, '算法/内核7函数全在');
    const forbidden = ['时气形神场空','三魂七魄','疗效','治愈','处方','治疗'];
    const cnt = forbidden.filter(function(w){return (C+H).indexOf(w)>=0});
    ok(cnt.length===0, '四卡+说明弹层零体系词/红线词 '+JSON.stringify(cnt));
  } catch(e) { F++; console.error('ERR', e && e.message || e); }
  console.log('TOTAL PASS=%d FAIL=%d', P, F);
  try{ chrome.kill(); }catch(e){}
  process.exit(F===0?0:1);
})();
