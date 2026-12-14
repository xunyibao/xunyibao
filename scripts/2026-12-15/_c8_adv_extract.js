/* 只读取证：顾问端 consModelExplain 结构，确定演示通道注入锚点。 */
const fs = require('fs'), c = require('crypto');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const html = fs.readFileSync(ADV, 'utf8');
console.log('ADV md5=' + c.createHash('md5').update(Buffer.from(html)).digest('hex') + ' bytes=' + Buffer.byteLength(html));
console.log('CRLF=' + (html.match(/\r\n/g) || []).length + ' loneLF=' + (html.match(/(?<!\r)\n/g) || []).length);

// 找 consModelExplain 所在 script 块
const blocks = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const bi = blocks.findIndex(x => x[2].includes('function consModelExplain('));
console.log('consModelExplain block index=' + bi + ' attr=[' + blocks[bi][1] + '] bodyLen=' + blocks[bi][2].length);
const code = blocks[bi][2];

// IIFE 边界 + 导出方式
console.log('\nBLOCK START 300B:', JSON.stringify(code.slice(0, 300)));
console.log('BLOCK END 500B:', JSON.stringify(code.slice(-500)));
console.log('window.consModelExplain refs=' + (code.match(/window\.consModelExplain/g) || []).length);
console.log('consModelExplain occurrences=' + (code.match(/consModelExplain/g) || []).length);

// 全量 var/function 声明
console.log('\n--- 声明清单 ---');
for (const m of code.matchAll(/(?:var|function)\s+([A-Za-z_$][\w$]*)/g)) {
  const line = code.slice(0, m.index).split('\n').length;
  console.log('L' + line + ' ' + m[1]);
}

// consModelExplain 完整函数
function grabFn(src, sig) { const i = src.indexOf(sig); if (i < 0) return 'FN NOT FOUND: ' + sig; let d = 0, s = false;
  for (let k = i; k < src.length; k++) { const ch = src[k]; if (ch === '{') { d++; s = true; } else if (ch === '}') { d--; if (s && d === 0) return src.slice(i, k + 1); } } return 'BOUNDARY NOT FOUND'; }
console.log('\n--- consModelExplain 完整 ---\n' + grabFn(code, 'function consModelExplain('));
console.log('\n--- consModelSanitize 完整 ---\n' + grabFn(code, 'function consModelSanitize('));
console.log('\n--- _meQuad 完整 ---\n' + grabFn(code, 'function _meQuad('));

// 常量
console.log('\n--- ME_* 常量 ---');
for (const m of code.matchAll(/var\s+(ME_[A-Z_]+)\s*=/g)) {
  const i = m.index, line = code.slice(0, i).split('\n').length;
  let j = code.indexOf(';', i); if (j < 0) j = i + 200;
  console.log('L' + line + ' ' + code.slice(i, Math.min(j + 1, i + 350)));
}

// 8 项 C 级种子
console.log('\n--- C 级 8 项 ---');
const sm = code.match(/var MODEL_RULES_SEED=(\[[\s\S]*?\]);/) || html.match(/var MODEL_RULES_SEED=(\[[\s\S]*?\]);/);
if (sm) { const seeds = JSON.parse(sm[1]); for (const r of seeds.filter(r => r.evidence === 'C')) console.log(JSON.stringify(r)); }
else console.log('MODEL_RULES_SEED not found');

// 取规则钩子
console.log('\n--- 取规则相关 ---');
for (const line of code.split(/\r?\n/)) {
  if (/meLiveRules|fhesModelSeed|MODEL_RULES|consModelFinish|consModelStart/.test(line)) console.log(line.trim().slice(0, 300));
}
