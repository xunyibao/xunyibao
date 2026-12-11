/* DOM stub 冒烟：把 chatReconnectScript 块抽出来在 sandbox 跑，验证五类失败路径 + 成功链 + 幂等 */
const fs = require('fs');
const vm = require('vm');

const P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const html = fs.readFileSync(P, 'utf8');
const mm = html.match(/<script id="chatReconnectScript">([\s\S]*?)<\/script>/);
if (!mm) { console.log('FAIL block missing'); process.exit(1); }
const CODE = mm[1];

let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; } else { fail++; console.log('FAIL: ' + name); } }

// ---- 构造 sandbox ----
function makeEnv(opts) {
  opts = opts || {};
  const store = {};
  const sessionStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  };
  const timers = [];
  const els = {};
  function el(id) {
    if (!els[id]) els[id] = { id, value: '', style: {}, focus() { this._focused = true; } };
    return els[id];
  }
  const win = {
    sessionStorage,
    _msgs: [],
    showToast: () => {},
    chatMvpRender: () => {},
    fhesAiUserToken: () => Promise.resolve(opts.token === undefined ? 'tok123' : opts.token),
    switchAuthTab: t => { win._authTab = t; },
    authSmsMsg: m => { win._authMsg = m; },
    curUser: () => ({ phone: '13800138000' }),
    getUsers: () => [{ phone: '13800138000' }],
    addEventListener: (ev, fn) => { win['_on_' + ev] = fn; },
    chOpenRelogin: undefined,
    chReplayLast: undefined,
    chReconnectManual: undefined,
    chatMvpAsk: undefined,
    authAfterLogin: function () { win._afterCalled = true; },
    _authOverlayShown: false,
    _authAfterResult: 'orig',
  };
  els['authOverlay'] = el('authOverlay');
  els['smsPhone'] = el('smsPhone');
  els['chatMvpThread'] = el('chatMvpThread');
  const sandbox = {
    window: win,
    navigator: { onLine: opts.onLine === undefined ? true : opts.onLine },
    document: { getElementById: id => els[id] || null },
    sessionStorage,
    Promise, JSON, String, Array, Object, RegExp, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {}, console
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(CODE, sandbox);
  // 预置一条用户消息，作为"原话"
  win._msgs = [{ role: 'user', text: opts.origin || '睡不好' }];
  store['fhes_mvp_chat'] = JSON.stringify(win._msgs);
  // 重绑 render 以记录 push 结果
  win.chatMvpRender = () => {};
  function msgs() { try { return JSON.parse(store['fhes_mvp_chat'] || '[]'); } catch (e) { return []; } }
  function lastSys() { const a = msgs(); for (let i = a.length - 1; i >= 0; i--) if (a[i].role === 'a') return a[i]; return null; }
  return { win, sandbox, store, timers, els, msgs, lastSys };
}

function runAsk(env, d) {
  // stub fhesAgentRun -> 返回给定的 d（Promise）
  env.win.fhesAgentRun = () => Promise.resolve(d);
  env.win.chatMvpAsk(env.origin || '睡不好');
}

(async () => {
  // ---- 1. C5 配置错误：不重连，文案 C5，稍后重试 ----
  {
    const e = makeEnv({ origin: '睡不好' });
    runAsk(e, { unavailable: true, text: 'access_denied: the request origin is not allowed for this client' });
    await Promise.resolve(); await Promise.resolve();
    const l = e.lastSys();
    ok('C5 copy', l && l.text === '服务暂时不可用，这不是你的网络问题。可稍后再试或联系顾问。');
    ok('C5 no toast reconnect (no C1)', !e.msgs().some(m => m.text === '连接中断，正在自动重连…'));
    ok('C5 btn', l && l.acts && l.acts[0].label === '稍后重试');
    ok('C5 no login popup', e.els['authOverlay'].style.display !== 'flex');
  }

  // ---- 2. C2 断网：文案 C2 + 立即重连 + online 监听 ----
  {
    const e = makeEnv({ origin: '心累', onLine: false });
    runAsk(e, { unavailable: true, text: '网络异常，请稍后重试' });
    await Promise.resolve(); await Promise.resolve();
    const l = e.lastSys();
    ok('C2 copy', l && l.text === '网络已断开。联网后会自动继续，也可以现在手动重连。');
    ok('C2 btn', l && l.acts && l.acts[0].label === '立即重连');
    ok('C2 online listener', typeof e.win._on_online === 'function');
  }

  // ---- 3. C3 会话失效：C1 loading -> 静默重连 -> 2次耗尽 -> C4 + 自动弹窗 ----
  {
    const e = makeEnv({ origin: '查报告', token: '' });
    runAsk(e, { unavailable: true, text: '会话已失效，请重新登录后再试' });
    await Promise.resolve(); await Promise.resolve();
    const ms = e.msgs();
    ok('C1 loading present', ms.some(m => m.text === '连接中断，正在自动重连…'));
    ok('silent timer1 scheduled', e.timers.length === 1 && e.timers[0].ms === 1000);
    // 触发第 1 次静默（token 持续为空 -> 排第 2 次 3000ms）
    e.timers[0].fn(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    ok('silent timer2 scheduled', e.timers.length === 2 && e.timers[1].ms === 3000);
    // 触发第 2 次静默（耗尽 -> C4 + 弹窗）
    e.timers[1].fn(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    const l = e.lastSys();
    ok('C4 copy after exhaust', l && l.text === '没能自动连上。请验证手机号后继续，验证完会回到这段对话。');
    ok('C4 auto popup', e.els['authOverlay'].style.display === 'flex');
    ok('C4 sms tab', e.win._authTab === 'sms');
    ok('C4 prefill phone', e.els['smsPhone'].value === '13800138000');
    const ft = e.timers.find(t => t.ms === 60);
    if (ft) ft.fn();
    ok('C4 focus phone', e.els['smsPhone']._focused === true);
    ok('C4 no smsCode autofill', !e.els['smsCode']);
    ok('C4 hint', e.win._authMsg === '验证后将自动回到刚才的对话');
  }

  // ---- 4. 静默重连成功：token 恢复 -> 重放原话（无感） ----
  {
    let n = 0;
    const e = makeEnv({ origin: '睡不好', token: 'tok-ok' });
    const origAsk = e.win.chatMvpAsk;
    e.win.chatMvpAsk = function (t) { n++; if (n > 1) { e.win._replayed = t; } else origAsk(t); };
    runAsk(e, { unavailable: true, text: '会话已失效，请重新登录后再试' });
    await Promise.resolve(); await Promise.resolve();
    e.timers[0].fn(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    ok('replay triggered', e.win._replayed === '睡不好');
    ok('no popup on success', e.els['authOverlay'].style.display !== 'flex');
  }

  // ---- 5. B 空返回：B 文案 + 重新问一次 ----
  {
    const e = makeEnv({ origin: '随便聊聊' });
    runAsk(e, { text: '' });
    await Promise.resolve(); await Promise.resolve();
    const l = e.lastSys();
    ok('B copy', l && l.text === '这次没得到有用的回复。你可以换个说法，或直接用下面的入口继续：');
    ok('B btn', l && l.acts && l.acts[0].label === '重新问一次');
  }

  // ---- 6. 成功链保留：正常 text -> 原样 push + acts ----
  {
    const e = makeEnv({ origin: '睡不好' });
    runAsk(e, { text: '你可以先试试睡前一小时放下手机。去探微看看睡眠维度。' });
    await Promise.resolve(); await Promise.resolve();
    const l = e.lastSys();
    ok('success text kept', l && l.text.indexOf('睡前一小时') >= 0);
    ok('no fallback on success', l && l.text.indexOf('我还在学') < 0);
  }

  // ---- 7. 验证后重放：authAfterLogin 被调用 -> pending 清除 + 延迟重放 ----
  {
    const e = makeEnv({ origin: '查报告' });
    e.store['fhes_reconnect_pending'] = '查报告';
    const before = e.msgs().length;
    e.win.authAfterLogin();
    ok('after login chained', e.win._afterCalled === true);
    ok('pending cleared', !e.store['fhes_reconnect_pending']);
    // 延迟 900ms 的 setTimeout 未立即执行（sandbox stub 只收集）
    ok('replay scheduled after verify', e.timers.some(t => t.ms === 900));
  }

  // ---- 8. classify 直接验证 ----
  {
    const e = makeEnv({});
    const c = e.sandbox.window.__CHAT_RECONNECT__;
    ok('marker present', !!c && c.maxSilent === 2);
  }

  console.log('SMOKE: ' + pass + '/' + (pass + fail) + (fail ? ' FAIL=' + fail : ' ALL OK'));
  process.exit(fail ? 1 : 0);
})().catch(err => { console.log('SMOKE ERROR: ' + (err && err.stack || err)); process.exit(1); });
