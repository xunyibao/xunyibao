/* 真 DOM 决定性验收：修复后输入可见框手机号 → consAcctSend 读到正确值、提示写可见框 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FILE = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_newcloud\\public\\index.html";
const PORT = 9372, url = "file:///" + FILE.replace(/\\/g, "/");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "advotpfix-"));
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
  await send("Page.navigate", { url }); await sleep(3000);
  const g = async e => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;

  // 布置：遮罩隐藏 + 渲染可见表单 + 桩鉴权记录 sendOtp 收到的手机号
  await send("Runtime.evaluate", { expression: `(function(){
    var ov=document.getElementById('loginOverlay'); if(ov) ov.style.display='none';
    if(typeof window.renderQtest==='function') window.renderQtest();
    window.__sentPhones=[];
    window.fhesCloudCons=function(){return {auth:{
      getSession:function(){return Promise.resolve({data:{}})},
      sendOtp:function(p){window.__sentPhones.push(p.phone);return Promise.resolve({data:{verificationId:'v1',isExistingUser:true}})},
      verifyOtp:function(){return Promise.resolve({data:{user:{id:'ABCDEFGH123'}}})}
    }}};
    return 'OK';
  })()`, returnByValue: true });

  // 输入可见框 → 调用 consAcctSend
  const result = await g(`(function(){
    var body=document.getElementById('consAcctBody');
    var vis=body?body.querySelector('#consPhone'):null;
    if(!vis) return JSON.stringify({error:'NO_VISIBLE'});
    vis.value='18875926867';
    window.consAcctSend();
    return new Promise(function(res){setTimeout(function(){
      var bodyErr=body.querySelector('#consPhoneErr');
      var overlayErr=document.querySelector('#loginOverlay #consPhoneErr');
      var bodyMsg=body.querySelector('#consAcctMsg');
      var overlayMsg=document.querySelector('#loginOverlay #consAcctMsg');
      res(JSON.stringify({
        sentPhones:window.__sentPhones,
        bodyErr:bodyErr?bodyErr.textContent:'NONE',
        overlayErr:overlayErr?overlayErr.textContent:'NONE',
        bodyMsg:bodyMsg?bodyMsg.textContent:'NONE',
        overlayMsg:overlayMsg?overlayMsg.textContent:'NONE',
        visibleValue:vis.value
      }));
    },500); });
  })()`);
  console.log("FIX_RESULT", result);

  const r = JSON.parse(result);
  let P = 0, F = 0; const ok = (n, c) => { c ? (P++, console.log("PASS", n)) : (F++, console.log("FAIL", n)); };
  ok("sendOtp 收到可见框手机号", Array.isArray(r.sentPhones) && r.sentPhones[0] === "18875926867");
  ok("未产生手机号格式错误", !r.bodyErr || r.bodyErr === "");
  ok("成功提示写在可见 consAcctMsg", r.bodyMsg && r.bodyMsg.indexOf("验证码已发送") >= 0);
  ok("提示未误写进隐藏遮罩", !r.overlayMsg || r.overlayMsg === "");
  console.log("RESULT " + P + " PASS / " + F + " FAIL");
  ws.close(); chrome.kill("SIGKILL"); process.exit(F ? 1 : 0);
})().catch(e => { console.error("FAIL", e); try { chrome.kill("SIGKILL"); } catch (_) {} process.exit(1); });
