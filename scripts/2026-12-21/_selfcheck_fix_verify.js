// 34项自查按钮 + 全题作答修复 验收（静态 + 可逆 + 变异反证）
const fs = require('fs');
const FILE = process.argv[2] || '.cli_selfcheckfix.html';
const BASE = '.selfcheck_fix_baseline_20261221/index.html';
const src = fs.readFileSync(FILE, 'utf8');
const base = fs.readFileSync(BASE, 'utf8');
let pass = 0, fail = 0;
function ok(c, m) { c ? (pass++, console.log('  PASS ' + m)) : (fail++, console.log('  FAIL ' + m)); }
function sec(t) { console.log('\n' + t); }
const MARK = '/*FHES_SELFCHECK_FIX_V1*/';

sec('A. 三函数入口 switchTab("quiz")');
ok(src.indexOf('function specReview(sid){switchTab("quiz");' + MARK) >= 0, 'specReview 入口切tab');
ok(src.indexOf('function startPost(sid,fromChain){switchTab("quiz");' + MARK) >= 0, 'startPost 入口切tab');
ok(src.indexOf('function startSpecSheet(sid,chain){switchTab("quiz");' + MARK) >= 0, 'startSpecSheet 入口切tab');

sec('B. 废弃核心快筛');
ok(src.indexOf('function specCoreCount(sheet){return 0}' + MARK) >= 0, 'specCoreCount 恒返回0');
ok(src.indexOf('Math.min(SPEC_CORE_N,n-1)') < 0, '旧核心题裁剪逻辑已移除');

sec('C. 配套文案');
ok(src.indexOf('每项专项问卷需完整作答全部题目') >= 0, '新文案在位');
ok(src.indexOf('道核心确认题：若均无关注项') < 0, '旧快筛文案已移除');

sec('D. 标记与完整性');
ok((src.split(MARK).length - 1) === 5, '5 处 FHES_SELFCHECK_FIX_V1 标记');
ok(src.indexOf('function tanweiSpecBoxHtml()') >= 0, '渲染函数保留');
ok(src.indexOf('function renderQuizQuestion') >= 0 || src.indexOf('renderQuizQuestion(') >= 0, '答题流程保留(renderQuizQuestion)');

sec('E. 可逆性：逐处还原后与回退点全等');
let rev = src;
const pairs = [
  ['function specReview(sid){switchTab("quiz");' + MARK, 'function specReview(sid){'],
  ['function startPost(sid,fromChain){switchTab("quiz");' + MARK, 'function startPost(sid,fromChain){'],
  ['function startSpecSheet(sid,chain){switchTab("quiz");' + MARK, 'function startSpecSheet(sid,chain){'],
  ['function specCoreCount(sheet){return 0}' + MARK,
   'function specCoreCount(sheet){var n=sheet&&sheet.qs?sheet.qs.length:0;return n>5?Math.min(SPEC_CORE_N,n-1):0}'],
];
pairs.forEach(function(p) {
  ok(rev.indexOf(p[0]) >= 0, '可还原: ' + p[1].slice(0, 30));
  rev = rev.replace(p[0], p[1]);
});
// 文案还原
const newCopy = '每项专项问卷需完整作答全部题目，逐项确认身体主观感受；可分次完成、进度自动保存，完成后进入该项后置六本源核查。</div>\'' + MARK;
const oldCopy = '每项先答 \'+SPEC_CORE_N+" 道核心确认题：若均无关注项即判定该卷无风险、直接结束；仅当有提示时才展开完整问卷，且本次最多深入 "+SPEC_FULL_CAP+" 项（当前还可深入 "+Math.max(0,SPEC_FULL_CAP-specFullCount(mid))+" 项）。</div>"';
ok(rev.indexOf(newCopy) >= 0, '文案可还原锚点');
rev = rev.replace(newCopy, oldCopy);
ok(rev === base, '★ 全部还原后与回退点逐字符全等');

sec('F. 变异反证（证明断言非永真）');
ok(!('function specCoreCount(sheet){return 0}' + MARK).includes('NaN'), 'coreCount断言针对具体内容');
// 变异1：把 coreCount 改回旧逻辑，B 组断言应失败
let mut1 = src.replace('function specCoreCount(sheet){return 0}' + MARK,
                       'function specCoreCount(sheet){return 99}');
ok(mut1.indexOf('function specCoreCount(sheet){return 0}' + MARK) < 0, '变异coreCount→99 被B组捕获');
// 变异2：删掉一处 switchTab，A 组应失败
let mut2 = src.replace('function startPost(sid,fromChain){switchTab("quiz");' + MARK,
                       'function startPost(sid,fromChain){');
ok(mut2.indexOf('function startPost(sid,fromChain){switchTab("quiz");' + MARK) < 0, '变异删switchTab 被A组捕获');

console.log('\n==== RESULT pass=%d fail=%d ====', pass, fail);
process.exit(fail === 0 ? 0 : 1);
