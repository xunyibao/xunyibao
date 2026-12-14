/*
 * C 级 8 项演示通道 — 专项测试（只读真源，不写真源，不部署）
 * 覆盖：8 项放行 / 标注 / evidence 不伪造 / 真实C级仍拦 / 一键中和 / 前置闸优先 / 变异零假绿
 */
const fs = require('fs'), vm = require('vm');
const CLIENT = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const RAW = { duration: '几天', impact: '睡眠', stress: '没有' };
const TAG = '【演示·非生效规则】';
const DEMO_IDS = ['S07','S14','S15','S21','S24','S25','S29','S30'];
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

console.log('\n===== 1. 8 项演示放行（默认 on）=====');
{
  const sb = clientSandbox();
  ok(sb.CH_DEMO_GATE && sb.CH_DEMO_GATE.on === true, '总开关默认 on');
  for (const sid of DEMO_IDS) {
    const ex = ask(sb, sid);
    const good = ex.ok === true && ex.compliance === 'demo' && ex.demo === true;
    const noFake = ex.evidence === 'C' && Array.isArray(ex.caseIds) && ex.caseIds.length === 0;
    const textOk = ex.text.indexOf(TAG) >= 0 && /^该异常/.test(ex.text);
    ok(good, sid + ' 放行 ok/demo/compliance');
    ok(noFake, sid + ' evidence 保留C、caseIds空（不伪造）');
    ok(textOk, sid + ' 文案含演示标注且该异常开头');
  }
}

console.log('\n===== 2. 真实 C 级（非白名单）仍被红线拦 =====');
{
  const sb = clientSandbox();
  const ex = ask(sb, 'S99'); // 不存在 → no_rule
  ok(ex.compliance === 'no_rule', '非规则sid → no_rule（不误放行）');
  // 构造一个"真实 C 级但不在白名单"的规则：变异种子把 S07 的 c 改成 SXX，白名单不认
  const sb2 = clientSandbox(code => code.replace('"c":"S07","sid":"skin"', '"c":"S88","sid":"skin"'));
  const ex2 = ask(sb2, 'S88');
  ok(ex2.compliance === 'not_eligible' && ex2.ok === false, '真实C级(S88,非白名单) → 仍 not_eligible（红线未破）');
}

console.log('\n===== 3. 一键中和 set(false) =====');
{
  const sb = clientSandbox();
  sb.CH_DEMO_GATE.set(false);
  ok(sb.CH_DEMO_GATE.on === false, 'set(false) 生效');
  let allBlocked = true;
  for (const sid of DEMO_IDS) {
    const ex = ask(sb, sid);
    if (!(ex.compliance === 'not_eligible' && ex.ok === false)) { allBlocked = false; console.log('   中和失败: ' + sid + ' → ' + ex.compliance); }
  }
  ok(allBlocked, '关通道后 8 项全部回 not_eligible（一键中和）');
  sb.CH_DEMO_GATE.set(true);
  ok(ask(sb, 'S07').compliance === 'demo', 'set(true) 恢复演示放行');
}

console.log('\n===== 4. 前置闸优先（不被演示通道接管）=====');
{
  const sb = clientSandbox();
  let ex = sb.chatModelExplain('S07', { sid: 'S07', raw: null, view_mode: 'client', riskScreen: {} });
  ok(ex.compliance === 'manual_review', '缺raw → manual_review 优先于 demo');
  ex = ask(sb, 'S07', { riskScreen: { suicidalIdea: true } });
  ok(ex.compliance === 'manual_review', '风控命中 → manual_review 优先于 demo');
}

console.log('\n===== 5. 变异零假绿（断言必须真捕获）=====');
{
  // 变异：把白名单清空 → 8 项应回 not_eligible；若仍 demo 则假绿
  const sb1 = clientSandbox(code => code.replace('ids:{S07:1,S14:1,S15:1,S21:1,S24:1,S25:1,S29:1,S30:1}', 'ids:{}'));
  ok(ask(sb1, 'S07').compliance === 'not_eligible', '变异:清空白名单 → 拦截（捕获）');
  // 变异：把合规文案改成命中黑名单（"诊断"裸词）→ sanitize 应拦，回退 not_eligible
  const sb2 = clientSandbox(code => code.replace("breakKey:'形气先后'", "breakKey:'形气诊断'"));
  ok(ask(sb2, 'S07').compliance === 'not_eligible', '变异:文案命中黑名单 → 回退拦截（捕获）');
  // 变异：去掉 evidence 保留C的强制（改成 pass）→ evidence 应变B，断言应捕获异常
  const sb3 = clientSandbox(code => code.replace("ex.evidence='C'", "ex.evidence='B'"));
  ok(ask(sb3, 'S07').evidence === 'B' && ask(sb3, 'S07').evidence !== 'C', '变异:evidence被改B → 可被检测（对照真源仍C）');
  ok(ask(clientSandbox(), 'S07').evidence === 'C', '真源 evidence 仍C（前一条变异未污染真源）');
}

console.log('\n===== 6. 8 项内容逐一补齐（泛化文案不再出现）=====');
{
  const sb = clientSandbox();
  const expectPart = { S07:'皮肤状态', S14:'饮食状态', S15:'行为倾向', S21:'口腔状态', S24:'体重状态', S25:'毛发状态', S29:'行为倾向', S30:'信息状态' };
  for (const sid of DEMO_IDS) {
    const ex = ask(sb, sid);
    ok(ex.text.indexOf(expectPart[sid]) >= 0, sid + ' 文案含补充内容「' + expectPart[sid] + '」');
  }
}

console.log('\n=== RESULT pass=' + pass + ' fail=' + fail + ' ===');
process.exit(fail ? 1 : 0);
