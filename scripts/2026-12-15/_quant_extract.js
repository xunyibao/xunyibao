// 只读取证：双端真源里量化指标的实现现状 + 截图面板渲染函数
const fs = require('fs');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

const KEYS = [
  'harmony', '和谐', '个人和谐', '家庭和谐',
  'ALGO', 'indices', 'QW_TO_SPEC', '六指数',
  'CHAIN6', 'chainKeyOfSid', '六链',
  'ENERGY_LAYERS', '五层', '五层能量',
  '家道六维', '六维', 'EVAL_SIGNALS',
  '家庭能量场', '能量场', 'familyEnergy',
  '详情与解释预览', '研判状态', '生命周期', 'R>C>Q>N', 'needManualReview',
];
for (const [tag, p] of [['客户端', CLI], ['顾问端', ADV]]) {
  const h = fs.readFileSync(p, 'utf8');
  console.log('\n========== ' + tag + ' (bytes=' + h.length + ') ==========');
  for (const k of KEYS) {
    const n = h.split(k).length - 1;
    if (n > 0) console.log('  ' + k + ' ×' + n);
  }
}

// 截图面板：定位「详情与解释预览」附近的渲染函数
const h = fs.readFileSync(ADV, 'utf8');
console.log('\n========== 顾问端「详情与解释预览」上下文 ==========');
let i = h.indexOf('详情与解释预览');
console.log('indexOf=' + i);
if (i >= 0) console.log(h.slice(i - 300, i + 500).replace(/\r?\n/g, ' '));
// 找叠加渲染函数名
const i2 = h.indexOf('研判状态');
console.log('\n「研判状态」indexOf=' + i2);
if (i2 >= 0) console.log(h.slice(i2 - 500, i2 + 400).replace(/\r?\n/g, ' '));

// 找 consModelExplain 的调用点（详情预览怎么拿 ex）
console.log('\n========== consModelExplain 调用点 ==========');
let idx = -1, n = 0;
while ((idx = h.indexOf('consModelExplain(', idx + 1)) >= 0 && n < 8) {
  n++;
  console.log('#' + n + ' @' + idx + ': ' + h.slice(idx - 120, idx + 160).replace(/\r?\n/g, ' '));
}
