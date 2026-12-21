// 行为级验证：从注入后源码抽取真实函数体，构造题库桩执行，证明全题作答 + 切tab。
// 不依赖登录态/题库懒加载；直接 eval 注入后的 specCoreCount/startSpecSheet 定义。
const fs = require('fs');
const src = fs.readFileSync('.cli_selfcheckfix.html', 'utf8');
let pass = 0, fail = 0;
function ok(c, m) { c ? (pass++, console.log('  PASS ' + m)) : (fail++, console.log('  FAIL ' + m)); }

// 抽取函数源码
function fnSource(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\{');
  const m = re.exec(src);
  if (!m) return null;
  let i = src.indexOf('{', m.index), d = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) return src.slice(m.index, j + 1); }
  }
  return null;
}

console.log('\n=== 1. specCoreCount 真实函数体行为 ===');
const scSrc = fnSource('specCoreCount');
console.log('  ' + scSrc.replace(/\/\*[^*]*\*\//g, ''));
// 移除注入标记注释后 eval
const specCoreCount = eval('(' + scSrc.replace(/\/\*FHES_SELFCHECK_FIX_V1\*\//g, '') + ')');
ok(specCoreCount({ qs: new Array(20) }) === 0, '20题库: coreCount=0（快筛关闭）');
ok(specCoreCount({ qs: new Array(5) }) === 0, '5题库: coreCount=0');
ok(specCoreCount(null) === 0, '空表: coreCount=0');

console.log('\n=== 2. startSpecSheet 全题加载（用真实函数体 + 题库桩）===');
// 构造运行环境桩
const sheet = { id: 'six_01', name: '睡眠体感不佳', qs: new Array(18).fill(0).map((_, i) => ({ q: 'Q' + i, t: 'c' })) };
let switchTabCalled = null;
let quizState = {};
const ctx = {
  specCoreCount,
  specSheetById: (id) => id === 'six_01' ? sheet : null,
  memberById: () => ({ name: '本人' }),
  lastQuizMember: null,
  quizState: null,
  switchTab: (t) => { switchTabCalled = t; },
  saveQuizResume: () => {},
  _cn: 0,
};
// 用闭包 eval 注入上下文执行真实 startSpecSheet 体（去掉标记注释）
const ssSrc = fnSource('startSpecSheet').replace(/\/\*FHES_SELFCHECK_FIX_V1\*\//g, '');
const run = function () {
  var specCoreCount = ctx.specCoreCount, specSheetById = ctx.specSheetById, memberById = ctx.memberById;
  var switchTab = ctx.switchTab, saveQuizResume = ctx.saveQuizResume;
  var document = { getElementById: function () { return { classList: { add: function () {}, remove: function () {} } }; } };
  var renderQuizQuestion = function () {}, showToast = function () {};
  var quizState = {}, lastQuizMember = {};
  eval(ssSrc);
  startSpecSheet('six_01', true);
  ctx.quizState = quizState;
  ctx.lastQuizMember = lastQuizMember;
};
try {
  run();
  ok(switchTabCalled === 'quiz', '★ startSpecSheet 调用 switchTab("quiz")');
  ok(ctx.quizState.phase === 'full', '★ phase=full（非 core）');
  ok(ctx.quizState.coreN === 0, '★ coreN=0');
  ok(ctx.quizState.list && ctx.quizState.list.length === sheet.qs.length,
     '★ 加载全部 ' + sheet.qs.length + ' 题（实际 ' + (ctx.quizState.list ? ctx.quizState.list.length : 0) + '）');
  ok(ctx.quizState.chainPost === true, 'chainPost 透传');
} catch (e) {
  ok(false, 'startSpecSheet 执行异常: ' + e);
}

console.log('\n=== 3. nextQuestion core 分支不可达 ===');
const coreBranch = 'if("spec"===quizState.type&&"core"===quizState.phase)';
src.includes(coreBranch) && ok(true, 'core 分支条件存在但依赖 phase==="core"');
// startSpecSheet 仍是 phase:_cn?"core":"full"，但 _cn=specCoreCount() 恒0 → 恒 full
ok(/phase:_cn\?"core":"full"/.test(ssSrc), 'phase 表达式保留 _cn 三元（由 _cn=0 保证恒 full）');
ok(ctx.quizState.phase === 'full', '实证：实际运行 phase=full');

console.log('\n==== RESULT pass=%d fail=%d ====', pass, fail);
process.exit(fail === 0 ? 0 : 1);
