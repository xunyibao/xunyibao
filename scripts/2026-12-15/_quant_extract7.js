const fs = require('fs');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const h = fs.readFileSync(ADV, 'utf8');
// 客户数据里量化分的真实字段
for (const k of ['cloudLiugen', 'cloudIndices', 'cloudChain6', 'cloudDim6', 'cloudFiveLayer', 'cloudHarmony', 'layerScores', 'ixScores', 'idx_', 'cloudEval', 'cloudSixDim']) {
  const n = h.split(k).length - 1;
  console.log(k + ' ×' + n);
}
console.log('\n--- cloudLiugen 结构 ---');
let i = h.indexOf('cloudLiugen='); if (i < 0) i = h.indexOf('cloudLiugen:');
console.log(i >= 0 ? h.slice(i, i + 300).replace(/\r?\n/g, ' ') : 'NOT FOUND');
console.log('\n--- indices 对象字段（常见 key）---');
for (const k of ['indices.harmony', 'ix.harmony', 'sixIndex', 'v36Index', 'calcIndexFrom', 'recalcClientScore(']) {
  const j = h.indexOf(k); console.log(k + ' @' + j + (j >= 0 ? ': ' + h.slice(j, j + 140).replace(/\r?\n/g, ' ') : ''));
}
console.log('\n--- 顾问端客户详情数据来源函数 ---');
console.log([...new Set([...h.matchAll(/function\s+(cons\w+|load\w+|get\w+)\s*\(/g)].map(m => m[1]))].filter(x => /Client|Detail|Eval|Score|Report|Data/i.test(x)).join(', '));
