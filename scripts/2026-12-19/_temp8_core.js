/* FHES 8 点温度基线指数 · 算法核心（单一权威源）
 * 可在 Node 直接 require 做真值/变异测试，也可原样内嵌浏览器注入块。
 * 权重 A/G/T = 0.40/0.30/0.30（主理人 2026-12-19 拍板）。
 * 纯计算：不读 DOM、不读 localStorage、不写任何外部状态。
 * W / CFG 暴露为可变对象，便于变异测试精确触达断言。
 */
(function (root) {
  "use strict";
  // 8 个下肢对称测温点；order 从远心(toe=0)到近心(knee=3)
  var POS = [
    { key: "left_big_toe",  side: "L", name: "左大脚趾", group: "toe",   order: 0 },
    { key: "right_big_toe", side: "R", name: "右大脚趾", group: "toe",   order: 0 },
    { key: "left_instep",   side: "L", name: "左脚面",   group: "instep",order: 1 },
    { key: "right_instep",  side: "R", name: "右脚面",   group: "instep",order: 1 },
    { key: "left_ankle",    side: "L", name: "左脚踝",   group: "ankle", order: 2 },
    { key: "right_ankle",   side: "R", name: "右脚踝",   group: "ankle", order: 2 },
    { key: "left_knee",     side: "L", name: "左膝盖",   group: "knee",  order: 3 },
    { key: "right_knee",    side: "R", name: "右膝盖",   group: "knee",  order: 3 }
  ];
  var GROUPS = ["toe", "instep", "ankle", "knee"];
  var GROUP_NAME = { toe: "大脚趾", instep: "脚面", ankle: "脚踝", knee: "膝盖" };
  // 组名 → readings key 后缀（脚趾实际 key 是 big_toe，必须显式映射，勿用组名直拼）
  var GROUP_KEY = { toe: "big_toe", instep: "instep", ankle: "ankle", knee: "knee" };
  // 权重（可变，便于变异测试）；默认拍板值
  var W = { A: 0.40, G: 0.30, T: 0.30 };
  // 阈值（可变，便于变异测试）
  var CFG = {
    ANCHOR: 36.75,   // 温度锚点（沿用现有 tempScoreOf）
    TEMP_K: 40,      // 温度系数（沿用现有）
    REF_SEC: 1680,   // 28 分钟，低于此标"仅供参考"
    COV_MIN: 0.5,    // 覆盖率下限，低于此不评分
    VALID_MIN: 34, VALID_MAX: 43
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function mean(arr) {
    if (!arr || !arr.length) return null;
    var s = 0, n = 0;
    for (var i = 0; i < arr.length; i++) {
      var v = Number(arr[i]);
      if (!isNaN(v) && v >= CFG.VALID_MIN && v <= CFG.VALID_MAX) { s += v; n++; }
    }
    return n ? s / n : null;
  }
  function validVals(arr) {
    var out = [];
    if (!arr || !arr.length) return out;
    for (var i = 0; i < arr.length; i++) {
      var v = Number(arr[i]);
      if (!isNaN(v) && v >= CFG.VALID_MIN && v <= CFG.VALID_MAX) out.push(v);
    }
    return out;
  }
  function meansOf(readings) {
    var m = {};
    for (var i = 0; i < POS.length; i++) m[POS[i].key] = mean((readings && readings[POS[i].key]) || []);
    return m;
  }

  // 指标 A：双侧对称分
  function scoreA(means) {
    var parts = [], detail = [];
    for (var g = 0; g < GROUPS.length; g++) {
      var grp = GROUPS[g], suf = GROUP_KEY[grp];
      var l = means["left_" + suf], r = means["right_" + suf];
      if (l == null || r == null) continue; // 单侧缺测：该组不参与
      var d = Math.abs(l - r), s;
      if (d < 0.5) s = 100;
      else if (d <= 1.5) s = 100 - (d - 0.5) * 50;
      else s = Math.max(0, 50 - (d - 1.5) * 50);
      parts.push(s);
      detail.push({ group: grp, name: GROUP_NAME[grp], left: Math.round(l*100)/100, right: Math.round(r*100)/100, diff: Math.round(d*100)/100, score: Math.round(s) });
    }
    if (!parts.length) return { score: null, detail: detail };
    var avg = parts.reduce(function (a, b) { return a + b; }, 0) / parts.length;
    return { score: Math.round(avg), detail: detail };
  }

  // 指标 G：梯度方向分（近心端温度应更高：膝>踝>面>趾）
  function scoreG(means) {
    var parts = [], detail = [];
    var sides = ["L", "R"];
    var segs = [
      { hi: "knee",   lo: "ankle",  label: "膝−踝" },
      { hi: "ankle",  lo: "instep", label: "踝−面" },
      { hi: "instep", lo: "big_toe",label: "面−趾" }
    ];
    for (var si = 0; si < sides.length; si++) {
      var side = sides[si], pre = side === "L" ? "left_" : "right_";
      for (var sj = 0; sj < segs.length; sj++) {
        var sg = segs[sj];
        var hi = means[pre + sg.hi], lo = means[pre + sg.lo];
        if (hi == null || lo == null) continue;
        var d = hi - lo, s;
        if (d > 0) s = 100;
        else if (d === 0) s = 60;
        else s = Math.max(0, 60 + d * 40);
        parts.push(s);
        detail.push({ side: side, seg: sg.label, diff: Math.round(d*100)/100, score: Math.round(s) });
      }
    }
    if (!parts.length) return { score: null, detail: detail };
    var avg = parts.reduce(function (a, b) { return a + b; }, 0) / parts.length;
    return { score: Math.round(avg), detail: detail };
  }

  // 指标 T：温度水平分（沿用锚点 / 系数）
  function scoreT(allVals) {
    if (!allVals.length) return { score: null, avg: null };
    var avg = allVals.reduce(function (a, b) { return a + b; }, 0) / allVals.length;
    var s = clamp(Math.round(100 - Math.abs(avg - CFG.ANCHOR) * CFG.TEMP_K), 0, 100);
    return { score: s, avg: Math.round(avg * 100) / 100 };
  }

  function curveDelta(readings) {
    var maxRound = 0;
    for (var i = 0; i < POS.length; i++) maxRound = Math.max(maxRound, ((readings && readings[POS[i].key]) || []).length);
    var perMin = [];
    for (var r = 0; r < maxRound; r++) {
      var vals = [];
      for (var p = 0; p < POS.length; p++) {
        var v = Number(((readings && readings[POS[p].key]) || [])[r]);
        if (!isNaN(v) && v >= CFG.VALID_MIN && v <= CFG.VALID_MAX) vals.push(v);
      }
      perMin.push(vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length * 100) / 100 : null);
    }
    var first = null, last = null;
    for (var a = 0; a < perMin.length; a++) if (perMin[a] != null) { first = perMin[a]; break; }
    for (var b = perMin.length - 1; b >= 0; b--) if (perMin[b] != null) { last = perMin[b]; break; }
    var delta = (first != null && last != null) ? Math.round((last - first) * 100) / 100 : null;
    return { perMin: perMin, first: first, last: last, delta: delta };
  }

  function anomaliesOf(aRes, gRes, tRes, isRef, coverage) {
    var out = [];
    aRes.detail.forEach(function (d) {
      if (d.diff > 1.5) out.push({ code: "ASYM_" + d.group, level: "warn", text: d.name + "双侧温差 " + d.diff + "℃，建议关注下肢循环，下次重点观察" });
      else if (d.diff > 0.5) out.push({ code: "ASYM_" + d.group, level: "tip", text: d.name + "双侧温差 " + d.diff + "℃，可在下次监测时留意" });
    });
    gRes.detail.forEach(function (d) {
      if (d.diff < 0) out.push({ code: "GRAD_" + d.side + "_" + d.seg, level: "tip", text: (d.side === "L" ? "左" : "右") + "侧" + d.seg + "梯度偏弱，建议结合体感观察" });
    });
    if (tRes.avg != null) {
      if (tRes.avg < 35.5) out.push({ code: "T_LOW", level: "tip", text: "整体温度偏低，注意保暖与环境温度影响" });
      else if (tRes.avg > 37.5) out.push({ code: "T_HIGH", level: "tip", text: "整体温度偏高，可结合活动与环境因素观察" });
    }
    if (coverage < 1) out.push({ code: "COV", level: "tip", text: "部分测温点缺测，结果仅基于已采集点位计算" });
    if (isRef) out.push({ code: "REF", level: "tip", text: "监测不足 28 分钟，本次数据仅供参考" });
    return out;
  }

  /* 主入口：score(session)
   * session: { readings:{pos:[...]}, durationSec:number, mode?:string }
   */
  function score(session) {
    var readings = (session && session.readings) || {};
    var durationSec = (session && Number(session.durationSec)) || 0;
    var means = meansOf(readings);
    var aRes = scoreA(means);
    var gRes = scoreG(means);
    var allVals = [];
    var validPos = 0;
    for (var i = 0; i < POS.length; i++) {
      var vv = validVals(readings[POS[i].key] || []);
      if (vv.length) validPos++;
      allVals = allVals.concat(vv);
    }
    var coverage = validPos / POS.length;
    var tRes = scoreT(allVals);
    var isRef = durationSec < CFG.REF_SEC;
    var baseline8 = null;
    if (coverage >= CFG.COV_MIN && aRes.score != null && gRes.score != null && tRes.score != null) {
      baseline8 = clamp(Math.round(aRes.score * W.A + gRes.score * W.G + tRes.score * W.T), 0, 100);
    }
    var curve = curveDelta(readings);
    return {
      A: aRes.score, G: gRes.score, T: tRes.score,
      baseline8: baseline8,
      coverage: Math.round(coverage * 100) / 100,
      validPos: validPos,
      isReferenceOnly: isRef,
      report: {
        avgDiff4: aRes.detail,
        gradient6: gRes.detail,
        avgTemp: tRes.avg,
        delta: curve.delta,
        curve: curve.perMin,
        anomalies: anomaliesOf(aRes, gRes, tRes, isRef, coverage)
      }
    };
  }

  var api = {
    POS: POS, GROUPS: GROUPS, GROUP_NAME: GROUP_NAME, GROUP_KEY: GROUP_KEY,
    W: W, CFG: CFG,
    clamp: clamp, mean: mean, score: score
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.__FHES_TEMP8_CORE__ = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
