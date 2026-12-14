const fs = require('fs');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const h = fs.readFileSync(ADV, 'utf8');
function grabFn(sig) {
  const i = h.indexOf(sig); if (i < 0) return 'NOT FOUND: ' + sig;
  let d = 0, s = false;
  for (let k = i; k < h.length; k++) { const c = h[k]; if (c === '{') { d++; s = true; } else if (c === '}') { d--; if (s && d === 0) return h.slice(i, k + 1); } }
  return 'boundary fail';
}
function grabVar(sig) {
  const i = h.indexOf(sig); if (i < 0) return 'NOT FOUND: ' + sig;
  // 找配对 ; 或 行尾
  let j = i; let depth = 0, quote = null;
  for (; j < h.length; j++) { const c = h[j]; if (quote) { if (c === quote && h[j-1] !== '\\') quote = null; continue; } if (c === '"' || c === "'") { quote = c; continue; } if (c === '[' || c === '{') depth++; else if (c === ']' || c === '}') { depth--; if (depth < 0) break; } else if (c === ';' && depth === 0) break; }
  return h.slice(i, j + 1);
}
for (const sig of ['function meRiskView(', 'var CHAIN6=', 'var ENERGY_LAYERS=', 'var QW_TO_SPEC=', 'var EVAL_SIGNALS=', 'var ALGO_DEF=']) {
  const v = sig.startsWith('function') ? grabFn(sig) : grabVar(sig);
  console.log('\n===== ' + sig + ' (len=' + v.length + ') =====');
  console.log(v.slice(0, 900).replace(/\r?\n/g, ' '));
}
