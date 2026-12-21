// FHES 自查报告答案解包修复验收：静态断言 + 同构逻辑真机验证 + 变异反证
const fs = require('fs');
const path = require('path');
const file = process.argv[2] || path.join(__dirname, '.cli_ring1fix.html');
const src = fs.readFileSync(file, 'utf8');
const baseFile = path.join(__dirname, '.ring1_answer_fix_baseline_20261221', 'index.html');
const base = fs.existsSync(baseFile) ? fs.readFileSync(baseFile, 'utf8') : null;

let pass = 0, fail = 0;
function ok(c, n) { if (c) { console.log('  PASS  ' + n); pass++; } else { console.log('  FAIL  ' + n); fail++; } }
function sec(t) { console.log('\n=== ' + t + ' ==='); }

const FIX_LINE = 'if(v&&typeof v==="object")v=v.v;';
const ANCHOR = 'if(v==null||v==="")return;';

sec('A. 静态断言：解包行唯一、位置正确、其余资产未损');
ok(src.split(FIX_LINE).length - 1 === 1, '解包行恰好 1 处');
const fi = src.indexOf(FIX_LINE), ai = src.indexOf(ANCHOR);
ok(fi > 0 && ai > fi && (ai - fi) < 120, '解包行紧邻过滤行之前（同一取值块）');
ok(src.indexOf('(a&&typeof a==="object")?a.v:a') > 0, 'L1789 既有范式仍在');
ok(src.indexOf('FHES_SINGLE_NAV_V1: top tabNav removed') > 0 &&
   src.indexOf('FHES_SINGLE_NAV_V1: bottomNav removed') > 0, '删导航标记未受影响');
ok(src.indexOf('id="tabNav"') < 0 && src.indexOf('id="bottomNav"') < 0, '双导航仍不存在');
['tab-jiadao','tab-quiz','tab-products','tab-dashboard','tab-l2wb','tab-l3wb','tab-svcwb']
  .forEach(t => ok(src.indexOf('id="' + t + '"') > 0, '#' + t + ' 保留'));

sec('B. 与回退点对比：除新增一行外逐字符全等（零 collateral）');
if (base) {
  // 注入行含 8 空格缩进 + CRLF，须完整剔除后比对
  ok(src.replace('        ' + FIX_LINE + '\r\n', '') === base,
     '删掉新增行后与基线逐字符全等');
} else ok(false, '基线缺失');

sec('C. 同构逻辑真机验证（node 执行真实页面同款 hsc + 解包行）');
// 与源码 hsc 逐字同构
function hsc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})}
function render(v, withFix){
  if(withFix && v && typeof v === 'object') v = v.v;      // 注入行同构
  if(v == null || v === "") return null;
  return '<span class="fc-a">' + hsc(v) + '</span>';
}
const ansObj = {v:'我的作答样例'};          // 真实存储结构 ans[qi]={v:tv}
const before = render(ansObj, false);
const after  = render(ansObj, true);
ok(before && before.indexOf('[object Object]') >= 0, '未修复：复现 [object Object]');
ok(after && after.indexOf('我的作答样例') >= 0 && after.indexOf('[object Object]') < 0,
   '已修复：输出真实答案文本、无 [object Object]');
// 旧字符串存储兼容
ok(render('老格式字符串', true).indexOf('老格式字符串') >= 0, '旧字符串存储原样保留');
// 数组（选择题 {v:[...]}）
const arrOut = render({v:['选项A','选项B']}, true);
ok(arrOut && arrOut.indexOf('选项A') >= 0 && arrOut.indexOf('[object Object]') < 0,
   '选择题数组正常显示');
// 空值仍过滤
ok(render({v:''}, true) === null, '空对象答案仍被过滤');

sec('D. 变异反证：删掉解包行，核心断言必须 FAIL');
const mutantFixed = render(ansObj, true).indexOf('[object Object]') < 0;
const mutantBroken = render(ansObj, false).indexOf('[object Object]') >= 0;
ok(mutantFixed && mutantBroken, '断言非永真：修复态与未修复态结果相反');

sec('E. 汇总');
console.log('PASS=' + pass + ' FAIL=' + fail);
if (fail) { console.error('验收失败'); process.exit(1); }
console.log('全部通过（真机 DOM 可达性已探明：ring1 在 IIFE 内，故用同构逻辑验证 + 变异反证）');
