/* 方案A smoke：DOM stub 实测 chReturnHome 运行时行为（window===globalThis 浏览器语义） */
const fs = require('fs');
const vm = require('vm');

const P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const html = fs.readFileSync(P, 'utf8');
const m = html.match(/<script id="chReturnFixScript">([\s\S]*?)<\/script>/);
if (!m) { console.error('FAIL: script block not found'); process.exit(1); }
const code = m[1];

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('  FAIL:', msg); } }

const CLOSE_FNS = ['chPanelClose','fhesAgentClose','closeReportView','closeModal','chQuickClose',
                   'chDeepClose','closeRolePage','closeNotifCenter','closeIdentityPanel','fhesArchiveClose'];

function makeSandbox(opts) {
  opts = opts || {};
  const calls = [];
  const fab = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; calls.push(['fab.onclick', v]); } };
  const sandbox = {
    console,
    document: { getElementById(id) { return (id === 'chReturnFab' && !opts.noFab) ? fab : null; } }
  };
  // 浏览器语义：window 指向全局
  sandbox.window = sandbox;
  CLOSE_FNS.forEach(f => {
    sandbox[f] = function () { calls.push(f); if (opts.throwOn === f) throw new Error('boom'); };
  });
  sandbox.chV2Drawer = function (v) { calls.push('chV2Drawer(' + v + ')'); };
  sandbox.chatHomeShow = function () { calls.push('chatHomeShow'); };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return { calls, fab, sandbox };
}

// 1) 浮标 onclick 被覆盖 + 函数挂载
{
  const { fab, sandbox } = makeSandbox();
  ok(fab.attrs['onclick'] === 'chReturnHome()', '浮标 onclick 被设为 chReturnHome()');
  ok(typeof sandbox.chReturnHome === 'function', 'chReturnHome 挂到全局');
}

// 2) 点击回首页：清场顺序 + 回首页在最后
{
  const { calls, sandbox } = makeSandbox();
  calls.length = 0; // 清掉初始化时的 setAttribute 计数
  sandbox.chReturnHome();
  ok(calls.filter(x => x === 'chatHomeShow').length === 1, '回首页调用恰好1次');
  CLOSE_FNS.forEach(f => ok(calls.includes(f), '清场含 ' + f));
  ok(calls.includes('chV2Drawer(false)'), '侧栏关闭传 false');
  ok(calls[calls.length - 1] === 'chatHomeShow', '回首页在清场之后执行');
  ok(calls.length === CLOSE_FNS.length + 2, '总调用数=' + (CLOSE_FNS.length + 2) + '，实测=' + calls.length);
}

// 3) 清场函数抛错 → try 隔离，后续仍执行
{
  const { calls, sandbox } = makeSandbox({ throwOn: 'chPanelClose' });
  sandbox.chReturnHome();
  ok(calls.includes('fhesAgentClose'), '首项抛错后后续清场仍执行');
  ok(calls[calls.length - 1] === 'chatHomeShow', '首项抛错后仍回首页');
}

// 4) 无浮标 DOM → 函数仍定义且可回首页
{
  const { calls, sandbox } = makeSandbox({ noFab: true });
  ok(typeof sandbox.chReturnHome === 'function', '无浮标 DOM 时函数仍定义');
  sandbox.chReturnHome();
  ok(calls[calls.length - 1] === 'chatHomeShow', '无浮标 DOM 时仍可回首页');
}

// 5) 幂等：重复点击不扩散
{
  const { calls, sandbox } = makeSandbox();
  sandbox.chReturnHome(); sandbox.chReturnHome();
  ok(calls.filter(x => x === 'chatHomeShow').length === 2, '两次点击各回一次首页（幂等无泄漏）');
}

console.log('smoke: ' + pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
