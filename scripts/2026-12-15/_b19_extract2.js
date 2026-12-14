// 只读取证：正常分支文案拼接 + B19对象原文 + 代号映射 + 测试断言
const fs = require('fs');
const cli = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const h = fs.readFileSync(cli, 'utf8');

// 1. chModelExplain 完整函数体（从定义到下一个顶级 function）
const qi = h.indexOf('function chModelExplain(sid,ctx){');
let d = 0, end = -1, started = false;
for (let k = qi; k < h.length; k++) {
  if (h[k] === '{') { d++; started = true; }
  else if (h[k] === '}') { d--; if (started && d === 0) { end = k + 1; break; } }
}
const fn = h.slice(qi, end);
console.log('=== chModelExplain 函数长度=' + fn.length + ' ===');
// 只打印 eligible 之后到函数尾
const ei = fn.indexOf('var eligible=');
console.log(fn.slice(ei, ei + 2200).replace(/\r?\n/g, ' '));

// 2. 一个 B19 对象原文 (S03)
const s = h.indexOf('CH_MODEL_RULES_SEED');
const si = h.indexOf('"c":"S03"', s);
console.log('\n=== S03 种子对象原文 ===');
console.log(h.slice(si, si + 520).replace(/\r?\n/g, ' '));

// 3. 代号映射表探测（path 值如 shi/shen/qi/chang）
const maps = ['CH_ME_PATH', 'PATH_LABEL', 'pathLabel', 'CH_ME_LABEL', 'breakKeyLabel', '"shi"'];
maps.forEach(m => console.log('probe ' + m + ' count=' + (h.match(new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length));

// 4. chModelExplain 里所有 rule.xxx 引用
const refs = [...fn.matchAll(/rule\.(\w+)/g)].map(m => m[1]);
console.log('\n=== rule.* 引用 ===', [...new Set(refs)].join(','));

// 5. 测试脚本里客户端 B 级断言
console.log('\n=== noteligible 测试客户端 B 断言 ===');
const t = fs.readFileSync('_chmodel_noteligible_test.js', 'utf8');
t.split('\n').forEach((ln, i) => { if (/S03|B级|TC-C5|draft/.test(ln)) console.log((i + 1) + ': ' + ln.trim().slice(0, 160)); });
