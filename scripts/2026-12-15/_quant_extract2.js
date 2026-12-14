// 只读取证：量化计算函数定义 + ALGO 权重阈值 + raw 结构 + 面板渲染函数边界
const fs = require('fs');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';

function showSnippets(h, sig, max, span) {
  console.log('\n--- ' + sig + ' ---');
  let i = -1, n = 0;
  while ((i = h.indexOf(sig, i + 1)) >= 0 && n < max) {
    n++;
    console.log('  @' + i + ': ' + h.slice(i, i + (span || 180)).replace(/\r?\n/g, ' '));
  }
}
const adv = fs.readFileSync(ADV, 'utf8');
const cli = fs.readFileSync(CLI, 'utf8');

for (const [tag, h] of [['顾问端', adv], ['客户端', cli]]) {
  console.log('\n============ ' + tag + ' ============');
  showSnippets(h, 'var ALGO=', 2, 400);
  showSnippets(h, 'function normChain6', 2, 350);
  showSnippets(h, 'function calcIndices', 2, 300);
  showSnippets(h, 'function deriveIndices', 2, 300);
  showSnippets(h, 'function computeIndices', 2, 300);
  showSnippets(h, 'function familyEnergy', 2, 300);
  showSnippets(h, 'familyEnergyField', 2, 200);
  showSnippets(h, 'function normFiveLayer', 2, 250);
  showSnippets(h, 'function normSixDim', 2, 250);
  showSnippets(h, 'tier1', 1, 250);
  showSnippets(h, 'w:{harmony', 1, 300);
}
