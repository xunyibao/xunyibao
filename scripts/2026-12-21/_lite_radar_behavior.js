// 行为桩：用真实 chGateRadarHtml 函数体验证三种数据场景
const fs = require('fs');
const src = fs.readFileSync('.cli_lite_radar.html', 'utf8');
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  PASS ' + m); } else { fail++; console.log('  FAIL ' + m); } }
function sec(t) { console.log('\n=== ' + t + ' ==='); }

// 抽取真实函数体
const i = src.indexOf('function chGateRadarHtml(){');
let d = 0, end = -1;
const bs = src.indexOf('{', i);
for (let j = bs; j < src.length; j++) {
  if (src[j] === '{') d++;
  else if (src[j] === '}') { d--; if (d === 0) { end = j + 1; break; } }
}
const fnSrc = src.slice(i, end);

const GATE_DIMS = [
  { key: 'shi', name: '作息节律' }, { key: 'qi', name: '饮食结构' },
  { key: 'xing', name: '动静平衡' }, { key: 'shen', name: '情绪代谢' },
  { key: 'chang', name: '家庭协同' }, { key: 'kong', name: '环境共振' }
];

// 用 new Function 注入依赖，执行真实函数体
function run(hist, famId) {
  const ctx = {};
  const f = new Function('gateHistory', 'famData', 'GATE_DIMS',
    fnSrc + ';return chGateRadarHtml();');
  return f(
    () => hist,
    () => ({ id: famId || 'FAM001' }),
    GATE_DIMS
  );
}

const twoRounds = [
  { ts: 1766000000000, total: 62, tier: '中', top2: ['shen', 'shi'], dims: { shi: 55, qi: 70, xing: 68, shen: 48, chang: 72, kong: 65 } },
  { ts: 1768000000000, total: 71, tier: '良', top2: ['shi', 'xing'], dims: { shi: 68, qi: 74, xing: 63, shen: 66, chang: 75, kong: 72 } }
];
const oneRound = [
  { ts: 1768000000000, total: 71, tier: '良', top2: ['shen', 'shi'], dims: { shi: 55, qi: 70, xing: 68, shen: 48, chang: 72, kong: 65 } }
];

sec('场景1：两轮历史');
{
  const h = run(twoRounds);
  ok(h.indexOf('<svg') >= 0, '渲染出 SVG 雷达');
  ok((h.match(/<polygon/g) || []).length === 6, '六个多边形（4圈网格+本次+上次虚线）');
  ok(h.indexOf('stroke-dasharray="4 3"') >= 0, '上一轮虚线存在');
  ok(h.indexOf('实线为本次、虚线为上次') >= 0, '图例说明在');
  ok(h.indexOf('作息节律') >= 0 && h.indexOf('情绪代谢') >= 0, '六维名称渲染');
  ok(h.indexOf('相对需要留意') >= 0 && h.indexOf('作息节律') >= 0, '弱点提示（top2=shi,xing）');
  ok(h.indexOf('整体 62 → 71（+9）') >= 0, '整体差异 +9 正确');
  ok(h.indexOf('变化较明显') >= 0, '维度差异文案在');
  ok(h.indexOf('非诊断性总结') >= 0 && h.indexOf('不构成医疗诊断或治疗建议') >= 0, '合规声明在');
}

sec('场景2：单轮历史');
{
  const h = run(oneRound);
  ok(h.indexOf('<svg') >= 0, '渲染出 SVG 雷达');
  ok((h.match(/<polygon/g) || []).length === 5, '五个多边形（4圈网格+本次，无上次）');
  ok(h.indexOf('stroke-dasharray') < 0, '无虚线');
  ok(h.indexOf('本次评估') >= 0, '标注为本次评估');
  ok(h.indexOf('完成下一轮评估后') >= 0, '差异区提示待下一轮');
  ok(h.indexOf('情绪代谢') >= 0, '弱点 top2 含情绪代谢');
}

sec('场景3：无历史');
{
  const h = run([]);
  ok(h.indexOf('<svg') < 0, '无雷达 SVG');
  ok(h.indexOf('完成家道六维评估后') >= 0, '显示引导文案');
}

sec('场景4：无 top2 时取最低两维');
{
  const noTop2 = [{ ts: 1, total: 50, dims: { shi: 20, qi: 90, xing: 80, shen: 30, chang: 70, kong: 60 } }];
  const h = run(noTop2);
  ok(h.indexOf('作息节律') >= 0 && h.indexOf('情绪代谢') >= 0, '最低两维 shi/shen 被标为留意');
}

sec('场景5：合规禁词（正文）');
{
  const h = run(twoRounds);
  const cleaned = h.replace(/不构成医疗诊断或治疗建议/g, '').replace(/非诊断/g, '').replace(/非诊断性/g, '');
  ['治愈', '疗效', '处方', '用药', '病机', '病因'].forEach(w => ok(cleaned.indexOf(w) < 0, '无禁词 ' + w));
}

console.log('\n==== 结果 PASS=%d FAIL=%d ====', pass, fail);
process.exit(fail ? 1 : 0);
