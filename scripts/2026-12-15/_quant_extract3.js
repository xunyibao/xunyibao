const fs = require('fs');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const h = fs.readFileSync(ADV, 'utf8');
function dump(label, re, span, max) {
  console.log('\n===== ' + label + ' =====');
  let m, n = 0;
  const r = new RegExp(re, 'g');
  while ((m = r.exec(h)) && n < (max || 8)) {
    n++;
    console.log('@' + m.index + ': ' + h.slice(m.index, m.index + (span || 160)).replace(/\r?\n/g, ' '));
  }
}
dump('indices 赋值/生成', 'indices\\s*[:=]\\s*\\[|indices\\s*=\\s*\\w+\\(|\\.indices\\s*=', 180, 12);
dump('harmony 赋值计算', 'harmony\\s*[:=]', 160, 12);
dump('和谐指数 UI 标签', "idx_harmony|关系温度|身心和谐|个人和谐|家庭和谐", 120, 12);
dump('六维计算', '六维|sixDim|dim6|familyDim|家道', 160, 10);
dump('五层计算', 'fiveLayer|五层能量|layerScore|LAYER_SCORE|ENERGY_LAYERS', 180, 10);
dump('家庭能量场', '家庭能量场|familyEnergy|familyField|能量场得分', 180, 10);
dump('个人和谐', '个人和谐|personalHarmony|selfHarmony', 180, 10);
