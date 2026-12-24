/* 真 DOM 验收：C8 候选动作兜底（Chrome headless + CDP） */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const PORT = 9419;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "c8dom-"));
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
    const setup = await g(`(function(){
      try{localStorage.clear();sessionStorage.clear()}catch(e){}
      window.__asm={me:{abnormal:[{id:'skin',name:'皮肤问题',sev:5}],results:[],totalScore:60,tier:{name:'探索'}}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return typeof rptPersonalReportHtml==='function' && typeof window.chatModelCandidates==='function';
    })()`);
    ok(setup === true, "真实页面加载 + 导出接口 + 报告渲染入口均在");

    // C8 命中（skin=S07/MC_0201）→ 候选动作真实渲染 + 待验证标注
    const c8 = await g(`rptPersonalReportHtml('me')`);
    ok(typeof c8 === 'string' && c8.indexOf('fhesClientChainPane') >= 0, "报告顶部插入六环面板");
    ok(c8.indexOf('生活化建议（自评命中') >= 0, "C8 命中 → 候选动作表真实渲染（非旧空态）");
    ok(c8.indexOf('用温水洗手后涂一点润肤的东西') >= 0, "C8 候选动作文案为真值（MC_0201 非占位）");
    ok(c8.indexOf('C · 证据待验证') >= 0, "C8 候选真实渲染『证据待验证』标注");
    ok(c8.indexOf('C 级候选证据待验证') >= 0, "C8 段尾待验证提示真实渲染");
    ok(c8.indexOf('BK02') < 0 && c8.indexOf('第42章') < 0, "C8 source 书名章节未对客渲染");
    ok(c8.indexOf('仅为生活方式自我观察参考，不构成医学或心理诊断。') >= 0, "C8 免责尾注真实渲染");
    ok(c8.indexOf('当前命中的信号证据不足') < 0, "C8 命中不再走旧证据不足空态");

    // A 级命中回归（sleep=S01/MC_0101）
    const aOk = await g(`(function(){
      window.__asm={me:{abnormal:[{id:'sleep',name:'睡眠体感不佳',sev:5}]}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return rptPersonalReportHtml('me');
    })()`);
    ok(aOk.indexOf('睡前把手机放到够不着') >= 0, "A 级候选动作回归真值渲染");
    ok(aOk.indexOf('>A<') >= 0, "A 级仍显示 A 证据标签（无待验证标注）");
    ok(aOk.indexOf('C · 证据待验证') < 0, "A 级不误标为 C 待验证");

    // 顾问已发布 → 候选消失、终审原样（真实键：KEYS.syncPublished 存时间戳，文本在 syncReport.snap.advice）
    const pub = await g(`(function(){
      var k=(typeof KEYS!=='undefined'&&KEYS)?KEYS:{};
      try{
        localStorage.setItem(k.syncPublished||'sync_published', String(Date.now()));
        localStorage.setItem(k.syncReport||'sync_report', JSON.stringify({snap:{advice:'顾问终审：先固定作息两周再看'}}));
      }catch(e){}
      window.__asm={me:{abnormal:[{id:'skin',name:'皮肤问题',sev:5}]}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return rptPersonalReportHtml('me');
    })()`);
    ok(pub.indexOf('顾问终审：先固定作息两周再看') >= 0, "顾问发布后终审文本真实渲染");
    ok(pub.indexOf('生活化建议（自评命中') < 0, "顾问发布后候选表不出现（终审优先）");

    // 红线信号 → 关怀转介条，不推候选
    const red = await g(`(function(){
      var k=(typeof KEYS!=='undefined'&&KEYS)?KEYS:{};
      try{localStorage.removeItem(k.syncPublished||'sync_published');localStorage.removeItem(k.syncReport||'sync_report')}catch(e){}
      window.__asm={me:{abnormal:[{id:'skin',name:'皮肤问题',sev:5}],crisis:true}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return rptPersonalReportHtml('me');
    })()`);
    ok(red.indexOf('仅提供关怀与转介建议，不推送付费产品。') >= 0, "红线命中真实渲染关怀转介条");
    ok(red.indexOf('生活化建议（自评命中') < 0, "红线命中不推候选动作");

    // 建议口径专项（真实 DOM）
    ok(c8.indexOf('生活化建议（自评命中 · 仅供参考）') >= 0, "标题真实渲染『生活化建议』");
    ok(c8.indexOf('以上均为生活化建议，仅供参考。') >= 0, "尾注真实渲染『生活化建议』");
    ok(c8.indexOf('<th>可做的事</th>') >= 0, "表头『可做的事』保持不动");
    ok(c8.indexOf('候选动作（自评命中') < 0, "旧标题『候选动作』已消失");

    console.log('==== C8 DOM RESULT PASS=' + P + ' FAIL=' + F + ' ====');
  } finally { try { chrome.kill() } catch (e) {} ws.close(); }
  process.exit(F === 0 ? 0 : 1);
})().catch(e => { console.error('DOM ERROR', e); process.exit(1) });
