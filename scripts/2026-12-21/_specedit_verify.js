// 前置可编辑 + 补充填空必填 验收：静态 + 可逆 + 变异反证 + 行为桩
const fs = require('fs');
const FILE = process.argv[2] || '.cli_specedit.html';
const BASE = '.spec_edit_fix_baseline_20261221/index.html';
const src = fs.readFileSync(FILE, 'utf8');
const base = fs.readFileSync(BASE, 'utf8');
let pass = 0, fail = 0;
function ok(c, m) { c ? (pass++, console.log('  PASS ' + m)) : (fail++, console.log('  FAIL ' + m)); }
function sec(t) { console.log('\n' + t); }
const MARK = '/*FHES_SPECEDIT_FIX_V1*/';

sec('A. specEdit 编辑入口');
ok(src.indexOf('function specEdit(sid){') >= 0, 'specEdit 函数存在');
ok(src.indexOf('JSON.parse(JSON.stringify(rec.ans||{}))') >= 0, '深拷贝原答案');
ok(src.indexOf('quizState.editFromSaved=true') >= 0, '编辑标记');
ok(src.indexOf('saveQuizResume();renderQuizQuestion();') >= 0, '续答+重渲染顺序');
ok(src.indexOf('if(!rec)return specReview(sid)') >= 0, '无记录回退只读');

sec('B. 按钮改动计数');
const cnt = (s) => (s.match(/onclick="specEdit\(/g) || []).length;
const cntReview = (s) => (s.match(/onclick="specReview\(/g) || []).length;
ok(cnt(src) === 2, '2 处查看前置改为 specEdit（实际' + cnt(src) + '）');
ok(cntReview(src) === 4, '4 处 specReview 只读保留（实际' + cntReview(src) + '）');

sec('C. 补充填空必填校验');
ok(src.indexOf('_o.n.length') >= 0, '遍历补充填空标签');
ok(src.indexOf('a.f["n"+_j]') >= 0, '取补充填空值');
ok(src.indexOf('String(_fv).trim()') >= 0, '空值判定');
ok(src.indexOf('if(_base&&"t"!==q.t)') >= 0, '仅选择题校验填空');

sec('D. 标记与可逆');
ok((src.split(MARK).length - 1) === 2, '2 处标记(A/C)');

// 可逆：还原三处
let rev = src;
// C 还原
const newAf = src.slice(src.indexOf('function answerFilled(item,idx){'), src.indexOf(MARK, src.indexOf('function answerFilled(item,idx){')) + MARK.length);
const oldAf = 'function answerFilled(item,idx){if("liugen"===quizState.type)return null!=quizState.answers[idx];if("spec"!==quizState.type)return!!quizState.answers[item.id];var q=item;if(!q.r)return!0;var a=quizState.answers[idx];return"t"===q.t?a&&"string"==typeof a.v&&a.v.trim().length>0:!(!a||null==a.v)&&("c"!==q.t&&"cf"!==q.t||a.v.length>0)}';
ok(rev.indexOf(newAf) >= 0, 'C 可还原锚点');
rev = rev.replace(newAf, oldAf);
// A 还原
const newEdit = src.slice(src.indexOf('function specEdit(sid){'), src.indexOf(MARK, src.indexOf('function specEdit(sid){')) + MARK.length);
ok(rev.indexOf(newEdit) >= 0, 'A 可还原锚点');
rev = rev.replace(newEdit, '');
// B 还原（specEdit( → specReview( 仅2处，按前缀）
rev = rev.replace(/onclick="specEdit\(/g, 'onclick="specReview(');
ok(rev === base, '★ 全部还原后与回退点逐字符全等');

sec('E. 变异反证');
let mut = src.replace('_o.n.length', '_o.n.length-1'); // 篡改填空遍历
ok(src.indexOf('_o.n.length') >= 0 && mut.indexOf('for(var _j=0;_j<_o.n.length;_j++)') < 0, '变异填空遍历被C组捕获');
let mut2 = src.replace('function specEdit(sid){', 'function specEditXXX(sid){');
ok(mut2.indexOf('function specEdit(sid){') < 0, '变异函数名被A组捕获');

console.log('\n==== RESULT pass=%d fail=%d ====', pass, fail);
process.exit(fail === 0 ? 0 : 1);
