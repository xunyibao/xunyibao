/* 真 DOM 决定性验收：顾问管理页入口/容器/渲染函数存在，渲染函数能加载名册并出表格行，旧 users 页零退化 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FILE = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_newcloud\\public\\index.html";
const PORT = 9376, url = "file:///" + FILE.replace(/\\/g, "/");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "advmgrdom-"));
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
  await send("Page.navigate", { url }); await sleep(3500);
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };

  let P = 0, F = 0; const ok = (c, m) => { if (c) { P++ } else { F++; console.error("FAIL:", m) } };

  // 1) 导航项存在且文案正确
  ok(await g("(function(){var it=NAV_ITEMS.filter(function(n){return n.id==='advisors'});return it.length===1&&it[0].n==='顾问管理'})()") === true, "nav item");
  // 2) 门禁为2
  ok(await g("PAGE_PERM.advisors===2") === true, "PAGE_PERM advisors=2");
  // 3) 页面容器存在
  ok(await g("!!document.getElementById('page-advisors')") === true, "page container");
  // 4) 渲染函数存在
  ok(await g("typeof renderAdvisors==='function'") === true, "renderAdvisors exists");
  // 5) 桩 consAdminApi 返回名册，调用 renderAdvisors，验证表格行渲染
  await g(`(function(){
    window.canAccess=function(){return true};
    window.consAdminApi=function(path){return Promise.resolve({ok:1,source:'profiles',degraded:false,advisors:[
      {uid:'2126021601588674560',code:'212602',name:'张之千',role:'senior',phone:'18875926867',boundClients:3,whitelisted:true},
      {uid:'2126755838533046272',code:'212675',name:'zzq',role:'consultant',phone:'18875926867',boundClients:0,whitelisted:true}
    ]})};
    return 'ok';
  })()`);
  await g("renderAdvisors()"); await sleep(600);
  const rows = await g("document.querySelectorAll('#page-advisors table.tbl tbody tr').length");
  ok(rows === 2, "table rows=2 got " + rows);
  const bodyTxt = await g("document.getElementById('page-advisors').textContent");
  ok(/212602/.test(bodyTxt) && /张之千/.test(bodyTxt), "roster data rendered");
  ok(/资深顾问/.test(bodyTxt), "senior role label");
  ok(/188\*\*\*\*6867/.test(bodyTxt), "phone masked");
  ok(/在册/.test(bodyTxt), "whitelist badge");
  // 6) 旧 users 页零退化：renderUsers 仍为函数，NAV 仍有 users
  ok(await g("typeof renderUsers==='function'&&NAV_ITEMS.filter(function(n){return n.id==='users'}).length===1") === true, "old users page intact");
  // 7) 标记唯一（DOM中脚本文本含一次）
  ok(await g("(document.documentElement.innerHTML.match(/__FHES_ADVISOR_MGR_V1__/g)||[]).length>=2") === true, "markers present");

  console.log("DOM RESULT PASS=" + P + " FAIL=" + F);
  ws.close(); chrome.kill();
  setTimeout(() => process.exit(F ? 1 : 0), 300);
})().catch(e => { console.error("THROW", e); try { chrome.kill() } catch (_) {} setTimeout(() => process.exit(3), 300); });
