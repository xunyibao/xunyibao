/*
 * 顾问端 C 级 8 项演示通道 — 专项测试（只读真源，不写真源，不部署）
 * 沙箱按顾问端实际结构：提取常量 + 依赖函数 + consModelExplain 定义 + 注入覆盖块。
 */
const fs = require('fs'), vm = require('vm');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const RAW = { duration: '几天', impact: '睡眠', stress: '没有' };
const TAG = '【演示·非生效规则】';
const DEMO_IDS = ['S07','S14','S15','S21','S24','S25','S29','S30'];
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
  const html = fs.readFileSync(ADV, 'utf8');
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
  if (mutator) code = mutator(code);
  vm.runInContext(code, sb);
  return sb;
}
const ask = (sb, sid, extra) => sb.consModelExplain(sid, Object.assign({ sid, raw: RAW, view_mode: 'consultant', riskScreen: {} }, extra || {}));

console.log('\n===== 1. 8 项演示放行（默认 on，顾问端 view=consultant）=====');
{
  const sb = advisorSandbox();
  ok(sb.CH_DEMO_GATE && sb.CH_DEMO_GATE.on === true, '总开关默认 on');
  for (const sid of DEMO_IDS) {
    const ex = ask(sb, sid);
    const good = ex.ok === true && ex.compliance === 'demo' && ex.demo === true;
    const noFake = ex.evidence === 'C' && Array.isArray(ex.caseIds);
    const textOk = ex.text.indexOf(TAG) >= 0 && /^该异常/.test(ex.text);
    ok(good, sid + ' 放行 ok/demo/compliance');
    ok(noFake, sid + ' evidence保留C、caseIds取原规则(MC_00xx)=' + JSON.stringify(ex.caseIds));
    ok(textOk, sid + ' 文案含演示标注且该异常开头');
  }
}

console.log('\n===== 2. 真实 C 级（非白名单）仍被红线拦 =====');
{
  const sb = advisorSandbox();
  const ex = ask(sb, 'S99');
  ok(ex.compliance === 'no_rule', '非规则sid → no_rule');
  const sb2 = advisorSandbox(code => code.replace('"c":"S07","sid":"skin"', '"c":"S88","sid":"skin"'));
  const ex2 = ask(sb2, 'S88');
  ok(ex2.compliance === 'not_eligible' && ex2.ok === false, '真实C级(S88,非白名单) → 仍 not_eligible');
}

console.log('\n===== 3. 一键中和 set(false) =====');
{
  const sb = advisorSandbox();
  sb.CH_DEMO_GATE.set(false);
  ok(sb.CH_DEMO_GATE.on === false, 'set(false) 生效');
  let allBlocked = true;
  for (const sid of DEMO_IDS) {
    const ex = ask(sb, sid);
    if (!(ex.compliance === 'not_eligible' && ex.ok === false)) { allBlocked = false; console.log('   中和失败: ' + sid + ' → ' + ex.compliance); }
  }
  ok(allBlocked, '关通道后 8 项全部回 not_eligible');
  sb.CH_DEMO_GATE.set(true);
  ok(ask(sb, 'S07').compliance === 'demo', 'set(true) 恢复放行');
}

console.log('\n===== 4. 前置闸优先（不被演示通道接管）=====');
{
  const sb = advisorSandbox();
  let ex = sb.consModelExplain('S07', { sid: 'S07', raw: null, view_mode: 'consultant', riskScreen: {} });
  ok(ex.compliance === 'manual_review', '缺raw → manual_review 优先');
  ex = ask(sb, 'S07', { riskScreen: { suicidalIdea: true } });
  ok(ex.compliance === 'manual_review', '风控命中 → manual_review 优先');
}

console.log('\n===== 5. 变异零假绿 =====');
{
  const sb1 = advisorSandbox(code => code.replace('ids:{S07:1,S14:1,S15:1,S21:1,S24:1,S25:1,S29:1,S30:1}', 'ids:{}'));
  ok(ask(sb1, 'S07').compliance === 'not_eligible', '变异:清空白名单 → 拦截（捕获）');
  const sb2 = advisorSandbox(code => code.replace("breakKey:'形气先后'", "breakKey:'形气诊断'"));
  ok(ask(sb2, 'S07').compliance === 'not_eligible', '变异:文案命中黑名单 → 回退拦截（捕获）');
  const sb3 = advisorSandbox(code => code.replace("ex.evidence='C'", "ex.evidence='B'"));
  ok(ask(sb3, 'S07').evidence === 'B' && ask(advisorSandbox(), 'S07').evidence === 'C', '变异:evidence被改B可检测，真源仍C');
}

console.log('\n===== 6. 8 项内容逐一补齐 =====');
{
  const sb = advisorSandbox();
  const expectPart = { S07:'皮肤状态', S14:'饮食状态', S15:'行为倾向', S21:'口腔状态', S24:'体重状态', S25:'毛发状态', S29:'行为倾向', S30:'信息状态' };
  for (const sid of DEMO_IDS) ok(ask(sb, sid).text.indexOf(expectPart[sid]) >= 0, sid + ' 文案含「' + expectPart[sid] + '」');
}

console.log('\n===== 7. 运行时全局查找调用点覆盖（模拟真实工具调用）=====');
{
  const sb = advisorSandbox();
  // 模拟另一 script 块的调用方式：(typeof consModelExplain==='function')?consModelExplain(...)
  const ex = (typeof sb.consModelExplain === 'function') ? sb.consModelExplain('S07', { sid: 'S07', raw: RAW, view_mode: 'consultant', riskScreen: {} }) : null;
  ok(ex && ex.compliance === 'demo', '全局查找调用 → 拿到覆盖版（演示放行）');
}

console.log('\n=== RESULT pass=' + pass + ' fail=' + fail + ' ===');
process.exit(fail ? 1 : 0);
