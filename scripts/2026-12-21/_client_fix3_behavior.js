/* CLI 三处交互修复行为桩：真实函数体 + 三态/两态/弹层/禁词/防御/变异反证 */
const fs = require("fs");
const vm = require("vm");
const SRC = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const src = fs.readFileSync(SRC, "utf8");
let P = 0, F = 0;
function ok(n, c) { c ? (P++, console.log("PASS", n)) : (F++, console.log("FAIL", n)); }

function extract(name) {
  const sig = "function " + name + "(";
  const i = src.indexOf(sig);
  if (i < 0) throw new Error("fn not found: " + name);
  const j = src.indexOf("{", i);
  let depth = 0, str = null, esc = false;
  for (let k = j; k < src.length; k++) {
    const ch = src[k];
    if (str) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === str) str = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") { str = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) return src.slice(i, k + 1); }
  }
  throw new Error("unbalanced: " + name);
}
const FN = { bind: extract("chSvcBindCard"), audit: extract("chAuditHtml"), how: extract("chHowToOpen") };

function ctxFor(st) {
  const calls = [];
  const c = {
    curUser: () => st.user,
    qtAcctState: () => st.acct,
    chSvcEsc: x => String(x == null ? "" : x),
    load: k => st.store[k],
    KEYS: { syncSubmitted: "sub", syncPublished: "pub", syncOpinion: "op" },
    modal: h => { c._modal = h; return "MODAL"; },
    closeModal: () => calls.push("closeModal"),
    switchTab: t => calls.push("switchTab:" + t),
    chPanelClose: () => calls.push("chPanelClose"),
    showLastResult: () => calls.push("showLastResult"),
    openMineBooks: () => calls.push("openMineBooks"),
    openArchivesModal: () => calls.push("openArchivesModal"),
    setTimeout: () => 0,
    Date, String, Number, Object, Math, JSON,
    document: { getElementById: () => null },
    _calls: calls,
  };
  vm.createContext(c);
  vm.runInContext(Object.values(FN).join("\n"), c);
  return c;
}
const run = (c, fn) => vm.runInContext(fn + "()", c);

/* ---- 绑定卡两态 ---- */
let c = ctxFor({ user: null, acct: { boundId: "", boundCode: "" }, store: {} });
let h = run(c, "chSvcBindCard");
ok("未绑定态文案", h.includes("◌ 未绑定") && h.includes("绑定顾问"));
ok("未绑定态按钮走既有弹层", /onclick="qtAcctToggle\(\)">绑定顾问/.test(h));
ok("未绑定态无换绑按钮", !h.includes("换绑顾问"));

c = ctxFor({ user: null, acct: { boundId: "ADV-778", boundCode: "ABC123" }, store: {} });
h = run(c, "chSvcBindCard");
ok("云端已绑定态", h.includes("● 已绑定") && h.includes("ABC123") && h.includes("ADV-778"));
ok("已绑定态换绑按钮", /onclick="qtAcctToggle\(\)">换绑顾问/.test(h));

c = ctxFor({ user: { boundId: "", boundCode: "LOCAL9" }, acct: null, store: {} });
h = run(c, "chSvcBindCard");
ok("本地回退兼容", h.includes("● 已绑定") && h.includes("LOCAL9"));

/* ---- 顾问审核三态 ---- */
const base = { user: null, acct: { boundId: "", boundCode: "" } };
c = ctxFor(Object.assign({}, base, { store: { pub: { opinion: "ok" } } }));
h = run(c, "chAuditHtml");
ok("审核态·顾问已发布", h.includes("顾问已发布审核意见") && h.includes("● 已反馈"));

c = ctxFor(Object.assign({}, base, { store: { sub: { time: 1766400000000 } } }));
h = run(c, "chAuditHtml");
ok("审核态·已提交等待", h.includes("已提交，等待顾问审核") && h.includes("◐ 审核中") && h.includes("提交时间"));

c = ctxFor(Object.assign({}, base, { store: {} }));
h = run(c, "chAuditHtml");
ok("审核态·尚未提交", h.includes("尚未提交自查给顾问") && h.includes("◌ 未提交"));
ok("审核面板含绑定卡", h.includes("绑定顾问") && h.includes("qtAcctToggle()"));
ok("审核面板三个操作", h.includes("查看顾问意见") && h.includes("我的预约") && h.includes("历史存档"));

c = ctxFor(Object.assign({}, base, { store: null }));
h = run(c, "chAuditHtml");
ok("审核面板依赖异常降级", h.includes("暂无可读取的审核状态"));

/* ---- 如何开通弹层 ---- */
c = ctxFor({ user: null, acct: {}, store: {} });
const r = run(c, "chHowToOpen");
h = c._modal || "";
ok("弹层被调起", r === "MODAL" && h.length > 400);
ok("四步说明齐全", ["1. 在能量站", "2. 按顾问指引", "3. 凭订单号", "4. 开通后"].every(x => h.includes(x)));
ok("去核销按钮+跳转 products", h.includes("去核销产品码") && h.includes("switchTab('products')") && h.includes("actPurchaseCard"));
ok("合规声明在", h.includes("非诊断、非医疗建议") && h.includes("外部收款 + 产品码核销"));
const banned = ["¥", "￥", "疗效", "治愈", "处方", "保证", "包治"];
ok("禁词零命中", banned.every(w => !h.includes(w)));
ok("标记在弹层", h.includes("FHES_CLIENT_FIX3_V1"));

/* ---- 弹层依赖异常降级 ---- */
{
  const c2 = ctxFor({ user: null, acct: {}, store: {} });
  vm.runInContext("modal=function(){throw new Error('x')}", c2);
  const r2 = run(c2, "chHowToOpen");
  ok("弹层依赖异常降级", r2 === "");
}

/* ---- 变异反证 ---- */
{
  const bad = FN.bind.replace(/onclick="qtAcctToggle\(\)">绑定顾问/, 'onclick="void(0)">绑定顾问');
  const c3 = { curUser: () => null, qtAcctState: () => ({ boundId: "", boundCode: "" }), chSvcEsc: x => String(x), _calls: [] };
  vm.createContext(c3);
  vm.runInContext(bad, c3);
  const h3 = vm.runInContext("chSvcBindCard()", c3);
  ok("变异体被断言捕获（绑定按钮坏）", !/onclick="qtAcctToggle\(\)">绑定顾问/.test(h3));
}
{
  const bad = FN.audit.replace("顾问已发布审核意见", "变异文本");
  const c4 = { load: k => "pub" === k ? {} : null, KEYS: { syncSubmitted: "sub", syncPublished: "pub", syncOpinion: "op" },
    curUser: () => null, qtAcctState: () => ({ boundId: "", boundCode: "" }), chSvcEsc: x => String(x), Date };
  vm.createContext(c4);
  vm.runInContext(bad, c4);
  const h4 = vm.runInContext("chAuditHtml()", c4);
  ok("变异体被断言捕获（审核文案坏）", !h4.includes("顾问已发布审核意见"));
}

console.log("\nRESULT " + P + " PASS / " + F + " FAIL");
process.exit(F ? 1 : 0);
