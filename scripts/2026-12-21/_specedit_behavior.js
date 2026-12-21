// 行为级验证：用注入后的真实函数体执行，验证编辑载入 + 补充填空必填。
const fs = require('fs');
const src = fs.readFileSync('.cli_specedit.html', 'utf8');
let pass = 0, fail = 0;
function ok(c, m) { c ? (pass++, console.log('  PASS ' + m)) : (fail++, console.log('  FAIL ' + m)); }
function sec(t) { console.log('\n' + t); }
function fnSource(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\{');
  const m = re.exec(src); if (!m) return null;
  let i = src.indexOf('{', m.index), d = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (d === 0) return src.slice(m.index, j + 1); }
  }
}
const clean = (s) => s.replace(/\/\*FHES_SPECEDIT_FIX_V1\*\//g, '');

sec('1. answerFilled 补充填空必填（真实函数体）');
const afSrc = clean(fnSource('answerFilled'));
function makeAF(quizState, specOptsFn) {
  return new Function('quizState', 'specOpts', afSrc + '\nreturn answerFilled;')(quizState, specOptsFn);
}
// 选择题：必填 q.r=true，有2个补充填空标签
const q = { id: 'q1', t: 'c', r: true };
const specOptsFn = () => ({ o: [{t:'规律'},{t:'不规律'}], n: ['平日上床时间','平日起床时间'] });

let qs = { type: 'spec', answers: { 0: { v: [0], f: {} } } };
let af = makeAF(qs, specOptsFn);
ok(af(q, 0) === false, '选了选项但补充填空全空 → false（拦截）');

qs = { type: 'spec', answers: { 0: { v: [0], f: { n0: '23:00', n1: '7:00' } } } };
af = makeAF(qs, specOptsFn);
ok(af(q, 0) === true, '选项+补充填空都填 → true（放行）');

qs = { type: 'spec', answers: { 0: { v: [0], f: { n0: '23:00', n1: '   ' } } } };
af = makeAF(qs, specOptsFn);
ok(af(q, 0) === false, '一个填空只有空格 → false（拦截）');

// 选填题 q.r=false：不校验填空
const qOpt = { id: 'q2', t: 'c', r: false };
qs = { type: 'spec', answers: { 0: { v: [], f: {} } } };
af = makeAF(qs, specOptsFn);
ok(af(qOpt, 0) === true, '选填题不校验填空/选项 → true');

// 文本题不受填空校验影响
const qText = { id: 'q3', t: 't', r: true };
qs = { type: 'spec', answers: { 0: { v: '我的回答', f: {} } } };
af = makeAF(qs, specOptsFn);
ok(af(qText, 0) === true, '文本题填写文字 → true（不走填空校验）');
qs = { type: 'spec', answers: { 0: { v: '   ', f: {} } } };
af = makeAF(qs, specOptsFn);
ok(af(qText, 0) === false, '文本题空白 → false');

sec('2. specEdit 编辑载入（真实函数体 + 桩）');
const editSrc = clean(fnSource('specEdit'));
let toastMsg = '';
const ctx = {
  memberSpec: (mid) => ({ sheets: { six_01: { ts: 123, ans: { 0: { v: [1], f: { n0: '22:30' } } } } } }),
  specReview: () => 'REVIEW_CALLED',
  startSpecSheet: (sid, chain) => { ctx.started = { sid, chain }; },
  saveQuizResume: () => {}, // 续答写入由下方 runEdit 在 specEdit 内 quizState 就绪后单独模拟
  renderQuizQuestion: () => { ctx.rendered = true; },
  showToast: (m) => { toastMsg = m; },
  quizState: { memberId: 'me', chainPost: false },
};
const runEdit = new Function('ctx',
  'var memberSpec=ctx.memberSpec,specReview=ctx.specReview,startSpecSheet=ctx.startSpecSheet,' +
  'saveQuizResume=ctx.saveQuizResume,renderQuizQuestion=ctx.renderQuizQuestion,showToast=ctx.showToast,' +
  'quizState=ctx.quizState;' + editSrc + ';' +
  'var ret=specEdit("six_01");ctx.qs=quizState;ctx.ret=ret;'
);
try {
  runEdit(ctx);
  ok(ctx.started && ctx.started.sid === 'six_01', '调用 startSpecSheet(six_01)');
  ok(ctx.qs.answers && ctx.qs.answers[0].v[0] === 1 && ctx.qs.answers[0].f.n0 === '22:30', '★ 载入原答案（含补充填空）');
  ok(ctx.qs.editFromSaved === true, 'editFromSaved 标记=true');
  ok(ctx.qs.answers[0].f.n0 === '22:30', '续答答案含补充填空(将被 saveQuizResume 持久化)');
  ok(ctx.rendered === true, '重渲染已触发');
  ok(toastMsg.indexOf('覆盖本卷记录') >= 0, '提示覆盖保存');
} catch (e) { ok(false, 'specEdit 执行异常: ' + e); }

// 无原记录回退只读
const ctx2 = Object.assign({}, ctx, {
  memberSpec: () => ({ sheets: {} }),
  quizState: { memberId: 'me' },
});
const retFallback = new Function('ctx',
  'var memberSpec=ctx.memberSpec,specReview=function(){return "REVIEW"},startSpecSheet=ctx.startSpecSheet,' +
  'saveQuizResume=ctx.saveQuizResume,renderQuizQuestion=ctx.renderQuizQuestion,showToast=ctx.showToast,' +
  'quizState=ctx.quizState,JSON=JSON;' + editSrc + ';return specEdit("six_01");'
)(ctx2);
ok(retFallback === 'REVIEW', '无原记录回退 specReview 只读');

console.log('\n==== RESULT pass=%d fail=%d ====', pass, fail);
process.exit(fail === 0 ? 0 : 1);
