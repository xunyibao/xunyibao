// 顾问端 B19 补齐文案字段：只改 MODEL_RULES_SEED 内 19 个 B 级对象的 path/breakKey/layer
const fs = require('fs'), c = require('crypto');
const TARGET = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BASE_MD5 = '6d1514fc28e8dbcd42fa755fbe2e2ebe';

// 与客户端逐字一致的补齐内容
const FILL = {
  S03: { path: ['气', '行'], breakKey: '气行耗散', layer: ['精力状态'] },
  S05: { path: ['形', '气'], breakKey: '形气不通', layer: ['疼痛体感'] },
  S06: { path: ['气', '息'], breakKey: '气机不畅', layer: ['呼吸状态'] },
  S08: { path: ['气', '代谢'], breakKey: '气化失度', layer: ['代谢状态'] },
  S09: { path: ['气', '卫'], breakKey: '卫气不固', layer: ['免疫状态'] },
  S10: { path: ['神', '觉'], breakKey: '神不聚焦', layer: ['认知状态'] },
  S11: { path: ['社', '情'], breakKey: '社缘退缩', layer: ['关系状态'] },
  S12: { path: ['行', '意'], breakKey: '行意不足', layer: ['动力状态'] },
  S13: { path: ['神', '志'], breakKey: '神志无依', layer: ['意义状态'] },
  S16: { path: ['环', '境'], breakKey: '环境失谐', layer: ['适应状态'] },
  S18: { path: ['环', '时'], breakKey: '时序不应', layer: ['节律状态'] },
  S19: { path: ['形', '行'], breakKey: '形体少动', layer: ['活动状态'] },
  S22: { path: ['形', '养'], breakKey: '形养偏颇', layer: ['营养状态'] },
  S26: { path: ['气', '神'], breakKey: '气逆于上', layer: ['头部状态'] },
  S27: { path: ['气', '形'], breakKey: '气形俱弱', layer: ['体能状态'] },
  S28: { path: ['行', '形'], breakKey: '行用不足', layer: ['活动状态'] },
  S32: { path: ['神', '目'], breakKey: '神耗于目', layer: ['视觉状态'] },
  S33: { path: ['形', '骨'], breakKey: '形体失正', layer: ['体态状态'] },
  S34: { path: ['气', '环'], breakKey: '气相难复', layer: ['恢复状态'] },
};
const CODE_LIST = Object.keys(FILL);

let buf = fs.readFileSync(TARGET);
const md5 = x => c.createHash('md5').update(x).digest('hex');
if (md5(buf) !== BASE_MD5) { console.error('ABORT: md5 mismatch, expect ' + BASE_MD5 + ' got ' + md5(buf)); process.exit(2); }
let h = buf.toString('utf8');
if ((h.match(/(?<!\r)\n/g) || []).length !== 0) { console.error('ABORT: loneLF!=0'); process.exit(3); }

const seedStart = h.indexOf('MODEL_RULES_SEED');
const demoIdx = h.indexOf('CH_DEMO_GATE', seedStart);
if (!(seedStart >= 0 && demoIdx > seedStart)) { console.error('ABORT: seed/gate anchor'); process.exit(4); }
let seed = h.slice(seedStart, demoIdx);
let changed = 0, report = [];

for (const code of CODE_LIST) {
  const f = FILL[code];
  const at = seed.indexOf('"c":"' + code + '"');
  if (at < 0) { console.error('ABORT: ' + code + ' not found'); process.exit(5); }
  const nx = seed.indexOf('"c":"S', at + 10);
  const segEnd = nx > at ? nx : at + 1200;
  let obj = seed.slice(at, segEnd);
  // 前置确认：B 级且三项为空、五项生效字段已到位
  if (!/"evidence":"B"/.test(obj)) { console.error('ABORT: ' + code + ' not B'); process.exit(6); }
  if (!/"state":"active","enabled":true/.test(obj)) { console.error('ABORT: ' + code + ' not active/true'); process.exit(7); }
  if (!/"caseIds":\["MC_\d{4}"\]/.test(obj)) { console.error('ABORT: ' + code + ' caseIds not set'); process.exit(8); }
  if (!/"path":\[\],"breakKey":"","layer":\[\]/.test(obj)) { console.error('ABORT: ' + code + ' three fields not empty (re-run blocked or unexpected)'); process.exit(9); }

  const before = obj;
  obj = obj.replace('"path":[],"breakKey":"","layer":[]',
    '"path":[' + f.path.map(x => JSON.stringify(x)).join(',') + '],"breakKey":' + JSON.stringify(f.breakKey) + ',"layer":[' + f.layer.map(x => JSON.stringify(x)).join(',') + ']');
  if (obj === before) { console.error('ABORT: ' + code + ' no change'); process.exit(10); }
  const expect = '"path":[' + f.path.map(x => JSON.stringify(x)).join(',') + '],"breakKey":' + JSON.stringify(f.breakKey) + ',"layer":[' + f.layer.map(x => JSON.stringify(x)).join(',') + ']';
  if (!obj.includes(expect)) { console.error('ABORT: ' + code + ' verify failed'); process.exit(11); }

  seed = seed.slice(0, at) + obj + seed.slice(segEnd);
  changed++;
  report.push(code + ' -> ' + f.path.join('·') + ' / ' + f.breakKey + ' / ' + f.layer.join('·'));
}
if (changed !== 19) { console.error('ABORT: changed=' + changed); process.exit(12); }

const newH = h.slice(0, seedStart) + seed + h.slice(demoIdx);
if ((newH.match(/(?<!\r)\n/g) || []).length !== 0) { console.error('ABORT: loneLF introduced'); process.exit(13); }
if (!newH.includes('/* === CH_DEMO_GATE') || !newH.includes('/* === END CH_DEMO_GATE === */')) { console.error('ABORT: demo block lost'); process.exit(14); }
if (!newH.includes('function consModelExplain(sid,ctx){')) { console.error('ABORT: consModelExplain lost'); process.exit(15); }

const newBuf = Buffer.from(newH, 'utf8');
fs.writeFileSync(TARGET, newBuf);
const after = fs.readFileSync(TARGET);
console.log('APPLIED changed=' + changed);
console.log('OLD md5=' + BASE_MD5 + ' bytes=' + buf.length);
console.log('NEW md5=' + md5(after) + ' bytes=' + after.length);
console.log(report.join('\n'));
