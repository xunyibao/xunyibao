/*
 * B级19项补齐生效 — 专项测试（只读真源，不写真源，不部署）
 * 覆盖：19项真生效(pass) / evidence不伪造 / 案例ID对齐 / 文案实质 / A7 C8不受影响
 *       / 前置闸优先 / 演示中和只影响C8 / 变异零假绿
 */
const fs = require('fs'), vm = require('vm');
const CLIENT = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const RAW = { duration: '几天', impact: '睡眠', stress: '没有' };
const B19 = ['S03','S05','S06','S08','S09','S10','S11','S12','S13','S16','S18','S19','S22','S26','S27','S28','S32','S33','S34'];
const A7 = ['S01','S02','S04','S17','S20','S23','S31'];
const C8 = ['S07','S14','S15','S21','S24','S25','S29','S30'];
const TAG = '【演示·非生效规则】';
let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); c ? pass++ : fail++; };

function clientSandbox(mutator) {
  const html = fs.readFileSync(CLIENT, 'utf8');
  let code = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('chatModelScript'))[2];
  const store = {}, el = { value: '' };
  const document = {
    getElementById: id => id === 'chv3Inp' ? el : ({ innerHTML: '', hidden: false, querySelector: () => ({ scrollHeight: 0 }), setAttribute() {}, style: {} }),
    createElement: () => ({ style: { cssText: '' }, setAttribute() {}, appendChild() {}, className: '', textContent: '' }),
    querySelector: () => null, body: { appendChild() {} }
  };
  const sb = { console, document,
    sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
    showToast() {}, chatMvpRender() {}, FHES_AGENT_TOOLS: [], FHES_AGENT_TOOL_LEVEL: {}, chv3Ask() {} };
  sb.window = sb; vm.createContext(sb);
  if (mutator) code = mutator(code);
  vm.runInContext(code, sb);
  return sb;
}
const ask = (sb, sid, extra) => sb.chatModelExplain(sid, Object.assign({ sid, raw: RAW, view_mode: 'client', riskScreen: {} }, extra || {}));
const GENERIC = ['相关生活状态', '逾常', '生活状态'];

console.log('\n===== 1. B19 真生效（compliance=pass, ok=true）=====');
{
  const sb = clientSandbox();
  for (const sid of B19) {
    const ex = ask(sb, sid);
    ok(ex.ok === true && ex.compliance === 'pass', sid + ' 真生效 pass/ok=true（非demo）');
    ok(ex.evidence === 'B', sid + ' evidence 保留 B（未伪造）');
    const mc = 'MC_' + sid.slice(1).padStart(4, '0');
    ok(Array.isArray(ex.caseIds) && ex.caseIds.length >= 1 && ex.caseIds.indexOf(mc) >= 0, sid + ' caseIds 含 ' + mc);
    ok(ex.text.indexOf(TAG) < 0, sid + ' 文案无演示标注（真生效不标演示）');
    const noGeneric = GENERIC.every(g => ex.text.indexOf(g) < 0);
    ok(noGeneric, sid + ' 文案无泛化串（path/breakKey/layer 实质）');
  }
}

console.log('\n===== 2. A7 / C8 不受影响 =====');
{
  const sb = clientSandbox();
  for (const sid of A7) {
    const ex = ask(sb, sid);
    ok(ex.ok === true && ex.compliance === 'pass', sid + ' A7 仍 pass');
  }
  for (const sid of C8) {
    const ex = ask(sb, sid);
    ok(ex.ok === true && ex.compliance === 'demo' && ex.evidence === 'C', sid + ' C8 仍 demo/C（未被B19改动）');
  }
}

console.log('\n===== 3. 前置闸优先（不被B19补齐绕过）=====');
{
  const sb = clientSandbox();
  const noRaw = sb.chatModelExplain('S03', { sid: 'S03', raw: null, view_mode: 'client', riskScreen: {} });
  ok(noRaw.ok !== true || noRaw.needManualReview === true, 'S03 缺raw → 不出正常解释（needManualReview）');
  const risk = ask(sb, 'S03', { riskScreen: { suicidalIdea: true } });
  ok(risk.compliance === 'manual_review' && risk.ok !== true, 'S03 风控命中 → manual_review 优先于 B19 生效');
}

console.log('\n===== 4. 演示中和只影响 C8，B19 仍 pass =====');
{
  const sb = clientSandbox();
  sb.CH_DEMO_GATE.set(false);
  const c = ask(sb, 'S07');
  ok(c.compliance === 'not_eligible' && c.ok === false, 'set(false) → C8 回 not_eligible');
  const b = ask(sb, 'S03');
  ok(b.compliance === 'pass' && b.ok === true, 'set(false) → B19 仍 pass（不受演示开关影响）');
}

console.log('\n===== 5. 变异零假绿（改回 draft 必须被捕获）=====');
{
  // 变异函数：只在指定 sid 对象片段内替换（对象边界 = 下一个 "c":" 前）
  const mutateOne = (code, sid, from, to) => {
    const at = code.indexOf('"c":"' + sid + '"');
    if (at < 0) return code;
    const nx = code.indexOf('"c":"', at + 8);
    const seg = code.slice(at, nx > at ? nx : at + 900);
    if (seg.indexOf(from) < 0) return code;
    const newSeg = seg.replace(from, to);
    return code.slice(0, at) + newSeg + code.slice(at + seg.length);
  };
  // 变异：把 S03 改回 draft/false → 应回 not_eligible
  const sb = clientSandbox(code => mutateOne(code, 'S03', '"state":"active","enabled":true', '"state":"draft","enabled":false'));
  const ex = ask(sb, 'S03');
  ok(ex.compliance === 'not_eligible' && ex.ok === false, 'MV-S03回draft → not_eligible（断言捕获真实失败）');
  // 变异：去掉 S10 案例 → caseIds 应为空（证明案例断言不是假绿）
  const sb2 = clientSandbox(code => mutateOne(code, 'S10', '"caseIds":["MC_0010"]', '"caseIds":[]'));
  const ex2 = ask(sb2, 'S10');
  ok(Array.isArray(ex2.caseIds) && ex2.caseIds.length === 0, 'MV-S10去案例 → caseIds 空（断言可捕获）');
  // 变异：清空 S26 的 path → 文案应回退泛化串（证明文案断言不是假绿）
  const sb3 = clientSandbox(code => mutateOne(code, 'S26', '"path":["气","神"]', '"path":[]'));
  const ex3 = ask(sb3, 'S26');
  ok(ex3.text.indexOf('相关生活状态') >= 0, 'MV-S26清path → 文案回退泛化串（断言可捕获）');
}

console.log('\n==== SUMMARY: PASS=' + pass + ' FAIL=' + fail + ' ====');
process.exit(fail ? 1 : 0);
