// B级19项补齐生效：只改客户端 CH_MODEL_RULES_SEED 内 19 个 B 级对象字段，不动判据/演示块/A7/C8
const fs = require('fs'), c = require('crypto');
const TARGET = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BASE_MD5 = 'e77e3cee717193013e7110131e8f0445';

// 19 项补齐内容（S码 -> {path:[..], breakKey, layer:[..]}）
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

// 重复注入保护：若 B 级已有 active/true，拒绝再次执行
const demoIdx = h.indexOf('CH_DEMO_GATE');
const seedStart = h.indexOf('CH_MODEL_RULES_SEED');
if (!(seedStart >= 0 && demoIdx > seedStart)) { console.error('ABORT: seed/gate anchors not found'); process.exit(3); }

const loneLF = (h.match(/(?<!\r)\n/g) || []).length;
if (loneLF !== 0) { console.error('ABORT: unexpected loneLF=' + loneLF); process.exit(4); }

const seedEnd = demoIdx;
let seed = h.slice(seedStart, seedEnd);
let changed = 0;
const report = [];

for (const code of CODE_LIST) {
  const f = FILL[code];
  const mcId = 'MC_' + code.slice(1).padStart(4, '0'); // S03 -> MC_0003
  // 定位该 B 级对象：从 "c":"Sxx" 起，到本对象结束的 }（用 evidence:"B" 确认）
  const cTok = '"c":"' + code + '"';
  const at = seed.indexOf(cTok);
  if (at < 0) { console.error('ABORT: ' + code + ' not found in seed'); process.exit(5); }
  // 对象边界：找下一个 "c":"S 或 "c":" 之前的最近 }（简单起见截到下一个 "c":"）
  const nextC = seed.indexOf('"c":"S', at + cTok.length);
  const segEnd = nextC > at ? nextC : at + 1200;
  let obj = seed.slice(at, segEnd);
  if (!/"evidence":"B"/.test(obj)) { console.error('ABORT: ' + code + ' evidence not B'); process.exit(6); }
  // 已补齐检测
  if (/"state":"active"/.test(obj) && /"enabled":true/.test(obj)) { console.error('ABORT: ' + code + ' already active (re-run blocked)'); process.exit(7); }

  const before = obj;
  // 1) state draft->active（本对象内精确）
  obj = obj.replace('"state":"draft"', '"state":"active"');
  // 2) enabled false->true
  obj = obj.replace('"enabled":false', '"enabled":true');
  // 3) caseIds [] -> ["MC_00xx"]
  obj = obj.replace('"caseIds":[]', '"caseIds":["' + mcId + '"]');
  // 4) path [] -> 中文词数组
  obj = obj.replace('"path":[]', '"path":[' + f.path.map(x => JSON.stringify(x)).join(',') + ']');
  // 5) breakKey "" -> 断点词
  obj = obj.replace('"breakKey":""', '"breakKey":' + JSON.stringify(f.breakKey));
  // 6) layer [] -> 承载层词数组
  obj = obj.replace('"layer":[]', '"layer":[' + f.layer.map(x => JSON.stringify(x)).join(',') + ']');

  if (obj === before) { console.error('ABORT: ' + code + ' no change made'); process.exit(8); }
  // 校验 6 项都到位
  const need = [
    /"state":"active"/, /"enabled":true/, /"caseIds":\["MC_\d{4}"\]/,
    new RegExp('"path":\\[' + f.path.map(() => '"[^"]+"').join(',') + '\\]'),
    '"breakKey":"' + f.breakKey + '"',
    new RegExp('"layer":\\[' + f.layer.map(() => '"[^"]+"').join(',') + '\\]'),
  ];
  for (const re of need) {
    const ok = typeof re === 'string' ? obj.includes(re) : re.test(obj);
    if (!ok) { console.error('ABORT: ' + code + ' field verify failed: ' + re); process.exit(9); }
  }
  seed = seed.slice(0, at) + obj + seed.slice(segEnd);
  changed++;
  report.push(code + ' -> ' + mcId + ' / ' + f.path.join('·') + ' / ' + f.breakKey + ' / ' + f.layer.join('·'));
}

if (changed !== 19) { console.error('ABORT: changed=' + changed + ' expect 19'); process.exit(10); }

const newH = h.slice(0, seedStart) + seed + h.slice(seedEnd);
// 全局不变量
if (newH.includes('"state":"draft","enabled":false') && CODE_LIST.some(code => {
  const s2 = newH.indexOf('"c":"' + code + '"');
  return s2 >= 0 && /"state":"draft","enabled":false/.test(newH.slice(s2, s2 + 400));
})) { console.error('ABORT: some B still draft'); process.exit(11); }
const newLone = (newH.match(/(?<!\r)\n/g) || []).length;
if (newLone !== 0) { console.error('ABORT: loneLF introduced ' + newLone); process.exit(12); }
if (!newH.includes('<script id="chatModelScript">') || !newH.includes('window.chatModelExplain=chModelExplain;')) { console.error('ABORT: export anchor lost'); process.exit(13); }
if (!newH.includes('/* === CH_DEMO_GATE') || !newH.includes('/* === END CH_DEMO_GATE === */')) { console.error('ABORT: demo gate block lost'); process.exit(14); }

const newBuf = Buffer.from(newH, 'utf8');
fs.writeFileSync(TARGET, newBuf);
const after = fs.readFileSync(TARGET);
console.log('APPLIED changed=' + changed);
console.log('OLD md5=' + BASE_MD5 + ' bytes=' + buf.length);
console.log('NEW md5=' + md5(after) + ' bytes=' + after.length);
console.log(report.join('\n'));
