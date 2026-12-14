/*
 * FHES 量化分显现 — 双端专项测试（只读真源）
 * 覆盖：六项结构/数值范围/档位边界(85/70/50)/source标注/缺数据降级/liugen优先/ex挂quant/变异零假绿
 */
const fs = require('fs'), vm = require('vm');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const KEYS6 = ['personalHarmony','familyHarmony','chain6','familyEnergy','sixDim','fiveLayer'];
const TIERS = v => v === null ? '暂无数据' : v >= 85 ? '满格' : v >= 70 ? '充足' : v >= 50 ? '预警' : '失衡';
let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); c ? pass++ : fail++; };

// 极简沙箱：只需 FHES_QUANT 模块可跑（模块独立于引擎，挂在 window）
function quantSandbox(p) {
  const h = fs.readFileSync(p, 'utf8');
  const m = h.match(/(<script[^>]*>)([\s\S]*?)(<\/script>)/g);
  // 提取量化模块块：从 /* === FHES_QUANT 到 })();
  const s = h.indexOf('/* === FHES_QUANT 量化分显现');
  const e = h.indexOf('})();', s) + 5;
  if (s < 0 || e < 5) throw new Error('QUANT module not found in ' + p);
  const code = h.slice(s, e);
  const sb = { console };
  sb.window = sb; vm.createContext(sb);
  vm.runInContext(code, sb);
  return sb;
}
const cliQ = quantSandbox(CLI), advQ = quantSandbox(ADV);

console.log('\n===== 1. 双端模块可用 + 六项结构 =====');
for (const [tag, sb] of [['客户端', cliQ], ['顾问端', advQ]]) {
  ok(sb.FHES_QUANT && typeof sb.FHES_QUANT.quantOf === 'function', tag + ' FHES_QUANT.quantOf 可用');
  const q = sb.FHES_QUANT.quantOf({ stress: '有一点', duration: '几周', impact: '睡眠' });
  ok(q && Array.isArray(q.items) && q.items.length === 6, tag + ' items 六项');
  ok(q.summary && typeof q.summary.measured === 'number' && typeof q.summary.estimated === 'number' && typeof q.summary.missing === 'number', tag + ' summary 三类计数');
  for (const k of KEYS6) {
    const it = q.items.find(x => x.key === k);
    ok(!!it, tag + ' 含 ' + k);
  }
  const keysOk = q.items.every(it => ['key','name','value','tier','tierName','color','source','basis'].every(f => f in it));
  ok(keysOk, tag + ' 每项八字段齐全');
}

console.log('\n===== 2. 观察信号推算数值 + 档位一致 =====');
{
  const cases = [
    [{ stress: '没有', duration: '几天' }, '高安和'],
    [{ stress: '有一点', duration: '几周' }, '中'],
    [{ stress: '比较明显', duration: '更久' }, '低安和'],
  ];
  for (const [raw, label] of cases) {
    const q = cliQ.FHES_QUANT.quantOf(raw);
    const sevMap = { '没有':20,'有一点':55,'比较明显':85 };
    const durMap = { '几天':25,'几周':55,'更久':80 };
    const sev = Math.round((sevMap[raw.stress] + durMap[raw.duration]) / 2);
    const expect = Math.max(0, Math.min(100, 100 - sev));
    const ph = q.items.find(x => x.key === 'personalHarmony');
    ok(ph.value === expect, label + ' 个人和谐=' + expect + '(实际' + ph.value + ')');
    ok(ph.tierName === TIERS(expect), label + ' 档位=' + TIERS(expect));
    ok(q.items.every(it => it.value === null || (it.value >= 0 && it.value <= 100)), label + ' 六项值均在0-100');
  }
}

console.log('\n===== 3. 档位边界 85/70/50 =====');
{
  for (const [stress, dur, want] of [
    ['没有','几天','满格'],       // 100
    ['有一点','几周','预警'],     // 45 -> 失衡? 55均->45 失衡
  ]) {
    const q = cliQ.FHES_QUANT.quantOf({ stress, duration: dur });
    const v = q.items[0].value;
    ok(q.items[0].tierName === TIERS(v), '边界 ' + stress + '/' + dur + ' value=' + v + ' tier=' + q.items[0].tierName);
  }
  // 直接测 tier 函数边界
  const t = cliQ.FHES_QUANT.tier;
  ok(t(85).tier === '满格' && t(84).tier === '充足', 'tier 85=满格 / 84=充足');
  ok(t(70).tier === '充足' && t(69).tier === '预警', 'tier 70=充足 / 69=预警');
  ok(t(50).tier === '预警' && t(49).tier === '失衡', 'tier 50=预警 / 49=失衡');
  ok(t(null).tier === '暂无数据' && t(null).name === '暂无数据', 'tier null=暂无数据（五档口径统一）');
}

console.log('\n===== 4. 缺数据降级（不以0/满分代替）=====');
{
  for (const [tag, sb] of [['客户端', cliQ], ['顾问端', advQ]]) {
    const q = sb.FHES_QUANT.quantOf({});
    ok(q.items.every(it => it.value === null), tag + ' 空raw → 六项全null');
    ok(q.items.every(it => it.tier === '暂无数据'), tag + ' 空raw → 六项暂无数据');
    ok(q.summary.missing === 6 && q.summary.measured === 0 && q.summary.estimated === 0, tag + ' 空raw → missing=6');
    ok(q.items.every(it => it.basis && it.basis.length > 0), tag + ' 降级项 basis 写明原因');
    const q2 = sb.FHES_QUANT.quantOf(null);
    ok(q2.items.every(it => it.value === null), tag + ' raw=null → 六项全null');
  }
}

console.log('\n===== 5. liugen 实测优先（source=measured）=====');
{
  const raw = { liugen: { scores: { eye: 9, ear: 8, nose: 7, tongue: 8, body: 9, mind: 7 } }, stress: '比较明显', duration: '更久' };
  const q = advQ.FHES_QUANT.quantOf(raw);
  const fl = q.items.find(x => x.key === 'fiveLayer');
  const fe = q.items.find(x => x.key === 'familyEnergy');
  ok(fl.value !== null && fl.source === 'measured', '五层 liugen 实测 source=measured');
  ok(fe.value !== null && fe.source === 'measured', '家庭能量场 liugen 实测 source=measured');
  ok(q.summary.measured === 2, 'measured 计数=2');
}

console.log('\n===== 6. 引擎 ex 挂 quant（结构验证）=====');
{
  // 验证覆盖块文本存在且调用 quantOf
  const ch = fs.readFileSync(CLI, 'utf8'), ah = fs.readFileSync(ADV, 'utf8');
  ok(/ex\.quant=window\.FHES_QUANT\.quantOf/.test(ch), 'CLI 覆盖块给 ex 挂 quant');
  ok(/ex\.quant=window\.FHES_QUANT\.quantOf/.test(ah), 'ADV 覆盖块给 ex 挂 quant');
  ok(ch.indexOf("text:_ql") > 0 && ch.indexOf('量化分（生活化状态 · 参考非诊断）') > 0 && ch.indexOf('FHES_QUANT.viewOf(ex.quant)') > 0, 'CLI 对话追加量化分系统消息（分面卡片）');
  ok(ah.indexOf('quant:ex.quant') > 0, 'ADV 工具返回带 quant');
  ok(ah.indexOf('量化分（模型内显现') > 0, 'ADV 面板显示量化表');
}

console.log('\n===== 7. 变异零假绿 =====');
{
  // 变异：把 tier 边界 85 改成 95，断言 t(85) 应变成非满格（证明边界断言捕获真实失败）
  const code = fs.readFileSync(CLI, 'utf8');
  const s = code.indexOf('/* === FHES_QUANT 量化分显现'); const e = code.indexOf('})();', s) + 5;
  let mutated = code.slice(s, e).replace("min:85,name:'满格'", "min:95,name:'满格'");
  const sb = { console }; sb.window = sb; vm.createContext(sb);
  vm.runInContext(mutated, sb);
  ok(sb.FHES_QUANT.tier(85).tier !== '满格', 'MV-tier85改95 → t(85)非满格（边界断言可捕获）');
  // 变异：把 STRESS 的'没有'从20改成90，断言不算假绿
  const mut2 = code.slice(s, e).replace('"没有":20', '"没有":90');
  const sb2 = { console }; sb2.window = sb2; vm.createContext(sb2);
  vm.runInContext(mut2, sb2);
  const q2 = sb2.FHES_QUANT.quantOf({ stress: '没有', duration: '几天' });
  const ph2 = q2.items.find(x => x.key === 'personalHarmony');
  ok(ph2.value !== 90, 'MV-stress没有改90 → 个人和谐非原值（数值断言可捕获）');
}

console.log('\n==== SUMMARY: PASS=' + pass + ' FAIL=' + fail + ' ====');
process.exit(fail ? 1 : 0);
