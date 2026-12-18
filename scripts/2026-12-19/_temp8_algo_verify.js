/* 8 点温度算法 · 真值测试 + 变异测试（零假绿）
 * 运行：node _temp8_algo_verify.js
 */
var CORE = require("./_temp8_core.js");
var pass = 0, fail = 0;
function eq(a, b, msg) {
  if (a === b) { pass++; console.log("  PASS " + msg + " (= " + a + ")"); }
  else { fail++; console.log("  FAIL " + msg + " : got " + a + ", expect " + b); }
}
function ok(cond, msg) { eq(!!cond, true, msg); }

// 构造器：8 点，每点 30 轮，按"基础值 + 梯度偏移 + 左右偏移"填充
function mkSession(opt) {
  opt = opt || {};
  var base = opt.base == null ? 36.75 : opt.base;      // 脚趾基准
  var grad = opt.grad == null ? [0, 0.3, 0.6, 0.9] : opt.grad; // toe/instep/ankle/knee 相对脚趾的梯度
  var lr = opt.lr || { toe: 0, instep: 0, ankle: 0, knee: 0 }; // 右侧相对左侧偏移(温差)
  var dur = opt.dur == null ? 1800 : opt.dur;
  var rounds = opt.rounds == null ? 30 : opt.rounds;
  var pos = CORE.POS;
  var readings = {};
  pos.forEach(function (p) {
    var g = p.order;
    var v = base + grad[g] + (p.side === "R" ? (lr[p.group] || 0) : 0);
    var arr = [];
    for (var r = 0; r < rounds; r++) arr.push(Math.round(v * 100) / 100);
    readings[p.key] = arr;
  });
  return { readings: readings, durationSec: dur, mode: "manual" };
}

console.log("== 1. 完美对称 + 正确梯度 + 脚趾36.75 → A/G/T 各 100, baseline8=100 ==");
(function () {
  // 梯度 toe36.75 < instep37.05 < ankle37.35 < knee37.65, 均值=(36.75+37.05+37.35+37.65)/4=36.95 -> T=100-|36.95-36.75|*40=92 (clamp)
  // 为让 T=100，需整体均值=36.75。改为 toe=36.45,grad=+0.2/+0.4/+0.6 → 均值36.75
  var s = mkSession({ base: 36.45, grad: [0, 0.2, 0.4, 0.6] });
  var r = CORE.score(s);
  eq(r.A, 100, "A 完美对称");
  eq(r.G, 100, "G 梯度正确(近心端高)");
  eq(r.T, 100, "T 均值=36.75 锚点满分");
  eq(r.baseline8, 100, "baseline8 合成满分");
  eq(r.isReferenceOnly, false, "30分钟非参考值");
})();

console.log("== 2. 双侧温差 2.1℃（膝盖）→ A 显著降分 ==");
(function () {
  var s = mkSession({ base: 36.45, grad: [0, 0.2, 0.4, 0.6], lr: { knee: 2.1 } });
  var r = CORE.score(s);
  ok(r.A < 90, "A 因 2.1℃ 温差降到 <90 (got " + r.A + ")");
  // 膝组 diff=2.1 → max(0,50-(2.1-1.5)*50)=50-30=20; 其余3组(toe/instep/ankle)=100 → (100*3+20)/4=80
  eq(r.A, 80, "A 精确=80 (含脚趾组，验证 GROUP_KEY 映射修复)");
})();

console.log("== 3. 梯度逆转（膝<趾）→ G 降分 ==");
(function () {
  var s = mkSession({ base: 36.75, grad: [0, -0.3, -0.6, -0.9] });
  var r = CORE.score(s);
  ok(r.G < 60, "G 梯度逆转降到 <60 (got " + r.G + ")");
  // 梯度 toe36.75→instep36.45→ankle36.15→knee35.85；每项差=-0.3 → 60+(-0.3*40)=48；6项均48
  eq(r.G, 48, "G 精确=48 (逆向每项 60-0.3*40=48)");
})();

console.log("== 4. 均值偏离锚点 → T 降分 ==");
(function () {
  var s = mkSession({ base: 35.75, grad: [0, 0, 0, 0] });
  var r = CORE.score(s);
  // 均值35.75, |35.75-36.75|=1, T=100-40=60
  eq(r.T, 60, "T 均值35.75 → 60");
})();

console.log("== 5. 不足28分钟 → isReferenceOnly=true，仍出分 ==");
(function () {
  var s = mkSession({ base: 36.45, grad: [0, 0.2, 0.4, 0.6], dur: 1600 });
  var r = CORE.score(s);
  eq(r.isReferenceOnly, true, "1600s 标参考值");
  eq(r.baseline8, 100, "参考值仍出分(由上层决定是否写回)");
})();

console.log("== 6. 全缺 → baseline8=null，不评分 ==");
(function () {
  var r = CORE.score({ readings: {}, durationSec: 1800 });
  eq(r.baseline8, null, "全缺 baseline8=null");
  eq(r.coverage, 0, "coverage=0");
})();

console.log("== 7. 覆盖率<50% → baseline8=null ==");
(function () {
  var s = mkSession();
  // 只保留 3/8 个位置
  var keep = ["left_big_toe", "right_big_toe", "left_instep"];
  Object.keys(s.readings).forEach(function (k) { if (keep.indexOf(k) < 0) delete s.readings[k]; });
  var r = CORE.score(s);
  ok(r.coverage < 0.5, "coverage<0.5 (got " + r.coverage + ")");
  eq(r.baseline8, null, "覆盖率闸触发 baseline8=null");
})();

console.log("== 8. 权重合成真值：A=100,G=60,T=60 → 100*.4+60*.3+60*.3=76 ==");
(function () {
  // 构造：对称(A=100)，梯度全=0(G=60)，均值偏离1℃(T=60)
  var s = mkSession({ base: 35.75, grad: [0, 0, 0, 0] });
  var r = CORE.score(s);
  eq(r.A, 100, "A=100");
  eq(r.G, 60, "G=60 (差=0)");
  eq(r.T, 60, "T=60");
  eq(r.baseline8, 76, "baseline8=76 (40*.4+60*.3+60*.3)");
})();

console.log("== 9. 变异测试：改权重 → 合成结果改变（证明断言非假绿） ==");
(function () {
  var s = mkSession({ base: 35.75, grad: [0, 0, 0, 0] });
  var orig = CORE.W.A;
  CORE.W.A = 0.10; CORE.W.G = 0.45; CORE.W.T = 0.45;
  var mutated = CORE.score(s).baseline8; // 100*.1+60*.45+60*.45=10+27+27=64
  CORE.W.A = orig; CORE.W.G = 0.30; CORE.W.T = 0.30;
  var restored = CORE.score(s).baseline8;
  eq(mutated, 64, "变异后 baseline8=64 ≠ 76");
  eq(restored, 76, "恢复后 baseline8=76");
})();

console.log("== 10. 变异测试：改参考闸阈值 → 100s 不再标参考（证明闸有效） ==");
(function () {
  var orig = CORE.CFG.REF_SEC;
  CORE.CFG.REF_SEC = 0;
  var mutated = CORE.score(mkSession({ dur: 100 })).isReferenceOnly;
  CORE.CFG.REF_SEC = orig;
  eq(mutated, false, "REF_SEC=0 变异后 100s 不再标参考");
  eq(CORE.score(mkSession({ dur: 100 })).isReferenceOnly, true, "恢复后 100s 标参考");
})();

console.log("== 11. 变异测试：去掉覆盖率闸 → 0.38 覆盖率不再为 null（证明闸有效） ==");
(function () {
  var s = mkSession();
  var keep = ["left_big_toe", "right_big_toe", "left_instep"];
  Object.keys(s.readings).forEach(function (k) { if (keep.indexOf(k) < 0) delete s.readings[k]; });
  var orig = CORE.CFG.COV_MIN;
  CORE.CFG.COV_MIN = 0;
  var mutated = CORE.score(s).baseline8;
  CORE.CFG.COV_MIN = orig;
  ok(mutated != null, "COV_MIN=0 变异后 0.38 覆盖率仍出分 (got " + mutated + ")");
  eq(CORE.score(s).baseline8, null, "恢复后 baseline8=null");
})();

console.log("\n===== 结果: PASS=" + pass + " FAIL=" + fail + " =====");
process.exit(fail ? 1 : 0);
