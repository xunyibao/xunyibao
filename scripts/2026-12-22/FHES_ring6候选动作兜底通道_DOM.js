/* 真 DOM 验收：ring6 候选动作兜底通道（Chrome headless + CDP） */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const PORT = 9413;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ring6-"));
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
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  let P = 0, F = 0; const ok = (c, m) => { if (c) { P++; console.log('PASS', m) } else { F++; console.error("FAIL:", m) } };
  const url = "file:///" + FIXED.replace(/\\/g, "/");
  try {
    await send("Page.navigate", { url }); await sleep(4000);
    // 环境：清本地存储 + 注入评估异常项（sid=sleep 为 A 级）→ 调 paneHtml 渲染
    const setup = await g(`(function(){
      try{localStorage.clear();sessionStorage.clear()}catch(e){}
      window.__asm={me:{abnormal:[{id:'sleep',name:'睡眠体感不佳',sev:5}],results:[],totalScore:70,tier:{name:'觉醒'}}};
      // 覆盖 memberAssessment：在 chain6 script 内 asmOf 通过 typeof memberAssessment 取全局
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return typeof rptPersonalReportHtml==='function' && typeof window.chatModelCandidates==='function';
    })()`);
    ok(setup === true, "真实页面加载 + 导出接口 + 报告渲染入口均在");

    const html = await g(`rptPersonalReportHtml('me')`);
    ok(typeof html === 'string' && html.indexOf('fhesClientChainPane') >= 0, "报告顶部插入六环面板");
    ok(html.indexOf('候选动作（自评命中') >= 0, "ring6 未发布命中 A 级 → 候选动作表真实渲染");
    ok(html.indexOf('睡前把手机放到够不着') >= 0, "候选动作文案为真值（非占位）");
    ok(html.indexOf('BK01') < 0 && html.indexOf('§9.2') < 0, "source 书名章节未对客渲染");
    ok(html.indexOf('仅为生活方式自我观察参考，不构成医学或心理诊断。') >= 0, "免责尾注真实渲染");
    ok(html.indexOf('顾问终审发布后以顾问意见为准') >= 0, "顾问终审优先说明真实渲染");
    ok(html.indexOf('fc-redline') < 0, "无红线信号时无危机条");

    // 顾问已发布 → 候选消失、终审原样（真实键：KEYS.syncPublished 存时间戳，文本在 syncReport.snap.advice）
    const pub = await g(`(function(){
      var k=(typeof KEYS!=='undefined'&&KEYS)?KEYS:{};
      try{
        localStorage.setItem(k.syncPublished||'sync_published', String(Date.now()));
        localStorage.setItem(k.syncReport||'sync_report', JSON.stringify({snap:{advice:'顾问终审：先固定作息两周再看'}}));
      }catch(e){}
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return rptPersonalReportHtml('me');
    })()`);
    ok(pub.indexOf('顾问终审：先固定作息两周再看') >= 0, "顾问发布后终审文本真实渲染");
    ok(pub.indexOf('候选动作（自评命中') < 0, "顾问发布后候选表不出现（终审优先）");

    // C8 命中 → 证据不足空态
    const c8 = await g(`(function(){
      var k=(typeof KEYS!=='undefined'&&KEYS)?KEYS:{};
      try{localStorage.removeItem(k.syncPublished||'sync_published');localStorage.removeItem(k.syncReport||'sync_report')}catch(e){}
      window.__asm={me:{abnormal:[{id:'skin',name:'皮肤问题',sev:5}]}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return rptPersonalReportHtml('me');
    })()`);
    ok(c8.indexOf('当前命中的信号证据不足') >= 0, "C8 命中 → 证据不足空态真实渲染");
    ok(c8.indexOf('候选动作（自评命中') < 0, "C8 命中 → 候选表不出现");

    console.log('==== DOM RESULT PASS=' + P + ' FAIL=' + F + ' ====');
  } finally { try { chrome.kill() } catch (e) {} ws.close(); }
  process.exit(F === 0 ? 0 : 1);
})().catch(e => { console.error('DOM ERROR', e); process.exit(1) });
