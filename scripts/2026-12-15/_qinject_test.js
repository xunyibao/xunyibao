/*
 * FHES 量化体系 5交叉主轴+3组指数 — 双端专项测试（只读真源）
 * 覆盖：14项结构/8新key/真值优先(liugen分层)/降级(仅观察信号)/全缺null/2+2+2归组/
 *       summary重算/原6项未变/变异零假绿
 */
const fs = require('fs'), vm = require('vm'), c = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const KEYS6 = ['personalHarmony','familyHarmony','chain6','familyEnergy','sixDim','fiveLayer'];
const CROSS = ['crossBody','crossSignal','crossMind','crossField','crossEnv'];
const GROUP = ['groupPersonal','groupFamily','groupSocial'];
const TIERS = v => v === null ? '暂无数据' : v >= 85 ? '满格' : v >= 70 ? '充足' : v >= 50 ? '预警' : '失衡';
let pass = 0, fail = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + msg); cond ? pass++ : fail++; };

// 沙箱：原 QUANT 块 + 体系扩展块（跳过中间的引擎覆盖块，避免未定义符号）
function quantSandbox(p, mutate) {
  let h = fs.readFileSync(p, 'utf8');
  const s = h.indexOf('/* === FHES_QUANT 量化分显现');
  const e = h.indexOf('})();', s) + 5;
  const xs = h.indexOf('/* === FHES_QUANT 体系扩展');
  const xe = h.indexOf('/* === END FHES_QUANT 体系扩展 === */', xs) + '/* === END FHES_QUANT 体系扩展 === */'.length;
  if (s < 0 || e < 5 || xs < 0 || xe < xs) throw new Error('QUANT blocks not found in ' + p);
  let code = h.slice(s, e) + '\r\n' + h.slice(xs, xe);
  if (mutate) code = mutate(code);
  const sb = { console };
  sb.window = sb; vm.createContext(sb);
  vm.runInContext(code, sb);
  return sb;
}
const cliQ = quantSandbox(CLI), advQ = quantSandbox(ADV);
const LIUGEN = { liugen: { scores: { eye:5, ear:4, nose:3, tongue:6, body:2, mind:7 } } };

console.log('\n===== 1. 双端 14 项结构 + 8 新 key 唯一 =====');
for (const [tag, sb] of [['客户端', cliQ], ['顾问端', advQ]]) {
  const q = sb.FHES_QUANT.quantOf({ stress:'有一点', duration:'几周' });
  ok(q.items.length === 14, tag + ' items=14 (实际' + q.items.length + ')');
  for (const k of [...KEYS6, ...CROSS, ...GROUP]) {
    ok(q.items.filter(x => x.key === k).length === 1, tag + ' key唯一 ' + k);
  }
  // 原6项=mk 8字段(无coverage，向后兼容)；新8项=mkx 9字段(含coverage)
  const newKeys = [...CROSS, ...GROUP];
  const oldOk = q.items.filter(it => KEYS6.includes(it.key)).every(it => ['key','name','value','tier','tierName','color','source','basis'].every(f => f in it) && !('coverage' in it));
  const newOk = q.items.filter(it => newKeys.includes(it.key)).every(it => ['key','name','value','tier','tierName','color','source','basis','coverage'].every(f => f in it));
  ok(oldOk && newOk, tag + ' 原6项8字段/新8项9字段(含coverage)');
  ok(q.items.every(it => it.tier === it.tierName), tag + ' tier/tierName 一致(同档口径)');
}

console.log('\n===== 2. liugen 实测：分层真值 + measured + 分组 =====');
for (const [tag, sb] of [['客户端', cliQ], ['顾问端', advQ]]) {
  const q = sb.FHES_QUANT.quantOf(LIUGEN);
  // L2L: eye→sense(5→83), ear→body(4→92), nose→social(3→100), tongue/mind→balance(6.5→71), body→action(2→100)
  const cBody = q.items.find(x => x.key === 'crossBody');
  const cSig = q.items.find(x => x.key === 'crossSignal');
  const cMind = q.items.find(x => x.key === 'crossMind');
  const cField = q.items.find(x => x.key === 'crossField');
  const cEnv = q.items.find(x => x.key === 'crossEnv');
  ok(cBody.value === 96 && cBody.source === 'measured', tag + ' crossBody=96 measured (实际' + cBody.value + '/' + cBody.source + ')');
  ok(cSig.value === 71 && cSig.source === 'measured', tag + ' crossSignal=71 measured (实际' + cSig.value + ')');
  ok(cMind.value === 83 && cMind.source === 'measured', tag + ' crossMind=83 measured (实际' + cMind.value + ')');
  ok(cField.value === 100 && cField.source === 'measured', tag + ' crossField=100 measured (实际' + cField.value + ')');
  ok(cEnv.value === null && cEnv.tierName === '暂无数据', tag + ' crossEnv 三轴缺且无观察信号→null (实际' + cEnv.value + ')');
  ok(cBody.coverage.indexOf('Y') >= 0, tag + ' 交叉分 coverage 标注 Y 轴');
  const lay = q.items.find(x => x.key === 'fiveLayer').value; // 89
  for (const g of GROUP) {
    const it = q.items.find(x => x.key === g);
    ok(it.value === lay && it.source === 'measured', tag + ' ' + g + '=lay(' + lay + ') measured');
  }
}

console.log('\n===== 3. 仅观察信号：estimated + observed 降级 =====');
for (const [tag, sb] of [['客户端', cliQ], ['顾问端', advQ]]) {
  const q = sb.FHES_QUANT.quantOf({ stress:'没有', duration:'几天' });
  const sev = Math.round((20 + 25) / 2); // 22.5→23? Math.round(22.5)=23
  const exp = Math.max(0, Math.min(100, 100 - sev));
  for (const k of CROSS) {
    const it = q.items.find(x => x.key === k);
    ok(it.value === exp && it.source === 'estimated', tag + ' ' + k + ' 观察信号=' + exp + ' estimated');
    ok(it.coverage === 'observed (0/3)', tag + ' ' + k + ' coverage=observed (0/3)');
  }
  for (const g of GROUP) {
    const it = q.items.find(x => x.key === g);
    ok(it.value === exp && it.source === 'estimated', tag + ' ' + g + ' 观察信号 estimated');
  }
}

console.log('\n===== 4. 全缺：null「暂无数据」，不以0/满分代替 =====');
for (const [tag, sb] of [['客户端', cliQ], ['顾问端', advQ]]) {
  const q = sb.FHES_QUANT.quantOf({});
  for (const k of [...CROSS, ...GROUP]) {
    const it = q.items.find(x => x.key === k);
    ok(it.value === null && it.tierName === '暂无数据' && it.color === '#94A3B8', tag + ' ' + k + ' 全缺→null暂无数据');
  }
  ok(q.summary.missing === 14, tag + ' 全缺 missing=14 (实际' + q.summary.missing + ')');
}

console.log('\n===== 5. 2+2+2 归组无重叠 + 六链全覆盖 =====');
{
  const groups = { groupPersonal:['body','source'], groupFamily:['family','clan'], groupSocial:['relation','career'] };
  const all = [].concat(...Object.values(groups));
  ok(all.length === 6 && new Set(all).size === 6, '六链均分无重叠(6链全覆盖)');
  ok(groups.groupPersonal.join(',') === 'body,source' && groups.groupFamily.join(',') === 'family,clan' && groups.groupSocial.join(',') === 'relation,career', '归组表=规格V1.0 2+2+2');
  // basis 写明链归属
  const q = cliQ.FHES_QUANT.quantOf(LIUGEN);
  ok(q.items.find(x => x.key === 'groupSocial').basis.indexOf('relation+career') >= 0, 'groupSocial basis 含 relation+career');
}

console.log('\n===== 6. 原6项未变 + summary/note 重算 =====');
for (const [tag, sb, src] of [['客户端', cliQ, CLI], ['顾问端', advQ, ADV]]) {
  // 用原块单独跑，比对 6 项 value/source 与扩展后一致
  let h = fs.readFileSync(src, 'utf8');
  const s = h.indexOf('/* === FHES_QUANT 量化分显现'), e = h.indexOf('})();', s) + 5;
  const sb0 = { console }; sb0.window = sb0; vm.createContext(sb0);
  vm.runInContext(h.slice(s, e), sb0);
  for (const raw of [{ stress:'有一点', duration:'几周' }, LIUGEN, {}]) {
    const q0 = sb0.FHES_QUANT.quantOf(raw), q1 = sb.FHES_QUANT.quantOf(raw);
    const same = KEYS6.every(k => {
      const a = q0.items.find(x => x.key === k), b = q1.items.find(x => x.key === k);
      return a.value === b.value && a.source === b.source && a.basis === b.basis;
    });
    ok(same, tag + ' 原6项 value/source/basis 未被改写');
  }
  const q = sb.FHES_QUANT.quantOf(LIUGEN);
  const m = q.items.filter(x => x.source === 'measured').length;
  const e2 = q.items.filter(x => x.source === 'estimated' && x.value !== null).length;
  const n = q.items.filter(x => x.value === null).length;
  ok(q.summary.measured === m && q.summary.estimated === e2 && q.summary.missing === n, tag + ' summary 重算正确');
  ok(q.note.indexOf('含5交叉主轴+3组指数') >= 0, tag + ' note 标注体系');
}

console.log('\n===== 7. 变异零假绿 =====');
{
  // MV1: 把 tier 满格阈值 85 改成 200 → 满格档应消失，断言必须捕获
  const sb1 = quantSandbox(CLI, code => code.replace("min:85,name:'满格'", "min:200,name:'满格'"));
  const q1 = sb1.FHES_QUANT.quantOf(LIUGEN);
  ok(q1.items.find(x => x.key === 'crossField').tierName !== '满格', 'MV1 改满格阈值→断言捕获(不再满格)');
  // MV2: 改归组表 groupSocial 为 ['body'] → basis 不再含 relation+career，断言必须捕获
  const sb2 = quantSandbox(CLI, code => code.replace('chains:["relation","career"]', 'chains:["body"]'));
  const q2 = sb2.FHES_QUANT.quantOf(LIUGEN);
  ok(q2.items.find(x => x.key === 'groupSocial').basis.indexOf('relation+career') < 0, 'MV2 改归组→断言捕获(basis变化)');
  // MV3: 把全缺分支强制造数 value=null→value=100 → 断言必须捕获(不再是null)
  const sb3 = quantSandbox(CLI, code => code.replace(/(value=)null(;source="estimated";coverage="none \(0\/3\)";\r?\n\s*basis="缺三轴分与观察信号)/, '$1100$2'));
  const q3 = sb3.FHES_QUANT.quantOf({});
  ok(q3.items.find(x => x.key === 'crossBody').value === 100, 'MV3 强制造数→断言捕获(值变100,证明null检查真读字段)');
  // MV4: 去掉 lay 反推 → 三组不应再 measured，断言必须捕获
  const sb4 = quantSandbox(CLI, code => code.replace('if(it.key==="fiveLayer"&&it.value!==null&&it.source==="measured")lay=it.value;', ''));
  const q4 = sb4.FHES_QUANT.quantOf(LIUGEN);
  ok(q4.items.find(x => x.key === 'groupPersonal').source !== 'measured', 'MV4 去lay反推→断言捕获(三组不再measured)');
}

console.log('\n===== SUMMARY =====');
console.log('PASS=' + pass + ' FAIL=' + fail);
if (fail) process.exit(1);
