/*
 * FHES B/C 级「尚未生效」分支 — 双端测试用例（2026-12-13）
 * 只读真源、不写真源、不部署。测的是线上已部署的同一份代码。
 * 目标判据：eligible = state==='active' && enabled===true && evidence!=='C' && !!source
 *   不满足 → compliance='not_eligible' + 文案「该规则尚未生效或未达证据门槛，不进入解释。」
 * 前置闸：必须先喂 raw 且 riskScreen 全 false，才能真正打到 eligible 分支。
 */
const fs = require('fs'), vm = require('vm');
const CLIENT = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADVISOR = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

let fail = 0, pass = 0;
const ok = (c, msg) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + msg); c ? pass++ : fail++; };
const RAW = { duration: '几天', impact: '睡眠', stress: '没有' }; // ≥2 key，过 R15；无风险
const EXPECT_TEXT = '该规则尚未生效或未达证据门槛，不进入解释。';

/* ---------- 客户端沙箱（chatModelScript 独立块） ---------- */
function clientSandbox(mutator) {
  const html = fs.readFileSync(CLIENT, 'utf8');
  let code = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('chatModelScript'))[2];
  const store = {}, el = { value: '' };
  const document = {
    getElementById: id => id === 'chv3Inp' ? el : ({ innerHTML: '', hidden: false, querySelector: () => ({ scrollHeight: 0 }), setAttribute() {}, style: {} }),
    createElement: () => ({ style: { cssText: '' }, setAttribute() {}, appendChild() {}, className: '', textContent: '' }),
    querySelector: () => null, body: { appendChild() {} }
  };
  const sb = {
    console, document,
    sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
    showToast() {}, chatMvpRender() {}, FHES_AGENT_TOOLS: [], FHES_AGENT_TOOL_LEVEL: {}, chv3Ask() {}
  };
  sb.window = sb; vm.createContext(sb);
  if (mutator) code = mutator(code, sb);
  vm.runInContext(code, sb);
  // 演示通道默认 on；原判据红线断言须在关通道态下复验（顾问端块未含此开关）
  if (sb.CH_DEMO_GATE) sb.CH_DEMO_GATE.set(false);
  return sb;
}
const cliEx = (sb, sid, ctxExtra) => sb.chatModelExplain(sid, Object.assign({ sid, raw: RAW, view_mode: 'client', riskScreen: {} }, ctxExtra || {}));

/* ---------- 顾问端沙箱：隔离注入函数 + 依赖 + 种子 ---------- */
function advisorSandbox(mutator) {
  const html = fs.readFileSync(ADVISOR, 'utf8');
  function grabFn(sig) {
    const i = html.indexOf(sig);
    if (i < 0) throw new Error('fn not found: ' + sig);
    let depth = 0, started = false;
    for (let k = i; k < html.length; k++) {
      const ch = html[k];
      if (ch === '{') { depth++; started = true; }
      else if (ch === '}') { depth--; if (started && depth === 0) return html.slice(i, k + 1); }
    }
    throw new Error('fn boundary not found: ' + sig);
  }
  function grabVar(sig) {
    const i = html.indexOf(sig);
    if (i < 0) throw new Error('var not found: ' + sig);
    let j = html.indexOf(';\r\n', i);
    if (j < 0) j = html.indexOf('\n', i);
    return html.slice(i, j + 1);
  }
  const seedsM = html.match(/var MODEL_RULES_SEED=(\[[\s\S]*?\]);/);
  if (!seedsM) throw new Error('MODEL_RULES_SEED not found');
  let seedCode = 'var MODEL_RULES_SEED=' + seedsM[1] + ';';
  const parts = [
    grabVar('var ME_DISCLAIM='), grabVar('var ME_RISK_KEYS='), grabVar('var ME_RISK_TEXT='),
    grabVar('var ME_BAN_BOTH='), grabVar('var ME_ALLOW_HEAD='), grabVar('var ME_BAN_CLIENT='),
    grabFn('function _meQuad('), grabFn('function consModelSanitize('), grabFn('function consModelExplain('),
    seedCode,
    // meLiveRules 注入当前覆盖层：用种子（无覆盖）作为默认；测试用例按需变异
    'function fhesModelSeed(k){return k==="MODEL_RULES"?MODEL_RULES_SEED:[];}'
  ];
  let code = parts.join('\n');
  const sb = { console };
  sb.window = sb; vm.createContext(sb);
  if (mutator) code = mutator(code);
  vm.runInContext(code, sb);
  return sb;
}
const advEx = (sb, sid, ctxExtra) => sb.consModelExplain(sid, Object.assign({ sid, raw: RAW, view_mode: 'client', riskScreen: {} }, ctxExtra || {}));

/* ================= 客户端用例 ================= */
console.log('\n===== 客户端（线上 a343dde8）=====');
{
  const sb = clientSandbox();
  // TC-C1: B 级（S03 energy）12-13 已补齐 active/true → 真生效 pass（非演示，不标演示）
  let ex = cliEx(sb, 'S03');
  ok(ex.compliance === 'pass' && ex.ok === true, 'TC-C1 B级补齐后 → pass（真生效）');
  ok(ex.text !== EXPECT_TEXT && /^该异常/.test(ex.text), 'TC-C1 出实质解释文案（非门槛拦截文案）');
  ok(ex.needManualReview === false, 'TC-C1 不误置人工复核（门槛已放行）');
  // TC-C2: C 级（S07 skin）→ not_eligible（红线，即使补 active/enabled 也不进）
  ex = cliEx(sb, 'S07');
  ok(ex.compliance === 'not_eligible' && ex.ok === false, 'TC-C2 C级 → not_eligible');
  // TC-C3: 对照 A 级（S01 sleep）→ pass（证明前置闸没把正常项也拦掉）
  ex = cliEx(sb, 'S01');
  ok(ex.compliance === 'pass' && ex.ok === true, 'TC-C3 对照A级 → pass（前置闸正确放行）');
  // TC-C4: 前置闸优先——缺 raw 应为 manual_review，而非 not_eligible
  ex = sb.chatModelExplain('S03', { sid: 'S03', raw: null, view_mode: 'client', riskScreen: {} });
  ok(ex.compliance === 'manual_review', 'TC-C4 缺raw → manual_review 优先于 not_eligible');
}
// TC-C5 变异（方向反转）：B 级 S03 现为 active，改回 draft/false → 应被拦（证明判据真读四字段，不是硬编码放行）
{
  const sb = clientSandbox(code => code.replace(
    /"c":"S03","sid":"energy"[^}]*?"state":"active","enabled":true/,
    m => m.replace('"state":"active","enabled":true', '"state":"draft","enabled":false')
  ));
  const seedsM = null;
  const ex = cliEx(sb, 'S03');
  ok(ex.compliance === 'not_eligible' && ex.ok === false, 'TC-C5 变异B级→draft/false → not_eligible（判据真读四字段）');
}
// TC-C6 变异：C 级 S07 强改为 active+enabled+有source，但 evidence 仍 C → 仍 not_eligible（红线不可绕过）
{
  const sb = clientSandbox(code => code.replace(
    /"c":"S07","sid":"skin"[^}]*?"state":"draft","enabled":false/,
    m => m.replace('"state":"draft","enabled":false', '"state":"active","enabled":true')
  ));
  const ex = cliEx(sb, 'S07');
  ok(ex.compliance === 'not_eligible' && ex.ok === false, 'TC-C6 变异C级active仍not_eligible（evidence!==C硬闸）');
}

/* ================= 顾问端用例 ================= */
console.log('\n===== 顾问端（线上 caebeacc）=====');
{
  const sb = advisorSandbox();
  // TC-A1: C 级 draft（S07）→ not_eligible
  let ex = advEx(sb, 'S07');
  ok(ex.compliance === 'not_eligible' && ex.ok === false, 'TC-A1 C级draft → not_eligible');
  ok(ex.text === EXPECT_TEXT, 'TC-A1 文案精确匹配');
  // TC-A2: 对照 A 级（S01）→ pass（顾问端上线占位案例后 A 级仍正常）
  ex = advEx(sb, 'S01');
  ok(ex.compliance === 'pass' && ex.ok === true, 'TC-A2 对照A级 → pass');
  // TC-A3: B 级（S03）——顾问端刚上线补了 active+enabled，应 pass（与客户端 B 级 draft 形成两端差异对照）
  ex = advEx(sb, 'S03');
  ok(ex.compliance === 'pass' && ex.ok === true, 'TC-A3 顾问端B级已补active → pass（两端差异确认）');
}
// TC-A4 变异：顾问端 C 级强改 active+enabled，evidence 仍 C → 仍 not_eligible
{
  const sb = advisorSandbox(code => code.replace(
    /"c":"S07","sid":"skin"[^}]*?"state":"draft","enabled":false/,
    m => m.replace('"state":"draft","enabled":false', '"state":"active","enabled":true')
  ));
  const ex = advEx(sb, 'S07');
  ok(ex.compliance === 'not_eligible' && ex.ok === false, 'TC-A4 变异C级active仍not_eligible（红线）');
}
// TC-A5 变异：去掉 source → 无权威出处 → not_eligible（第四个字段真被读）
{
  const sb = advisorSandbox(code => code.replace(
    /"c":"S01","sid":"sleep"[^}]*?"source":"[^"]*"/,
    m => m.replace(/"source":"[^"]*"/, '"source":""')
  ));
  const ex = advEx(sb, 'S01');
  ok(ex.compliance === 'not_eligible' && ex.ok === false, 'TC-A5 变异source空 → not_eligible（!!source硬闸）');
}

console.log('\n=== RESULT pass=' + pass + ' fail=' + fail + ' ===');
process.exit(fail ? 1 : 0);
