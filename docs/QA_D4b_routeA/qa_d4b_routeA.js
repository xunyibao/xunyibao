'use strict';
/**
 * D4b 路线A 独立 QA：控制组 / OLD 反向 / 变异真红（FALSE_GREEN 必须为 0）。
 * 用法：node docs/QA_D4b_routeA/qa_d4b_routeA.js [--src <app.js 路径>]
 * 默认源：src/consultant/app.js；--src 指向隔离变异副本时做真红验证。
 * 本脚本只读，不写任何真源文件。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '../..');
const SRC_ARG = process.argv.indexOf('--src');
const SRC = SRC_ARG >= 0 ? path.resolve(process.argv[SRC_ARG + 1]) : path.join(ROOT, 'src/consultant/app.js');
const IS_MUTANT = SRC_ARG >= 0;

/** 大括号配平抽取顶层函数源码（跳过字符串/注释） */
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('MISSING_FUNCTION:' + name);
  let i = src.indexOf('{', start);
  if (i < 0) throw new Error('MISSING_BRACE:' + name);
  let depth = 0, quote = '', esc = false, line = false, block = false;
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (line) { if (c === '\n' || c === '\r') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (quote) {
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && n === '/') { line = true; i++; continue; }
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  throw new Error('UNBALANCED_FUNCTION:' + name);
}

function extractVar(src, name) {
  const re = new RegExp('^var ' + name + '=.*$', 'm');
  const m = src.match(re);
  if (!m) throw new Error('MISSING_VAR:' + name);
  return m[0];
}

function loadApi(src) {
  const code = [
    extractVar(src, 'SELF_JOURNEY_RE'),
    extractVar(src, 'D4B_JOURNEY_TOOL_RE'),
    extractFn(src, 'pickSelfJourney'),
    extractFn(src, 'd4bJourneySafeText'),
    extractFn(src, 'd4bJourneyLabel'),
    extractFn(src, 'd4bJourneyTime'),
    extractFn(src, 'consJourneyProgressHtml')
  ].join('\n');
  const ctx = {
    console: console,
    Object: Object, Array: Array, Number: Number, String: String, Date: Date, JSON: JSON,
    _parseObj: function (v) {
      try { const o = JSON.parse(v || 'null'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : null; }
      catch (e) { return null; }
    },
    escHtml: function (v) {
      return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    },
    state: { clients: [] },
    consClientByKey: function (id) {
      if (!id) return null;
      return (ctx.state.clients || []).find(function (c) { return c && (c.id === id || c.accountId === id); }) || null;
    }
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'd4b-extracted.js' });
  return ctx;
}

const UP = 1764840000000; // 2026-12-04 12:00:00Z，稳定测试时间
function validSelfData() {
  return {
    data: {
      'wb_fhes_u_U123_journey_me': JSON.stringify({
        v: 1, mid: 'me', updatedAt: UP, stages: [
          { id: 'c1', period: '第1周', goal: '降低执行难度', done: true, doneTs: UP, status: 'done', actions: [
            { id: 'a1_1', text: '固定起床时间', done: true, doneTs: UP },
            { id: 'a1_2', text: '每日记录一项身体信号', done: false, doneTs: 0 }
          ] },
          { id: 'c2', period: '第2-4周', goal: '稳定节律', done: false, doneTs: 0, status: 'locked', actions: [
            { id: 'a2_1', text: '每周回顾一次状态', done: false, doneTs: 0 }
          ] }
        ]
      }),
      'wb_fhes_journey_snapat_me': JSON.stringify({ trap: true }),
      'wb_fhes_u_U123_weekly_x': JSON.stringify({ trap: true }),
      'wb_fhes_u_U123_journey_broken': '{broken'
    }
  };
}

const results = [];
function check(id, ok, desc) {
  results.push({ id: id, ok: !!ok, desc: desc });
  console.log('[' + (ok ? 'PASS' : 'FAIL') + '] ' + id + ' ' + desc);
}

function count(src, needle) { return src.split(needle).length - 1; }

function run() {
  const src = fs.readFileSync(SRC, 'utf8');
  const md5 = crypto.createHash('md5').update(Buffer.from(src, 'utf8')).digest('hex');
  console.log('QA SRC=' + SRC + ' md5=' + md5 + ' mode=' + (IS_MUTANT ? 'MUTANT' : 'CONTROL'));

  const api = loadApi(src);

  // C1 静态落点：四处改动均存在且唯一
  check('C1', count(src, 'var SELF_JOURNEY_RE=/^wb_fhes_u_.+?_journey_(.+)$/;') === 1
    && count(src, 'function pickSelfJourney(sd){') === 1
    && count(src, 'up.cloudJourney=_cJny;') === 1
    && count(src, 'cloudJourney:pickSelfJourney(u.selfData)') === 1
    && count(src, 'h+=consJourneyProgressHtml(cid)') === 1,
  '静态锚点：正则/解析函数/两处挂载/展示钩子各命中 1 次');

  // C2 空态：无 journey 键 → 空对象 + 展示空态文案
  let empty = api.pickSelfJourney({ data: { 'wb_fhes_u_U1_rpt_x': '{}' } });
  let emptyNull = api.pickSelfJourney(null);
  api.state.clients = [{ id: 'C1', accountId: 'U1', name: '测试客户' }];
  let emptyHtml = api.consJourneyProgressHtml('U1');
  check('C2', Object.keys(empty).length === 0 && Object.keys(emptyNull).length === 0
    && emptyHtml.indexOf('客户尚未同步旅程进度') >= 0,
  '空态：无 journey 键/空 sd 返回 {}，展示“客户尚未同步旅程进度”');

  // C3 合法 journey 键解析：阶段完成状态 + 时间，快照键与坏 JSON 不污染
  const parsed = api.pickSelfJourney(validSelfData());
  const me = parsed && parsed.me;
  check('C3', !!me && Object.keys(parsed).length === 1
    && me.stages.length === 2
    && me.stages[0].done === true && me.stages[0].doneTs === UP
    && me.stages[0].actions[0].done === true && me.stages[0].actions[0].doneTs === UP
    && me.stages[0].actions[1].done === false
    && me.stages[1].done === false && me.updatedAt === UP,
  '解析：合法键产出 mid 分桶，含阶段 done/doneTs 与动作 done/doneTs，snapat/坏 JSON 排除');

  // C4 展示：人的语言 + 完成时间 + 最近同步，不含 raw/工具名/内部键
  api.state.clients = [{ id: 'C1', accountId: 'U123', cloudJourney: parsed }];
  const html = api.consJourneyProgressHtml('U123');
  check('C4', html.indexOf('客户旅程进度（履约回执 · 只读）') >= 0
    && html.indexOf('第1周 · 降低执行难度') >= 0
    && html.indexOf('固定起床时间') >= 0
    && html.indexOf('最近同步') >= 0
    && !/(wb_fhes_u_|wb_fhes_journey_snapat|score|tanwei|wendao|weiyisheng|57\s*题)/i.test(html),
  '展示：人的语言阶段/动作与完成时间，零 raw 分值/工具名/内部键名');

  // C5 XSS：动作文本逐字转义
  const xssSd = { data: { 'wb_fhes_u_U9_journey_me': JSON.stringify({ updatedAt: UP, stages: [
    { id: 'c1', done: true, doneTs: UP, actions: [{ text: '<img src=x onerror=1>', done: true, doneTs: UP }] }
  ] }) } };
  const xssParsed = api.pickSelfJourney(xssSd);
  api.state.clients = [{ id: 'C9', accountId: 'U9', cloudJourney: xssParsed }];
  const xssHtml = api.consJourneyProgressHtml('U9');
  check('C5', xssHtml.indexOf('&lt;img') >= 0 && xssHtml.indexOf('<img') < 0,
  'XSS：客户文本经 escHtml 转义');

  // C6 坏 JSON 跳过
  const bad = api.pickSelfJourney({ data: { 'wb_fhes_u_U2_journey_me': '{broken' } });
  check('C6', Object.keys(bad).length === 0, '坏 JSON 跳过，不抛异常');

  // C7 工具名/分值文本过滤：不进入只读块
  const toolSd = { data: { 'wb_fhes_u_U7_journey_me': JSON.stringify({ updatedAt: UP, stages: [
    { id: 'c1', done: true, doneTs: UP, actions: [
      { text: 'tanwei 得分 88', done: true, doneTs: UP },
      { text: '每日记录一项身体信号', done: true, doneTs: UP }
    ] }
  ] }) } };
  const toolParsed = api.pickSelfJourney(toolSd);
  api.state.clients = [{ id: 'C7', accountId: 'U7', cloudJourney: toolParsed }];
  const toolHtml = api.consJourneyProgressHtml('U7');
  check('C7', !/(tanwei|得分|88)/i.test(toolHtml) && toolHtml.indexOf('每日记录一项身体信号') >= 0,
  '合规：工具名/分值文本被丢弃，人的语言动作保留');

  // C8 无 cid 不输出空态污染页面
  check('C8', api.consJourneyProgressHtml('') === '', '未选择客户时只读块不渲染');

  const failed = results.filter(function (r) { return !r.ok; });
  const pass = results.length - failed.length;
  console.log('\n---- 汇总 ----');
  console.log('CONTROL total=' + results.length + ' PASS=' + pass + ' FAIL=' + failed.length);
  if (failed.length) console.log('FAILED=' + failed.map(function (r) { return r.id; }).join(','));
  return failed.length === 0;
}

try {
  const ok = run();
  if (IS_MUTANT) {
    // 变异/OLD 副本：只要有一个控制用例转红即判 TRUE_RED
    process.exit(ok ? 0 : 1);
  }
  process.exit(ok ? 0 : 1);
} catch (e) {
  console.log('[ERROR] ' + e.message);
  process.exit(1);
}
