const fs = require('fs');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const h = fs.readFileSync(ADV, 'utf8');
function grabFn(sig) {
  const i = h.indexOf(sig); if (i < 0) return 'NOT FOUND: ' + sig;
  let d = 0, s = false;
  for (let k = i; k < h.length; k++) { const c = h[k]; if (c === '{') { d++; s = true; } else if (c === '}') { d--; if (s && d === 0) return h.slice(i, k + 1); } }
  return 'boundary fail';
}
for (const sig of [
  'function calcLayerScores(', 'function calcIndices(', 'function computeIdx(', 'function calcIx(',
  'function normChain6(', 'function ixScore(', 'function scoreIndices(', 'function calcSixIndex(',
  'function consLiugenRadarHtml(', 'function meDetailHtml(', 'function consModelExplain(',
]) {
  const fn = grabFn(sig);
  console.log('\n===== ' + sig + ' (len=' + fn.length + ') =====');
  console.log(fn.slice(0, 500).replace(/\r?\n/g, ' '));
}
// 找所有 function 名含 Index/Indices/Ix/Layer/Chain/Score/Harmony
console.log('\n===== 候选函数名 =====');
const re = /function\s+(\w*(?:[Ii]ndex|[Ii]ndices|\bIx\b|Layer|Chain|Score|Harmony|Energy|Harm)\w*)\s*\(/g;
let m; const names = new Set();
while ((m = re.exec(h))) names.add(m[1]);
console.log([...names].join(', '));
