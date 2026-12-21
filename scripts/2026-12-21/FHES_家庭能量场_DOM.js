/* 真 DOM 验收：家庭能量场专属页（含失效入口修复与基线变异反证） */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const BASE = "C:\\Users\\24826\\WorkBuddy\\2026-12-05-22-34-25\\.family_field_baseline_20261221\\index.html";
const PORT = 9396;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "famfield-"));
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
  let P = 0, F = 0; const ok = (c, m) => { if (c) P++; else { F++; console.error("FAIL:", m) } };
  const url = f => "file:///" + f.replace(/\\/g, "/");
  const STUB = `(function(){
    window.__famFixture={id:'FG-TEST',group:{name:'测试家庭',sessions:{used:0,total:6}},members:[
      {id:'me',name:'我',relation:'本人',uid:'U1',cloudUid:'U1',phone:'13800000000'},
      {id:'spouse',name:'家人B',relation:'伴侣',uid:'U2',cloudUid:'U2',phone:'13900000000'}]};
    window.famData=function(){return window.__famFixture};
    window.famIndexDetail=function(){return {idx:72,n:1,total:2,rows:[{mid:'me',name:'我',score:72}],pending:[{mid:'spouse',name:'家人B'}],shells:[],weightSource:'estimated',keyPerson:null}};
    window.__fhesFamMyUid='U1';
    window.fhesAuth=function(){return {getSession:function(){return Promise.resolve({data:{session:{user:{id:'U1',phone:'13800000000'}}}})}}};
    window.fhesFidRelayEnsureFamily=function(fid){window.__ensured=fid};
    window.apiGet=function(p){
      window.__lastGet=p;
      if(p.indexOf('/api/fid/energy/views')===0)return Promise.resolve({ok:1,views:[
        {viewId:'v1',fromUid:'U2',toUid:'U1',toMid:'me',body:'我看到你最近睡得稳一些',kind:'impression',visibility:'to_only',familyVisible:false,createdAt:Date.now(),ack:{}},
        {viewId:'v2',fromUid:'U1',toUid:'U2',toMid:'spouse',body:'一起把作息调稳',kind:'pending_conclusion',visibility:'family',familyVisible:false,createdAt:Date.now(),ack:{}}]});
      if(p.indexOf('/api/fid/energy/signals')===0)return Promise.resolve({ok:1,signals:[
        {signalId:'s1',subjectUid:'U2',subjectMid:'spouse',severity:'attention',title:'情绪持续低落',detail:'连续两周记录偏低',createdAt:Date.now(),ack:{},createdBy:'U1'}]});
      return Promise.resolve({ok:1,events:[]});
    };
    window.apiPost=function(p,d){window.__lastPost={path:p,data:d};return Promise.resolve({ok:1})};
    try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'U1',name:'我',phone:'13800000000'}]));
        localStorage.setItem('wb_fhes_session',JSON.stringify('U1'))}catch(e){}
  })()`;

  try {
    await send("Page.navigate", { url: url(FIXED) }); await sleep(3500);
    await g(STUB);
    await g("chV2Render()"); await sleep(120);
    const card = await g("document.getElementById('chSvScores').textContent");
    ok(card.indexOf('72 分') >= 0 && card.indexOf('进入家庭能量场') >= 0, "home card shows real family index");
    ok(card.indexOf('需家庭成员各自完成测评后聚合') < 0, "home card no longer static placeholder");

    ok(await g("chatHomeFamilyTest.toString().indexOf('l3Family')<0") === true, "invite entry no longer calls undefined l3Family");
    ok(await g("chatHomeMe.toString().indexOf('l3Self')<0") === true, "tanwei entry no longer calls undefined l3Self");
    ok(await g("typeof CH_PANEL_REG.familyField==='object'") === true, "familyField panel registered");

    await g("chatHomeShow();chatHomeFamilyTest()"); await sleep(600);
    const bodyText = await g("document.getElementById('chPanelBody').textContent");
    for (const t of ["家庭总览","成员矩阵","我看 TA","给我的","重要关注信号","邀请与授权"])
      ok(bodyText.indexOf(t) >= 0, "section present: " + t);
    ok(bodyText.indexOf('内容准备中') < 0, "panel rendered with real content");
    ok(await g("window.__ensured==='FG-TEST'") === true, "relay family ensured on open");
    ok(await g("document.getElementById('chPanelBody').textContent.indexOf('我看到你最近睡得稳一些')>=0") === true, "received view shown");
    ok(await g("document.getElementById('chPanelBody').textContent.indexOf('情绪持续低落')>=0") === true, "attention signal shown");
    ok(await g("window.__fhesFamState.views.length===2 && window.__fhesFamState.signals.length===1") === true, "remote state loaded");

    // 发送留言：默认仅 TA 可见
    await g("document.getElementById('ffBody').value='一起留意睡眠';document.getElementById('ffVis').checked=false;document.querySelector('[data-act=\\\"view-send\\\"]').click()"); await sleep(150);
    ok(await g("window.__lastPost.path==='/api/fid/energy/view' && window.__lastPost.data.visibility==='to_only'") === true, "default visibility to_only");
    await g("document.getElementById('ffBody').value='公开测试';document.getElementById('ffVis').checked=true;document.querySelector('[data-act=\\\"view-send\\\"]').click()"); await sleep(150);
    ok(await g("window.__lastPost.data.visibility==='family'") === true, "family visibility opt-in available");

    // 关注信号与确认
    await g("document.getElementById('ffSigTitle').value='连续熬夜';document.querySelector('[data-act=\\\"signal-send\\\"]').click()"); await sleep(150);
    ok(await g("window.__lastPost.path==='/api/fid/energy/signal' && window.__lastPost.data.severity==='watch'") === true, "signal post shape correct");
    await g("document.querySelector('[data-act=\\\"ack\\\"]').click()"); await sleep(150);
    ok(await g("window.__lastPost.path==='/api/fid/energy/ack'") === true, "ack endpoint wired");

    // 关闭抽屉回对话首页
    await g("chatHomeHide();chPanelOpen('familyField');chPanelClose()"); await sleep(200);
    ok(await g("getComputedStyle(document.getElementById('chatHome')).display!=='none'") === true, "close panel returns to chat home");

    // 基线变异反证：旧入口隐藏首页且空壳
    await send("Page.navigate", { url: url(BASE) }); await sleep(3500);
    await g(STUB);
    await g("chatHomeHide();chatHomeFamilyTest()"); await sleep(200);
    ok(await g("getComputedStyle(document.getElementById('chatHome')).display==='none'") === true, "baseline mutation caught: blank shell on invite");
    ok(await g("document.getElementById('chSvScores').textContent.indexOf('需家人测评')>=0") === true, "baseline mutation caught: static family card");
  } catch (e) { F++; console.error("EXCEPTION:", e.message); }
  console.log(`RESULT P=${P} F=${F}`);
  ws.close(); chrome.kill("SIGKILL");
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  process.exit(F ? 1 : 0);
})().catch(e => { console.error("FATAL", e); process.exit(2); });
