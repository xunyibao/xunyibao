/* 行为桩：真实函数体执行
   1) 新 tick() 不再 clearInterval —— 持续运行
   2) 幂等 guard 未退化 —— 值未变不写、值变化仍写
   3) 变异反证 —— 旧 tick 的 60 次上限能被断言捕获 */
const fs = require("fs");
const SRC = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const BASE = "C:\\Users\\24826\\WorkBuddy\\2026-12-05-22-34-25\\.badge_sync_persist_baseline_20261221\\index.html";
const s = fs.readFileSync(SRC, "utf8");
const base = fs.readFileSync(BASE, "utf8");

let P = 0, F = 0;
const ok = (n, c) => { c ? (P++, console.log("PASS", n)) : (F++, console.log("FAIL", n)); };

// 角标同步器的 tick 是唯一锚点，直接用精确字节定位（全文还有其他 IIFE 的 tick）
const NEW_TICK_ANCHOR = "function tick(){top();chat();panel();syncChat();syncPanel()}";
const OLD_TICK_ANCHOR = "function tick(){tries++;top();chat();panel();syncChat();syncPanel();if(tries>60)clearInterval(t)}";
if (s.split(NEW_TICK_ANCHOR).length !== 2) throw new Error("NEW tick anchor not unique");
if (base.split(OLD_TICK_ANCHOR).length !== 2) throw new Error("OLD tick anchor not unique");
const newTick = NEW_TICK_ANCHOR;
const oldTick = OLD_TICK_ANCHOR;

console.log("NEW_TICK", newTick);
console.log("OLD_TICK", oldTick);

// === 1) 新 tick 持续运行：调用 100 次，五个子函数各 100 次，clearInterval 0 次 ===
{
  let ciCalls = 0;
  const cnt = { top: 0, chat: 0, panel: 0, syncChat: 0, syncPanel: 0 };
  const fn = new Function("clearInterval", "top", "chat", "panel", "syncChat", "syncPanel",
    newTick + "\nreturn tick;")(
    () => { ciCalls++; },
    () => cnt.top++, () => cnt.chat++, () => cnt.panel++,
    () => cnt.syncChat++, () => cnt.syncPanel++
  );
  for (let i = 0; i < 100; i++) fn();
  ok("新 tick 调用100次 clearInterval=0（不再停摆）", ciCalls === 0);
  ok("新 tick 每次都跑 syncChat（持续跟随）", cnt.syncChat === 100);
  ok("新 tick 每次都跑 syncPanel（持续跟随）", cnt.syncPanel === 100);
  ok("新 tick 装饰类仍幂等可调", cnt.top === 100 && cnt.chat === 100 && cnt.panel === 100);
  ok("新 tick 无 tries 递增残留", newTick.indexOf("tries") < 0);
}

// === 2) 变异反证：旧 tick 在 tries>60 时会 clearInterval ===
{
  let ciCalls = 0;
  const noop = () => {};
  const fn = new Function("clearInterval", "top", "chat", "panel", "syncChat", "syncPanel",
    "var tries=0,t=1;" + oldTick + "\nreturn tick;")(
    () => { ciCalls++; }, noop, noop, noop, noop, noop
  );
  for (let i = 0; i < 61; i++) fn();
  ok("变异反证: 旧 tick 第61次触发 clearInterval", ciCalls === 1);
  ok("变异反证: 旧 tick 前60次不触发", (function () {
    let c2 = 0;
    const f2 = new Function("clearInterval", "top", "chat", "panel", "syncChat", "syncPanel",
      "var tries=0,t=1;" + oldTick + "\nreturn tick;")(
      () => { c2++; }, noop, noop, noop, noop, noop
    );
    for (let i = 0; i < 60; i++) f2();
    return c2 === 0;
  })());
}

// === 3) 幂等 guard 未退化（本修复依赖前提）===
function extract(name) {
  const i = s.indexOf("function " + name + "()");
  const j = s.indexOf("}", i) + 1;
  return s.slice(i, j);
}
const chatSrc = extract("syncChat"), panelSrc = extract("syncPanel");
function makeCtx(cfg) {
  const writes = [];
  function el(init) {
    return {
      _text: init.text || "", _disp: init.disp || "none",
      get textContent() { return this._text },
      set textContent(v) { writes.push(["text", v]); this._text = v },
      get style() { const self = this; return {
        get display() { return self._disp },
        set display(v) { writes.push(["display", v]); self._disp = v }
      }}
    };
  }
  const q = el({ text: cfg.qText, disp: cfg.qDisp });
  const src = el({ text: cfg.srcText, disp: cfg.srcDisp });
  const D = { getElementById(id) {
    if (id === cfg.qId) return q;
    if (id === "notifBadge") return src;
    if (id === cfg.btnId) return {};
    return null;
  }};
  const fn = new Function("D", chatSrc + "\n" + panelSrc + "\nreturn {syncChat:syncChat,syncPanel:syncPanel}")(D);
  return { fn, q, src, writes };
}
{
  const c = makeCtx({ qId: "chNotifyEntryBadge", btnId: "chNotifyEntryBtn",
    qText: "3", qDisp: "inline-block", srcText: "3", srcDisp: "inline-block" });
  c.fn.syncChat();
  ok("幂等: chat 值未变不写", c.writes.length === 0);
}
{
  const c = makeCtx({ qId: "chNotifyEntryBadge", btnId: "chNotifyEntryBtn",
    qText: "0", qDisp: "none", srcText: "5", srcDisp: "inline-block" });
  c.fn.syncChat();
  ok("幂等: chat 值变化仍写", c.writes.some(w => w[0] === "text" && w[1] === "5") && c.writes.length === 2);
}
{
  const c = makeCtx({ qId: "v20PanelBadge", btnId: "v20PanelBell",
    qText: "2", qDisp: "inline-block", srcText: "2", srcDisp: "inline-block" });
  c.fn.syncPanel();
  ok("幂等: panel 值未变不写", c.writes.length === 0);
}
{
  const c = makeCtx({ qId: "v20PanelBadge", btnId: "v20PanelBell",
    qText: "0", qDisp: "none", srcText: "7", srcDisp: "inline-block" });
  c.fn.syncPanel();
  ok("幂等: panel 值变化仍写", c.writes.some(w => w[0] === "text" && w[1] === "7") && c.writes.length === 2);
}

console.log("\nRESULT " + P + " PASS / " + F + " FAIL");
process.exit(F ? 1 : 0);
