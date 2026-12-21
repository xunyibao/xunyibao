/* 行为桩：验证 consE(id) 优先取 #consAcctBody 内可见元素，否则回退全局 getElementById */
const fs = require("fs");
const SRC = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_newcloud\\public\\index.html";
const s = fs.readFileSync(SRC, "utf8");
const i = s.indexOf("function consE(id)");
const j = s.indexOf("/*FHES_ADV_OTP_DUP_FIX_V1*/", i);
const consESrc = s.slice(i, j);

let P = 0, F = 0;
const ok = (n, c) => { c ? (P++, console.log("PASS", n)) : (F++, console.log("FAIL", n)); };
console.log("CONS_E_SRC", consESrc);

function makeDoc(bodyHasEl, globalEl) {
  const bodyEl = { tag: "bodyEl", id: "consPhone" };
  const gEl = globalEl || { tag: "global", id: "consPhone" };
  return {
    body: bodyHasEl ? bodyEl : null,
    getElementById(id) {
      if (id === "consAcctBody") return bodyHasEl ? { querySelector(sel) { return sel === "#consPhone" ? bodyEl : null; } } : null;
      return gEl;
    }
  };
}
function run(doc) {
  return new Function("document", consESrc + "\nreturn consE;")(doc);
}

// 1) #consAcctBody 存在且含目标 → 返回其内元素（可见框）
{
  const doc = makeDoc(true, { tag: "global" });
  const e = run(doc)("consPhone");
  ok("consE 优先取 consAcctBody 内可见元素", e && e.tag === "bodyEl");
}
// 2) #consAcctBody 不存在 → 回退全局（遮罩登录场景）
{
  const doc = makeDoc(false, { tag: "global" });
  const e = run(doc)("consPhone");
  ok("consE 无 consAcctBody 时回退全局", e && e.tag === "global");
}
// 3) #consAcctBody 存在但不含目标 → 回退全局
{
  const doc = makeDoc(true, { tag: "global" });
  doc.getElementById = function (id) {
    if (id === "consAcctBody") return { querySelector() { return null; } };
    return { tag: "global" };
  };
  const e = run(doc)("consCode");
  ok("consE body 内无目标时回退全局", e && e.tag === "global");
}
// 变异反证：旧式 getElementById 在重复 ID 场景只会命中全局第一个（隐藏遮罩）
{
  const doc = makeDoc(true, { tag: "global-hidden-overlay" });
  const e = doc.getElementById("consPhone");
  ok("变异反证: 旧 getElementById 命中隐藏全局框", e.tag === "global-hidden-overlay");
}

console.log("\nRESULT " + P + " PASS / " + F + " FAIL");
process.exit(F ? 1 : 0);
