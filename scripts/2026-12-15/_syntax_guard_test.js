// 语法守卫：整页所有 <script> 块必须可编译（防止 IIFE 闭合损坏类的整页瘫痪）
// 变异零假绿：注入一个坏 IIFE 必须被捕获
const fs = require('fs'), vm = require('vm');
const FILES = [
  { label: 'CLI', path: 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html', fn: 'function chatMvpRender' },
  { label: 'ADV', path: 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html', fn: 'function doLogin' },
];
function badScripts(h) {
  const re = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
  let m, bad = [], total = 0;
  while ((m = re.exec(h))) { total++; try { new vm.Script(m[1]); } catch (e) { bad.push(e.message); } }
  return { total, bad };
}
let pass = 0, fail = 0;
function ok(c, msg) { if (c) { pass++; console.log('PASS ' + msg); } else { fail++; console.log('FAIL ' + msg); } }

for (const f of FILES) {
  const h = fs.readFileSync(f.path, 'utf8');
  const r = badScripts(h);
  ok(r.total >= 1, f.label + ' 存在 script 块 (total=' + r.total + ')');
  ok(r.bad.length === 0, f.label + ' 全部 script 块可编译' + (r.bad.length ? ' -> ' + r.bad.join(' | ') : ''));
  ok(h.indexOf(f.fn) >= 0, f.label + ' 关键函数定义存在 (' + f.fn + ')');
}

// ---- 变异零假绿：向一个正常 script 注入坏 IIFE，守卫必须报错 ----
const sample = '<script>var a=1;\n+(function(){return 1;})\n+\'</div>\';})()\n</script>';
const mut = badScripts(sample);
ok(mut.bad.length > 0, 'MV1 坏IIFE变异被守卫捕获（零假绿）');
// 对照：正确 IIFE 不被误报
const good = '<script>var a=1;\n+(function(){return 1;})()\n+\'</div>\';\n</script>';
ok(badScripts(good).bad.length === 0, 'MV2 正确IIFE不误报');

console.log('RESULT: ' + pass + ' PASS / ' + fail + ' FAIL');
if (fail) process.exitCode = 1;
