/* 对话赋能MVP smoke：DOM stub 实测就地对话运行时行为 */
const fs = require('fs'), vm = require('vm');
const P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const html = fs.readFileSync(P, 'utf8');
const js = html.match(/<script id="chatMvpScript">([\s\S]*?)<\/script>/)[1];

let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; } else { fail++; console.log('  FAIL:', m); } }

// ---- DOM / 环境 stub ----
function makeEl(id) {
  return {
    id: id || '', hidden: true, innerHTML: '', value: '', style: {}, scrollTop: 0,
    children: [], attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
    querySelector() { return { scrollHeight: 100 }; },
    scrollIntoView() {}
  };
}
function makeSandbox(opts) {
  opts = opts || {};
  const store = opts.store || {};
  const sessionStorage = {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; }
  };
  const composer = makeEl('composer');
  const threadByRender = {};
  const document = {
    _els: {},
    getElementById(id) {
      // 真实 DOM 语义：不存在的 id 返回 null（聊天输入框需预置）
      return this._els[id] || null;
    },
    querySelector(sel) { if (sel === '.chv3Composer') return composer; return null; },
    createElement() {
      const e = makeEl('');
      // 模拟真实 DOM：设置 id 后可从 document 检索
      Object.defineProperty(e, 'id', {
        get() { return this._id || ''; },
        set(v) { this._id = v; if (v) document._els[v] = this; },
        configurable: true
      });
      return e;
    },
    body: makeEl('body'),
    head: makeEl('head')
  };
  const calls = { aiRun: 0, aiReq: 0, sanitize: 0, fnl: 0, fallbackExec: 0, nav: [] };
  // 让 insertBefore 生效：composer.parentNode
  const parent = makeEl('parent');
  composer.parentNode = parent;
  // 预置首页输入框（真实 DOM 中存在）
  document._els['chv3Inp'] = makeEl('chv3Inp');

  // 原函数（模拟现成实现）
  const origAsk = function () { calls.fnl++; };
  const origExec = function (name) { calls.fallbackExec++; return { ok: false, tool: name, err: 'orig_unknown' }; };

  const sandbox = {
    document, sessionStorage, console,
    Promise, JSON, String, Array, Object, Number, Math, setTimeout: (f) => { /* 不自动跑定时器 */ },
    chv3Ask: origAsk,
    aiSystemMsg: function () { return { role: 'system', content: 'orig' }; },
    fhesAgentExecTool: origExec,
    chFnlMatch: function (t) { return /睡不好|睡|焦虑|胃|累/.test(t) ? 'S01' : ''; },
    fhesAgentRun: function (text, hist) { calls.aiRun++; return Promise.resolve({ text: '我理解你想聊「探微」，可以先看看当下状态。' }); },
    fhesAiRequest: function () { calls.aiReq++; return Promise.resolve({ text: 'fallback answer' }); },
    aiSanitize: function (t) { calls.sanitize++; return t; },
    aiFactsSnapshot: function () { return '进度：探微已完成'; },
    chatHomeGo: function (tab) { calls.nav.push(tab); },
    showToast: function () {},
    FHES_AGENT_TOOLS: [{ name: 'get_path_progress', description: 'orig', parameters: {} }],
    FHES_AGENT_TOOL_LEVEL: { get_path_progress: 'L1' },
    fhesAgentToolsFor: function () { return []; },
    window: null
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js, sandbox);
  return { sandbox, calls, document, composer, store, sessionStorage };
}

(async function () {
  // 1) 就地容器创建 + 插入 composer 之前
  {
    const { sandbox, document, composer } = makeSandbox();
    sandbox.chatMvpRender();
    const el = document.getElementById('chatMvpThread');
    ok(!!el, '就地容器被创建');
    ok(el && el.className === 'chat-mvp-thread', '容器类名正确');
  }

  // 2) 双模：命中关键词走原漏斗（不进对话）
  {
    const { sandbox, calls } = makeSandbox();
    const ta = sandbox.document.getElementById('chv3Inp'); ta.value = '睡不好';
    sandbox.chv3Ask();
    ok(calls.fnl === 1, '命中关键词回落漏斗');
    const arr = JSON.parse(sandbox.sessionStorage.getItem('fhes_mvp_chat') || '[]');
    ok(arr.length === 0, '命中关键词不写入就地对话');
  }

  // 3) 双模：未命中关键词进就地对话，产出问答
  {
    const { sandbox, calls } = makeSandbox();
    const ta = sandbox.document.getElementById('chv3Inp'); ta.value = '最近总想聊聊状态';
    sandbox.chv3Ask();
    await Promise.resolve(); await Promise.resolve();
    const arr = JSON.parse(sandbox.sessionStorage.getItem('fhes_mvp_chat') || '[]');
    ok(arr.length >= 2, '未命中进就地对话(至少user+assistant)');
    ok(arr[0].role === 'user' && arr[0].text === '最近总想聊聊状态', 'user消息正确');
    ok(arr[1].role === 'a' && /探微/.test(arr[1].text), 'assistant回复正确');
    ok(calls.aiRun === 1, '调用fhesAgentRun');
    ok(calls.sanitize >= 1, '输出经过aiSanitize');
    ok(arr[1].acts && arr[1].acts.length >= 1, '生成跳转链接');
  }

  // 4) 会话暂存：重开可续 + 清空
  {
    const store = {};
    const s1 = makeSandbox({ store });
    s1.sandbox.chatMvpAsk('第一条');
    await Promise.resolve(); await Promise.resolve();
    const s2 = makeSandbox({ store });
    s2.sandbox.chatMvpRender();
    const el = s2.document.getElementById('chatMvpThread');
    ok(el.innerHTML.indexOf('第一条') >= 0, '重开后历史仍在');
    ok(el.hidden === false, '有历史时容器展开');
    s2.sandbox.chatMvpClear();
    const arr = JSON.parse(s2.sessionStorage.getItem('fhes_mvp_chat') || '[]');
    ok(arr.length === 0, '清空后暂存为空');
  }

  // 5) 人设：伙伴 + SLOGAN + 无120字 + 红线禁词
  {
    const { sandbox } = makeSandbox();
    const sys = sandbox.aiSystemMsg();
    ok(/伙伴/.test(sys.content), '人设含伙伴');
    ok(/询健康之道/.test(sys.content), '人设含SLOGAN');
    ok(!/120字/.test(sys.content) && !/不超过120/.test(sys.content), '无120字限制');
    ok(/处方/.test(sys.content) && /确诊/.test(sys.content), '保留红线禁词');
    ok(/不得推断/.test(sys.content), '保留事实约束');
  }

  // 6) 工具：3个新工具在列 + exec只读 + 回落
  {
    const { sandbox, calls } = makeSandbox();
    const names = sandbox.FHES_AGENT_TOOLS.map(t => t.name);
    ok(names.indexOf('get_assess_detail') >= 0, '工具get_assess_detail在列');
    ok(names.indexOf('get_report_summary') >= 0, '工具get_report_summary在列');
    ok(names.indexOf('handoff_advisor') >= 0, '工具handoff_advisor在列');
    ok(sandbox.FHES_AGENT_TOOL_LEVEL['get_assess_detail'] === 'L1', '新工具标L1');
    const r1 = sandbox.fhesAgentExecTool('get_assess_detail', {});
    ok(r1.ok === true && r1.data && r1.data.snapshot, '工具返回只读快照');
    const r2 = sandbox.fhesAgentExecTool('handoff_advisor', {});
    ok(r2.ok === true && r2.data.action === 'link', 'handoff返回链接不预约');
    const before = JSON.stringify(sandbox.sessionStorage.getItem('fhes_mvp_chat'));
    sandbox.fhesAgentExecTool('unknown_tool_xyz', {});
    ok(calls.fallbackExec === 1, '未知工具回落原函数');
  }

  // 7) 红线拦截：强医疗信号不调用AI
  {
    const { sandbox, calls } = makeSandbox();
    sandbox.chatMvpAsk('我得了什么病，该吃什么药');
    await Promise.resolve();
    ok(calls.aiRun === 0 && calls.aiReq === 0, '红线命中不调用AI');
    const arr = JSON.parse(sandbox.sessionStorage.getItem('fhes_mvp_chat') || '[]');
    ok(arr.some(m => m.role === 'sys' && /不构成诊断/.test(m.text)), '红线回免责声明');
  }

  // 8) 出口钩子
  {
    const { sandbox } = makeSandbox();
    ok(sandbox.__CHAT_MVP__ && sandbox.__CHAT_MVP__.inline === true, '验证钩子inline=true');
    ok(typeof sandbox.chatMvpAsk === 'function' && typeof sandbox.chatMvpClear === 'function', '关键函数暴露');
  }

  console.log('SMOKE: %d passed, %d failed', pass, fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('SMOKE ERROR', e); process.exit(2); });
