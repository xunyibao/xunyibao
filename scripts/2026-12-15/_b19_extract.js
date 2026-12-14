// 只读取证：两端 B19 字段 + 客户端解释链路 + 演示通道覆盖逻辑
const fs = require('fs');
const cli = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const adv = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

function parseSeed(h, seedKey, stopKey) {
  const s = h.indexOf(seedKey);
  const g = h.indexOf(stopKey, s);
  const seg = h.slice(s, g > s ? g : s + 200000);
  const idx = [...seg.matchAll(/"c":"(S\d{1,2})"/g)].map(m => ({ id: m[1], i: m.index }));
  const rows = [];
  for (let k = 0; k < idx.length; k++) {
    const part = seg.slice(idx[k].i, (k + 1 < idx.length ? idx[k + 1].i : idx[k].i + 900));
    const get = re => { const m = part.match(re); return m ? m[1] : ''; };
    rows.push({
      id: idx[k].id,
      sid: get(/"sid":"([^"]*)"/),
      ev: get(/"evidence":"([A-C])"/),
      st: get(/"state":"(\w+)"/),
      en: get(/"enabled":(true|false)/),
      src: get(/"source":"([^"]*)"/),
      caseIds: get(/"caseIds":\[([^\]]*)\]/),
      path: get(/"path":\[([^\]]*)\]/),
      breakKey: get(/"breakKey":"([^"]*)"/),
      layer: get(/"layer":\[([^\]]*)\]/),
    });
  }
  return rows;
}

const cliRows = parseSeed(fs.readFileSync(cli, 'utf8'), 'CH_MODEL_RULES_SEED', 'CH_DEMO_GATE');
const advRows = parseSeed(fs.readFileSync(adv, 'utf8'), 'MODEL_RULES_SEED', 'function consModelExplain');
const advMap = {}; advRows.forEach(r => advMap[r.id] = r);

console.log('=== 客户端 B19 现状 vs 顾问端对齐 ===');
const b = cliRows.filter(r => r.ev === 'B');
console.log('client B count=' + b.length);
b.forEach(r => {
  const a = advMap[r.id] || {};
  console.log([
    r.id,
    'cli:' + r.st + '/' + r.en + '/src=' + (r.src ? 'Y' : 'N') + '/case=[' + r.caseIds + ']' + '/p=' + (r.path ? 'Y' : 'N') + '/bk=' + (r.breakKey ? 'Y' : 'N') + '/ly=' + (r.layer ? 'Y' : 'N'),
    'adv:' + (a.ev || '?') + '/' + (a.st || '?') + '/' + (a.en || '?') + '/case=[' + (a.caseIds || '') + ']' + '/p=' + (a.path ? 'Y' : 'N'),
  ].join('  '));
});

console.log('\n=== 客户端 A7 参考(已生效样本) ===');
cliRows.filter(r => r.ev === 'A').forEach(r => {
  console.log(r.id + ' st=' + r.st + '/' + r.en + '/case=[' + r.caseIds + ']/p=[' + r.path + ']/bk=' + r.breakKey + '/ly=[' + r.layer + ']');
});

console.log('\n=== 顾问端 B19 synthetic 案例ID 明细 ===');
b.forEach(r => console.log(r.id + ' -> [' + (advMap[r.id] || {}).caseIds + ']'));

console.log('\n=== 客户端 _chMeQuad 取值来源 ===');
const h = fs.readFileSync(cli, 'utf8');
const qi = h.indexOf('function _chMeQuad');
console.log(h.slice(qi, qi + 700).replace(/\r?\n/g, ' '));

console.log('\n=== 客户端 CH_DEMO_GATE 覆盖逻辑全文 ===');
const gi = h.indexOf('/* === CH_DEMO_GATE');
const ge = h.indexOf('/* === END CH_DEMO_GATE', gi);
console.log(h.slice(gi, ge).replace(/\r?\n/g, ' ').slice(0, 1800));
