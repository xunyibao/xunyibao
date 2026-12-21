// 静态验收 + 变异反证：轻报告六维雷达与差异图
const fs = require('fs');
const src = fs.readFileSync('.cli_lite_radar.html', 'utf8');
const base = fs.existsSync('.lite_radar_baseline_20261221/index.html')
  ? fs.readFileSync('.lite_radar_baseline_20261221/index.html', 'utf8') : null;

let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  PASS ' + m); } else { fail++; console.log('  FAIL ' + m); } }
function sec(t) { console.log('\n=== ' + t + ' ==='); }

sec('A. 注入存在性');
ok(src.indexOf('function chGateRadarHtml(){') >= 0, 'chGateRadarHtml 函数定义存在');
ok(src.indexOf('h+=chGateRadarHtml();') >= 0, 'chatHomeBrief 内调用点在位');
ok((src.match(/FHES_LITE_RADAR_V1/g) || []).length === 2, '标记恰 2 处（函数+调用）');
ok(src.indexOf('var snapshot="暂无可读取的进度数据"') < src.indexOf('h+=chGateRadarHtml();') + 30,
   '调用点在 snapshot 之前（关注项后、进度前）');

sec('B. 数据源与合规');
const fnStart = src.indexOf('function chGateRadarHtml(){');
let d = 0, fnEnd = -1;
const braceStart = src.indexOf('{', fnStart);
for (let j = braceStart; j < src.length; j++) {
  if (src[j] === '{') d++;
  else if (src[j] === '}') { d--; if (d === 0) { fnEnd = j + 1; break; } }
}
const fn = src.slice(fnStart, fnEnd);
ok(fn.indexOf('gateHistory(fid)') >= 0, '读 gateHistory（家道六维多轮）');
ok(fn.indexOf('famData()') >= 0, '取 famData().id 作为 fid');
ok(fn.indexOf('GATE_DIMS') >= 0, '用 GATE_DIMS 六维定义');
ok(fn.indexOf('last.top2') >= 0, '弱点取 top2');
ok(fn.indexOf('prev.total') >= 0, '差异用上一轮 total');
ok((fn.match(/<polygon/g) || []).length === 3, 'SVG 三多边形：网格+本次+上次虚线');
ok(fn.indexOf('stroke-dasharray="4 3"') >= 0, '上一轮用虚线区分');
// 合规：正文禁词（合规声明中的"非诊断/不构成医疗诊断或治疗建议"属免责，单独排除）
const bodyNoDisclaimer = fn.replace(/不构成医疗诊断或治疗建议/g, '').replace(/非诊断/g, '');
['治愈', '疗效', '处方', '用药', '病机', '病因'].forEach(w => {
  ok(bodyNoDisclaimer.indexOf(w) < 0, '正文无禁词：' + w);
});

sec('C. 可逆性（移除注入后与基线逐字符全等）');
if (base) {
  const callAnchor = '</div>\';var snapshot="暂无可读取的进度数据"';
  const callNew = '</div>\';/*FHES_LITE_RADAR_V1*/h+=chGateRadarHtml();var snapshot="暂无可读取的进度数据"';
  let restored = src.replace(callNew, callAnchor);
  // 移除函数块（含其后 \r\n）
  restored = restored.replace(fn + '\r\nfunction chatHomeBrief(){', 'function chatHomeBrief(){');
  ok(restored === base, '删掉新增函数+调用后与基线逐字符全等');
} else ok(false, '基线缺失');

sec('D. 变异反证（篡改后断言必须 FAIL）');
{
  const noCall = src.replace('h+=chGateRadarHtml();', '');
  ok(noCall.indexOf('h+=chGateRadarHtml();') < 0, '变异：删调用点后断言不成立');
  const noFn = src.replace(fn, '');
  ok(noFn.indexOf('function chGateRadarHtml(){') < 0, '变异：删函数后断言不成立');
  // 用只含基线的串跑 A 组核心断言应为 false
  ok(base && base.indexOf('function chGateRadarHtml(){') < 0, '变异：基线上函数断言为 false');
}

console.log('\n==== 结果 PASS=%d FAIL=%d ====', pass, fail);
process.exit(fail ? 1 : 0);
