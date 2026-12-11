// chatMvpFix smoke：DOM stub 实测关键词直开漏斗 + 链接就地反馈
const fs = require('fs'), vm = require('vm');
const h = fs.readFileSync('E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html', 'utf8');
const js = h.match(/<script id="chatMvpFixScript">([\s\S]*?)<\/script>/)[1];

let pass = 0, fail = 0;
function ck(cond, msg) { if (cond) { pass++ } else { fail++; console.log('  FAIL:', msg) } }

function makeSandbox(opt) {
  opt = opt || {};
  const calls = { fnlOpen: [], prevAsk: 0, mvpAsk: [], render: 0, toast: [], prevGo: [], hide: 0, switchTab: [], storageSet: null };
  const store = Object.assign({}, opt.store || {});
  const inp = { id: 'chv3Inp', value: opt.input || '' };
  const thread = makeEl('chatMvpThread'); thread.className = 'chat-mvp-thread';
  function makeEl(id) {
    return { id: id || '', hidden: false, innerHTML: '', value: '', style: {}, scrollTop: 0, attrs: {}, children: [],
      setAttribute(k, v) { this.attrs[k] = v }, getAttribute(k) { return this.attrs[k] },
      appendChild(c) { this.children.push(c); return c }, insertBefore(c) { return c },
      querySelector() { return { scrollHeight: 100 } }, scrollIntoView() {},
      classList: { add() {}, remove() {} } };
  }
  const document = {
    _els: { chatMvpThread: thread, chv3Inp: inp },
    getElementById(id) { return this._els[id] || null },
    querySelector() { return null }, createElement() { return makeEl('') },
    body: makeEl('body'), head: makeEl('head')
  };
  // 上游函数（模拟 MVP 覆盖态）
  function prevAsk() { calls.prevAsk++; }
  function prevGo() { calls.prevGo.push(Array.from(arguments)); }
  function chatMvpAsk(t) { calls.mvpAsk.push(t); }
  function chatMvpRender() { calls.render++; }
  function chatMvpActsOf(t) {
    const MAP = [['探微', "chatHomeGo('tanwei')", '去探微'], ['问道', "chatHomeGo('wendao')", '去问道']];
    const out = [];
    for (let i = 0; i < MAP.length && out.length < 2; i++) if (String(t||'').indexOf(MAP[i][0]) >= 0) out.push({ label: MAP[i][2], code: MAP[i][1] });
    return out;
  }
  const sb = {
    document, console, Promise, JSON, String, Array, Object, Math, Number, setTimeout: (f) => { try { f() } catch(e){} },
    sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; calls.storageSet = { k, v } } },
    chv3Ask: prevAsk, chatMvpAsk, chatMvpRender, chatMvpActsOf, chatHomeGo: prevGo,
    chFnlMatch: (t) => (/睡不好|情绪|精力|压力|消化/.test(String(t||'')) ? 'S01' : ''),
    chFnlOpen: (sid) => { calls.fnlOpen.push(sid) },
    showToast: (m) => { calls.toast.push(m) },
    chatHomeHide: () => { calls.hide++ }, switchTab: (t) => { calls.switchTab.push(t) }
  };
  sb.window = sb;  // 浏览器语义：window === globalThis
  vm.createContext(sb);
  try { vm.runInContext(js, sb) } catch (e) { console.log('RUN ERR:', e.message) }
  return { sb, calls, store, inp, thread };
}

// === 测试1：关键词命中 → 直开漏斗，不走就地对话，不清空失效 ===
{
  const { sb, calls, inp } = makeSandbox({ input: '睡不好，总是醒' });
  sb.chv3Ask();
  ck(calls.fnlOpen.length === 1 && calls.fnlOpen[0] === 'S01', '关键词命中应 chFnlOpen(S01) 一次');
  ck(calls.mvpAsk.length === 0, '关键词命中不应进就地对话');
  ck(inp.value === '', '命中后输入框应清空');
  ck(calls.prevAsk === 0, 'chFnlOpen 成功时不应回落 prevAsk');
}

// === 测试2：非关键词 → 走就地对话（保持原行为）===
{
  const { sb, calls } = makeSandbox({ input: '我想聊聊最近的状态' });
  sb.chv3Ask();
  ck(calls.mvpAsk.length === 1 && calls.mvpAsk[0] === '我想聊聊最近的状态', '非关键词应进就地对话');
  ck(calls.fnlOpen.length === 0, '非关键词不应开漏斗');
}

// === 测试3：空输入 → toast，不动作 ===
{
  const { sb, calls } = makeSandbox({ input: '' });
  sb.chv3Ask();
  ck(calls.fnlOpen.length === 0 && calls.mvpAsk.length === 0, '空输入不应触发任何功能');
  ck(calls.toast.length === 1, '空输入应 toast 一次');
}

// === 测试4：chFnlOpen 抛错 → 回落 prevAsk ===
{
  const { sb, calls } = makeSandbox({ input: '睡不好' });
  sb.chFnlOpen = () => { throw new Error('boom') };
  sb.chv3Ask();
  ck(calls.prevAsk === 1, 'chFnlOpen 失败应回落 prevAsk');
}

// === 测试5：链接点击 → 就地系统反馈 + 渲染 + toast + 上游跳转 ===
{
  const seed = { fhes_mvp_chat: JSON.stringify([{ role: 'user', text: '聊聊' }, { role: 'a', text: '试试探微', acts: [{ label: '去探微', code: "chatHomeGo('tanwei')" }] }]) };
  const { sb, calls, store } = makeSandbox({ store: seed });
  sb.chatHomeGo('tanwei');
  const arr = JSON.parse(store.fhes_mvp_chat);
  const sysMsgs = arr.filter(m => m.role === 'sys' && String(m.text).indexOf('已为你打开') >= 0);
  ck(sysMsgs.length === 1, '链接点击应就地追加1条系统反馈');
  ck(sysMsgs[0].text.indexOf('探微') >= 0, '反馈文案应含目标名探微');
  ck(sysMsgs[0].text.indexOf('点右下角「返回对话」') >= 0, '反馈文案应含返回提示');
  ck(calls.render >= 1, '链接点击应触发就地渲染');
  ck(calls.toast.length === 1 && calls.toast[0].indexOf('进入测评') >= 0, '链接点击应 toast 提示');
  ck(calls.prevGo.length === 1 && calls.prevGo[0][0] === 'tanwei', '链接点击应调用上游跳转 chatHomeGo');
}

// === 测试6：链接点击上游缺失 → 兜底 hide+switchTab ===
{
  const { sb, calls } = makeSandbox({});
  sb.chatHomeGo = undefined;  // 移除上游
  // 重新执行块以捕获 _prevGo=undefined 的场景
  vm.runInContext(js, sb);
  sb.chatHomeGo('products');
  ck(calls.hide >= 1, '上游缺失应兜底 chatHomeHide');
  ck(calls.switchTab.indexOf('products') >= 0, '上游缺失应兜底 switchTab(products)');
}

// === 测试7：actsOf 文案追加（测评），且幂等不重复 ===
{
  const { sb } = makeSandbox({});
  const acts = sb.chatMvpActsOf('建议去探微看看');
  ck(acts.length === 1 && acts[0].label.indexOf('测评') >= 0, '按钮文案应追加（测评）');
  const acts2 = sb.chatMvpActsOf('建议去探微看看');
  ck(acts2[0].label.indexOf('（测评）（测评）') < 0, '重复调用不应叠加文案');
}

// === 测试8：验证钩子存在 ===
{
  const { sb } = makeSandbox({});
  ck(sb.__CHAT_MVP_FIX__ && sb.__CHAT_MVP_FIX__.ask && sb.__CHAT_MVP_FIX__.go, '验证钩子应齐全');
}

console.log(`smoke: ${pass}/${pass+fail} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
