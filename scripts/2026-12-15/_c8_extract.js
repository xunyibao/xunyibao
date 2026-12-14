/* 只读提取：客户端 chatModelScript 判据链完整代码，用于确定演示通道注入方案。 */
const fs = require('fs');
const CLIENT = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const html = fs.readFileSync(CLIENT, 'utf8');

function grabFn(src, sig) {
  const i = src.indexOf(sig); if (i < 0) return 'FN NOT FOUND: ' + sig;
  let d = 0, s = false;
  for (let k = i; k < src.length; k++) { const c = src[k]; if (c === '{') { d++; s = true; } else if (c === '}') { d--; if (s && d === 0) return src.slice(i, k + 1); } }
  return 'BOUNDARY NOT FOUND: ' + sig;
}
// 提取 chatModelScript 整块
const blocks = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const blk = blocks.find(x => x[1].includes('chatModelScript'));
if (!blk) { console.log('chatModelScript block not found'); process.exit(1); }
const code = blk[2];
console.log('chatModelScript block length=' + code.length + 'B');

console.log('\n===== 全量 var/function 声明清单 =====');
for (const m of code.matchAll(/(?:var|function)\s+([A-Za-z_$][\w$]*)/g)) {
  const line = code.slice(0, m.index).split('\n').length;
  console.log('L' + line + ' ' + m[1]);
}

console.log('\n===== chModelExplain 完整函数 =====');
console.log(grabFn(code, 'function chModelExplain('));

console.log('\n===== _chMeQuad 完整函数 =====');
console.log(grabFn(code, 'function _chMeQuad('));

console.log('\n===== sanitize/合规相关函数 =====');
for (const sig of ['function chModelSanitize(', 'function _chMeGuard(', 'function _chMeCheck(']) {
  const f = grabFn(code, sig);
  if (!f.startsWith('FN NOT FOUND')) { console.log('\n--- ' + sig + ' ---\n' + f); }
}

console.log('\n===== 常量定义（DISCLAIM/ALLOW/BAN/RISK/QUAD） =====');
for (const m of code.matchAll(/var\s+(CH_ME_[A-Z_]+)\s*=/g)) {
  const line = code.slice(0, m.index).split('\n').length;
  const i = m.index; let j = code.indexOf(';', i); if (j < 0) j = i + 200;
  console.log('L' + line + ' ' + code.slice(i, Math.min(j + 1, i + 400)));
}

console.log('\n===== C 级 8 项完整种子对象 =====');
const sm = code.match(/var CH_MODEL_RULES_SEED=(\[[\s\S]*?\]);/);
if (sm) { const seeds = JSON.parse(sm[1]); for (const r of seeds.filter(r => r.evidence === 'C')) console.log(JSON.stringify(r)); }
