const fs = require('fs');
const P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const h = fs.readFileSync(P, 'utf8');
function show(label, token, len) {
  const i = h.indexOf(token);
  console.log('\n=== ' + label + ' — [' + token + '] @' + i + ' ===');
  if (i < 0) return console.log('  NOT FOUND');
  console.log(h.slice(i, i + (len || 420)).replace(/\r?\n/g, ' '));
}
show('gateScore 六维产分', 'function gateScore');
show('calcLayerScores 五层聚合', 'function calcLayerScores');
show('安和度换算', '((avg-3)/12)', 220);
show('normChain6 六链关注度', 'function normChain6');
show('v36IndexTier 判定档位', 'function v36IndexTier');
show('六维关注度 0.6/0.4', '0.6*', 260);
show('deriveHunpoTen 十维', 'function deriveHunpoTen');
show('CHAIN6 定义', 'CHAIN6=', 700);
show('CHAIN6 var 定义', 'var CHAIN6', 700);
show('QW_TO_SPEC 六指数', 'QW_TO_SPEC=', 700);
show('famIdx 家庭指数计算', 'function famIdxCal');
show('famIdx 计算2', 'function calcFamIdx');
// CHAIN6 链 key 计数
const m = h.match(/var CHAIN6\s*=\s*\[([\s\S]{0,1600}?)\];/);
if (m) {
  const keys = m[1].match(/k:"(body|source|relation|family|clan|career)"/g) || [];
  console.log('\n=== CHAIN6 六链 key 命中 ===\n  ' + keys.join(' , ') + '  (count=' + keys.length + ')');
}
console.log('\n=== 关键计数 ===');
for (const k of ['gateScore','calcLayerScores','normChain6','v36IndexTier','deriveHunpoTen','HUNPO_KEYS','HUNPO_34_MAP','ENERGY_LAYERS','LIUGEN_TEST','famIdxDetail','renderFamIdxDetail']) {
  console.log('  ' + k + ' = ' + (h.split(k).length - 1));
}
