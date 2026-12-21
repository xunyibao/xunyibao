/* 行为桩：真实函数体执行，验证幂等 guard —— 值未变不写，值变化仍写 */
const fs = require("fs");
const SRC = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const s = fs.readFileSync(SRC, "utf8");

function extract(name){
  const i = s.indexOf("function " + name + "()");
  if (i < 0) throw new Error("NOT FOUND " + name);
  const j = s.indexOf("}", i) + 1;
  return s.slice(i, j);
}
const chatSrc = extract("syncChat");
const panelSrc = extract("syncPanel");

let P=0,F=0;
const ok=(n,c)=>{ c?(P++,console.log("PASS",n)):(F++,console.log("FAIL",n)); };

function makeCtx(cfg){
  // 构造最小 DOM 桩：记录每次写操作
  const writes = [];
  function el(init){
    return {
      _text: init.text||"", _disp: init.disp||"none",
      get textContent(){return this._text},
      set textContent(v){writes.push(["text",v]);this._text=v},
      get style(){const self=this;return{
        get display(){return self._disp},
        set display(v){writes.push(["display",v]);self._disp=v}
      }}
    };
  }
  const q = el({text:cfg.qText, disp:cfg.qDisp});
  const src = el({text:cfg.srcText, disp:cfg.srcDisp});
  const D = { getElementById(id){
    if(id===cfg.qId) return q;
    if(id==="notifBadge") return src;
    if(id===cfg.btnId) return {};  // b 只需存在
    return null;
  }};
  const fn = new Function("D", chatSrc + "\n" + panelSrc + "\nreturn {syncChat:syncChat,syncPanel:syncPanel}")(D);
  return { fn, q, src, writes };
}

// 1) syncChat: 值未变（q 已等于 src）→ 不写
{
  const c = makeCtx({qId:"chNotifyEntryBadge",btnId:"chNotifyEntryBtn",
    qText:"3",qDisp:"inline-block",srcText:"3",srcDisp:"inline-block"});
  c.fn.syncChat();
  ok("chat 值未变时不产生写操作", c.writes.length===0);
  ok("chat 幂等后 textContent 保持", c.q.textContent==="3");
  ok("chat 幂等后 display 保持", c.q.style.display==="inline-block");
}
// 2) syncChat: 值变化 → 仍写
{
  const c = makeCtx({qId:"chNotifyEntryBadge",btnId:"chNotifyEntryBtn",
    qText:"0",qDisp:"none",srcText:"5",srcDisp:"inline-block"});
  c.fn.syncChat();
  ok("chat 值变化时写入 textContent", c.writes.some(w=>w[0]==="text"&&w[1]==="5"));
  ok("chat 值变化时写入 display", c.writes.some(w=>w[0]==="display"&&w[1]==="inline-block"));
  ok("chat 值变化共 2 次写", c.writes.length===2);
}
// 3) syncChat: 变为 0/隐藏 → 仍写
{
  const c = makeCtx({qId:"chNotifyEntryBadge",btnId:"chNotifyEntryBtn",
    qText:"9",qDisp:"inline-block",srcText:"",srcDisp:"none"});
  c.fn.syncChat();
  ok("chat 归零时写空 text（与原逻辑一致）", c.writes.some(w=>w[0]==="text"&&w[1]===""));
  ok("chat 隐藏时写 display=none", c.writes.some(w=>w[0]==="display"&&w[1]==="none"));
}
// 4) syncPanel: 值未变 → 不写
{
  const c = makeCtx({qId:"v20PanelBadge",btnId:"v20PanelBell",
    qText:"2",qDisp:"inline-block",srcText:"2",srcDisp:"inline-block"});
  c.fn.syncPanel();
  ok("panel 值未变时不产生写操作", c.writes.length===0);
}
// 5) syncPanel: 值变化 → 仍写
{
  const c = makeCtx({qId:"v20PanelBadge",btnId:"v20PanelBell",
    qText:"0",qDisp:"none",srcText:"7",srcDisp:"inline-block"});
  c.fn.syncPanel();
  ok("panel 值变化时写入 textContent", c.writes.some(w=>w[0]==="text"&&w[1]==="7"));
  ok("panel 值变化时写入 display", c.writes.some(w=>w[0]==="display"&&w[1]==="inline-block"));
}
// 变异反证：若 guard 被去掉（旧函数体），值未变也会写
{
  const oldChat = s.slice(0); // 用基线文件对比
  const base = fs.readFileSync("C:\\Users\\24826\\WorkBuddy\\2026-12-05-22-34-25\\.mobile_jitter_baseline_20261221\\index.html","utf8");
  const i = base.indexOf("function syncChat()");
  const j = base.indexOf("}",i)+1;
  const oldSrc = base.slice(i,j);
  const c = makeCtx({qId:"chNotifyEntryBadge",btnId:"chNotifyEntryBtn",
    qText:"3",qDisp:"inline-block",srcText:"3",srcDisp:"inline-block"});
  const fn = new Function("D", oldSrc + "\nreturn syncChat")(c.fn ? c : c); // rebuild below
  // 直接用桩上下文执行旧函数
  const D = c.fn ? null : null;
  // 重新构造
  const writes=[];
  const mk=init=>({_t:init.text||"",_d:init.disp||"none",
    get textContent(){return this._t},set textContent(v){writes.push(v);this._t=v},
    get style(){const sf=this;return{get display(){return sf._d},set display(v){writes.push(v);sf._d=v}}}});
  const q=mk({text:"3",disp:"inline-block"}), src=mk({text:"3",disp:"inline-block"});
  const DD={getElementById(id){if(id==="chNotifyEntryBadge")return q;if(id==="notifBadge")return src;if(id==="chNotifyEntryBtn")return{};return null}};
  new Function("D", oldSrc+"\nsyncChat()")(DD);
  ok("变异反证: 旧函数值未变仍写2次", writes.length===2);
}

console.log("\nRESULT "+P+" PASS / "+F+" FAIL");
process.exit(F?1:0);
