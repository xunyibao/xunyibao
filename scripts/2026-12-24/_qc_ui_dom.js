/* 题量提示真 DOM 验收：Chrome headless + CDP，核对首页三卡未测评态/任务清单/说明弹层/自查中心题量文案 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9479;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "qcdom-"));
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
        // 让首页三张分数卡走「未测评态」：确保 layerScore / memberTanwei / famData 无数据
        window.layerScore=function(){return null};
        window.memberTanwei=function(){return null};
        window.famData=function(){return {id:'fm1',members:[]}};
        var s=document.getElementById('chSvScores');
        if(s){window.chV2Scores(); out.homeScores=s.innerHTML;}
        var t=document.getElementById('chSvTasks');
        if(t){window.chV2TaskDone=function(){return false}; window.chV2Tasks(); out.homeTasks=t.innerHTML;}
        // 三概念说明弹层
        out.guide = (typeof window.chPanelMount==='function') ? 'mounted' : 'no-mount';
        // conceptsGuide 渲染函数：从 CH_PANEL_REG 取
        out.concepts = (window.CH_PANEL_REG && window.CH_PANEL_REG.conceptsGuide && window.CH_PANEL_REG.conceptsGuide.render)
          ? window.CH_PANEL_REG.conceptsGuide.render('conceptsGuide') : '';
        // 自查中心各盒子（部分不依赖用户态）
        out.weekly = (typeof window.weeklyBoxInner==='function') ? window.weeklyBoxInner() : '';
        out.specBox = (typeof window.tanweiSpecBoxHtml==='function') ? window.tanweiSpecBoxHtml() : '';
        out.specPicker = (typeof window.renderSpecPickerHtml==='function') ? window.renderSpecPickerHtml('me','',true) : '';
        out.wdRetest = (typeof window.wdRetestBoxHtml==='function') ? window.wdRetestBoxHtml('me') : '';
        out.baseBox = (typeof window.tanweiBaseBoxHtml==='function') ? window.tanweiBaseBoxHtml() : '';
        out.quant = (window.FHES_QUANT && window.FHES_QUANT.quantOf) ? window.FHES_QUANT.quantOf({stress:'有一点',duration:'几周'}) : null;
      }catch(e){out.err=String(e)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const H = r.homeScores || '', T = r.homeTasks || '', C = r.concepts || '';
    ok(/本次需答 18 题体感自查/.test(H), '首页五层能量场未测评态题量=18题体感自查');
    ok(/去测评（18 题）→/.test(H), '首页五层能量场按钮=去测评（18 题）→');
    ok(/36 题探微初查作参考折算/.test(H), '五层附36题探微初查参考折算');
    ok(/本次需答 36 题探微初查/.test(H), '首页六维本源未测评态题量=36题探微初查');
    ok(/去测评（36 题）→/.test(H), '首页六维本源按钮=去测评（36 题）→');
    ok(/每人 18 题体感 \+ 36 题初查/.test(H), '首页家庭能量场每人题量=18+36');
    ok(!/六根体感/.test(H), '首页未测评态零「六根体感」体系词');
    ok(/按需单项作答 · 每项 10–21 题/.test(T), '任务清单34项快测=每项10–21题');
    ok(/共 54 题（18 题体感 \+ 36 题初查）/.test(T), '任务清单探微测评=54题')
    ok(/57 题深度复评 · 可选深化/.test(T), '任务清单问道=57题')
    ok(/首答 ≤64 题 · 可选深化/.test(T), '任务清单微壹生=≤64题');
    ok(/需答 36 题探微初查，来自其中的六个生活化指数/.test(C), 'conceptsGuide六维=36题');
    ok(/每人 18 题体感自查 \+ 36 题探微初查/.test(C), 'conceptsGuide家庭能量场=每人18+36');
    ok(/18 道体感题/.test(C), 'conceptsGuide五层既有18道体感题不变');
    ok(/共 25 题 · 每周日晚饭后全家共填/.test(r.weekly||''), '家能量周自查标题=共25题');
    ok(/每项约 10–21 题（全部前置 456 题/.test(r.specBox||''), '34项详细自查盒=每项10–21/前置456');
    ok(/每项约 10–21 题；AI 管家匹配/.test(r.specPicker||''), '全部34项专项调查表=每项10–21');
    ok(/问道深度复评（57 题）/.test(r.wdRetest||''), '问道复测既有57题不变');
    ok(/六根体感 18 题 → 探微初查 36 题/.test(r.baseBox||''), '探微身心根基盒既有18+36不变');
    ok(r.quant && typeof r.quant === 'object', 'FHES_QUANT.quantOf 正常');
    console.log('RESULT', P, 'PASS', F, 'FAIL');
    if (F) process.exitCode = 1;
  } catch (e) { console.error('FATAL', e); process.exitCode = 1; }
  finally { try { ws.close() } catch (e) {} try { chrome.kill() } catch (e) {} }
})();
