/*
 * 顾问端 B级19项补齐文案字段 — 专项测试（只读真源，不写真源，不部署）
 * 覆盖：19项文案实质 / 生效字段未变 / 案例保留 / A7 C8 不受影响 / 前置闸 / 变异零假绿
 */
const fs = require('fs'), vm = require('vm');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const RAW = { duration: '几天', impact: '睡眠', stress: '没有' };
const B19 = ['S03','S05','S06','S08','S09','S10','S11','S12','S13','S16','S18','S19','S22','S26','S27','S28','S32','S33','S34'];
const A7 = ['S01','S02','S04','S17','S20','S23','S31'];
const C8 = ['S07','S14','S15','S21','S24','S25','S29','S30'];
const TAG = '【演示·非生效规则】';
let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); c ? pass++ : fail++; };

function grabFn(html, sig) {
  const i = html.indexOf(sig); if (i < 0) throw new Error('fn not found: ' + sig);
  let d = 0, started = false;
  for (let k = i; k < html.length; k++) { const ch = html[k]; if (ch === '{') { d++; started = true; } else if (ch === '}') { d--; if (started && d === 0) return html.slice(i, k + 1); } }
  throw new Error('fn boundary: ' + sig);
}
function grabVar(html, sig) {
  const i = html.indexOf(sig); if (i < 0) throw new Error('var not found: ' + sig);
  let j = html.indexOf(';\r\n', i); if (j < 0) j = html.indexOf('\n', i);
  return html.slice(i, j + 1);
}
function grabDemoBlock(html) {
  const s = html.indexOf('/* === CH_DEMO_GATE 顾问端演示通道');
  const e = html.indexOf('/* === END CH_DEMO_GATE === */', s);
  if (s < 0 || e < 0) throw new Error('demo block not found');
  return html.slice(s, e + '/* === END CH_DEMO_GATE === */'.length);
}
function advisorSandbox(mutator) {
  let html = fs.readFileSync(ADV, 'utf8');
  if (mutator) html = mutator(html);
  const seedsM = html.match(/var MODEL_RULES_SEED=(\[[\s\S]*?\]);/);
  if (!seedsM) throw new Error('MODEL_RULES_SEED not found');
  const parts = [
    grabVar(html, 'var ME_DISCLAIM='), grabVar(html, 'var ME_RISK_KEYS='), grabVar(html, 'var ME_RISK_TEXT='),
    grabVar(html, 'var ME_BAN_BOTH='), grabVar(html, 'var ME_ALLOW_HEAD='), grabVar(html, 'var ME_BAN_CLIENT='),
    grabFn(html, 'function _meQuad('), grabFn(html, 'function consModelSanitize('), grabFn(html, 'function consModelExplain('),
    'var MODEL_RULES_SEED=' + seedsM[1] + ';',
    'function fhesModelSeed(k){return k==="MODEL_RULES"?MODEL_RULES_SEED.map(function(x){return JSON.parse(JSON.stringify(x))}):[];}',
    'function meLiveRules(){return fhesModelSeed("MODEL_RULES");}',
    grabDemoBlock(html)
  ];
  let code = parts.join('\n');
  const sb = { console };
  sb.window = sb; vm.createContext(sb);
  vm.runInContext(code, sb);
  return sb;
}
const ask = (sb, sid, extra) => sb.consModelExplain(sid, Object.assign({ sid, raw: RAW, view_mode: 'consultant', riskScreen: {} }, extra || {}));
const GENERIC = ['相关生活状态', '逾常', '生活状态'];

console.log('\n===== 1. B19 文案实质 + 生效字段未变 =====');
{
  const sb = advisorSandbox();
  for (const sid of B19) {
    const ex = ask(sb, sid);
    ok(ex.ok === true && ex.compliance === 'pass', sid + ' 仍 pass/ok（补齐未破坏生效）');
    ok(ex.evidence === 'B', sid + ' evidence 仍 B');
    const mc = 'MC_' + sid.slice(1).padStart(4, '0');
    ok(Array.isArray(ex.caseIds) && ex.caseIds.indexOf(mc) >= 0, sid + ' caseIds 保留 ' + mc);
    const noGeneric = GENERIC.every(g => ex.text.indexOf(g) < 0);
    ok(noGeneric, sid + ' 文案无泛化串（path/breakKey/layer 补齐生效）');
    ok(ex.text.indexOf(TAG) < 0, sid + ' 无演示标注（真生效）');
  }
}

console.log('\n===== 2. A7 / C8 不受影响 =====');
{
  const sb = advisorSandbox();
  for (const sid of A7) { const ex = ask(sb, sid); ok(ex.ok === true && ex.compliance === 'pass', sid + ' A7 仍 pass'); }
  for (const sid of C8) { const ex = ask(sb, sid); ok(ex.ok === true && ex.compliance === 'demo' && ex.evidence === 'C', sid + ' C8 仍 demo/C'); }
}

console.log('\n===== 3. 前置闸优先 =====');
{
  const sb = advisorSandbox();
  const noRaw = sb.consModelExplain('S03', { sid: 'S03', raw: null, view_mode: 'consultant', riskScreen: {} });
  ok(noRaw.compliance === 'manual_review', 'S03 缺raw → manual_review 优先');
  const risk = ask(sb, 'S03', { riskScreen: { suicidalIdea: true } });
  ok(risk.compliance === 'manual_review' && risk.ok !== true, 'S03 风控命中 → manual_review 优先');
}

console.log('\n===== 4. 变异零假绿 =====');
{
  const mutateOne = (html, sid, from, to) => {
    const at = html.indexOf('"c":"' + sid + '"');
    if (at < 0) return html;
    const nx = html.indexOf('"c":"', at + 8);
    const seg = html.slice(at, nx > at ? nx : at + 900);
    if (seg.indexOf(from) < 0) return html;
    return html.slice(0, at) + seg.replace(from, to) + html.slice(at + seg.length);
  };
  // 变异1：清空 S03 path → 文案应回退泛化串（证明文案断言捕获真实失败）
  const sb = advisorSandbox(h => mutateOne(h, 'S03', '"path":["气","行"]', '"path":[]'));
  const ex = ask(sb, 'S03');
  ok(ex.text.indexOf('相关生活状态') >= 0, 'MV-S03清path → 文案回退泛化串（断言可捕获）');
  // 变异2：S05 改回 draft → not_eligible
  const sb2 = advisorSandbox(h => mutateOne(h, 'S05', '"state":"active","enabled":true', '"state":"draft","enabled":false'));
  const ex2 = ask(sb2, 'S05');
  ok(ex2.compliance === 'not_eligible' && ex2.ok === false, 'MV-S05回draft → not_eligible（生效断言可捕获）');
}

console.log('\n==== SUMMARY: PASS=' + pass + ' FAIL=' + fail + ' ====');
process.exit(fail ? 1 : 0);
