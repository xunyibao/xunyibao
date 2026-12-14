// 只读取证：顾问端 B19 六字段真实状态 + 文案拼接链路 + 与客户端补齐内容差异
const fs = require('fs'), c = require('crypto');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const B19 = ['S03','S05','S06','S08','S09','S10','S11','S12','S13','S16','S18','S19','S22','S26','S27','S28','S32','S33','S34'];

function parseSeed(h) {
  // 顾问端种子常量名探测
  let key = null;
  for (const k of ['MODEL_RULES_SEED', 'fhesModelSeed', 'ME_MODEL_RULES_SEED', 'CH_MODEL_RULES_SEED']) {
    if (h.indexOf(k) >= 0) { key = k; break; }
  }
  if (!key) return { key: null, rows: [] };
  const s = h.indexOf(key);
  const seg = h.slice(s, s + 300000);
  const idx = [...seg.matchAll(/"c":"(S\d{1,2})"/g)].map(m => ({ id: m[1], i: m.index }));
  const rows = [];
  for (let k = 0; k < idx.length; k++) {
    const part = seg.slice(idx[k].i, (k + 1 < idx.length ? idx[k + 1].i : idx[k].i + 900));
    const get = re => { const m = part.match(re); return m ? m[1] : ''; };
    rows.push({
      id: idx[k].id,
      ev: get(/"evidence":"([A-C])"/), st: get(/"state":"(\w+)"/), en: get(/"enabled":(true|false)/),
      src: get(/"source":"([^"]*)"/) ? 'Y' : 'N', caseIds: get(/"caseIds":\[([^\]]*)\]/),
      path: get(/"path":\[([^\]]*)\]/), breakKey: get(/"breakKey":"([^"]*)"/), layer: get(/"layer":\[([^\]]*)\]/),
    });
  }
  return { key, rows };
}
const advBuf = fs.readFileSync(ADV);
console.log('ADV md5=' + c.createHash('md5').update(advBuf).digest('hex').slice(0,8) + ' bytes=' + advBuf.length);
const adv = parseSeed(advBuf.toString('utf8'));
const cli = parseSeed(fs.readFileSync(CLI, 'utf8'));
console.log('ADV seed key=' + adv.key + ' rows=' + adv.rows.length + ' | CLI seed key=' + cli.key + ' rows=' + cli.rows.length);
const advMap = {}; adv.rows.forEach(r => advMap[r.id] = r);
const cliMap = {}; cli.rows.forEach(r => cliMap[r.id] = r);

console.log('\n=== B19 顾问端 vs 客户端（cli已补齐）===');
for (const id of B19) {
  const a = advMap[id] || {}, l = cliMap[id] || {};
  console.log([
    id,
    'ADV:' + (a.ev||'?') + '/' + (a.st||'?') + '/' + (a.en||'?') + '/src=' + (a.src||'?') + '/case=[' + (a.caseIds||'') + ']/p=' + (a.path||'-') + '/bk=' + (a.breakKey||'-') + '/ly=' + (a.layer||'-'),
    'CLI:' + (l.st||'?') + '/' + (l.en||'?') + '/case=[' + (l.caseIds||'') + ']/p=' + (l.path||'-') + '/bk=' + (l.breakKey||'-') + '/ly=' + (l.layer||'-'),
  ].join('\n  '));
}

// 顾问端文案拼接链路
const h = advBuf.toString('utf8');
const qi = h.indexOf('function consModelExplain(sid,ctx){');
console.log('\n=== 顾问端 consModelExplain 文案拼接片段 ===');
const fn = h.slice(qi, qi + 5000);
const pi = fn.indexOf('var path=');
console.log(fn.slice(pi, pi + 400).replace(/\r?\n/g, ' '));
console.log('\n=== 顾问端 CH_DEMO_GATE 存在=' + h.includes('CH_DEMO_GATE') + ' ===');
