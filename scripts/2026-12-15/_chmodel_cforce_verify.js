/*
 * C 级强推 active 被拦 — 反向变异零假绿核验（临时验证，只读真源）
 * 三态只翻一个字段：
 *   S2 原样(C,draft,false)          → not_eligible   （已由 TC-C2/TC-A1 覆盖）
 *   S3 强推 active+enabled(C,*,*)   → not_eligible   （已由 TC-C6/TC-A4 覆盖）
 *   S4 再翻 evidence C→B(B,*,*)     → pass           （本次新增，证明拦的真因是 evidence==='C'）
 * 若 S4 仍 not_eligible，说明变异管道失效或判据另有硬闸，需停手排查。
 */
const fs = require('fs'), vm = require('vm');
const CLIENT = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADVISOR = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const RAW = { duration: '几天', impact: '睡眠', stress: '没有' };
let fail = 0, pass = 0;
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
  // 演示通道默认 on；C 级红线三态断言须在关通道态下复验
  if (sb.CH_DEMO_GATE) sb.CH_DEMO_GATE.set(false);
  return sb;
}
function advisorSandbox(mutator) {
  const html = fs.readFileSync(ADVISOR, 'utf8');
  function grabFn(sig) { const i = html.indexOf(sig); if (i < 0) throw new Error('fn not found: ' + sig); let d = 0, s = false;
    for (let k = i; k < html.length; k++) { const c = html[k]; if (c === '{') { d++; s = true; } else if (c === '}') { d--; if (s && d === 0) return html.slice(i, k + 1); } } throw new Error('boundary: ' + sig); }
  function grabVar(sig) { const i = html.indexOf(sig); if (i < 0) throw new Error('var not found: ' + sig); let j = html.indexOf(';\r\n', i); if (j < 0) j = html.indexOf('\n', i); return html.slice(i, j + 1); }
  const m = html.match(/var MODEL_RULES_SEED=(\[[\s\S]*?\]);/); if (!m) throw new Error('MODEL_RULES_SEED not found');
  const parts = [ grabVar('var ME_DISCLAIM='), grabVar('var ME_RISK_KEYS='), grabVar('var ME_RISK_TEXT='),
    grabVar('var ME_BAN_BOTH='), grabVar('var ME_ALLOW_HEAD='), grabVar('var ME_BAN_CLIENT='),
    grabFn('function _meQuad('), grabFn('function consModelSanitize('), grabFn('function consModelExplain('),
    'var MODEL_RULES_SEED=' + m[1] + ';',
    'function fhesModelSeed(k){return k==="MODEL_RULES"?MODEL_RULES_SEED:[];}' ];
  let code = parts.join('\n');
  const sb = { console }; sb.window = sb; vm.createContext(sb);
  if (mutator) code = mutator(code);
  vm.runInContext(code, sb);
  return sb;
}
const cliEx = sb => sb.chatModelExplain('S07', { sid: 'S07', raw: RAW, view_mode: 'client', riskScreen: {} });
const advEx = sb => sb.consModelExplain('S07', { sid: 'S07', raw: RAW, view_mode: 'client', riskScreen: {} });

// 变异器：先强推 active+enabled，再（可选）翻 evidence C→B
function mutator(forceActive, flipEvidence) {
  return code => code.replace(
    /"c":"S07","sid":"skin"[^}]*?\}\s*/,
    seg => {
      let out = seg;
      if (forceActive) out = out.replace('"state":"draft","enabled":false', '"state":"active","enabled":true');
      if (flipEvidence) out = out.replace('"evidence":"C"', '"evidence":"B"');
      return out;
    }
  );
}

console.log('\n===== 客户端（线上 a343dde8）S07 三态 =====');
{
  let ex = cliEx(clientSandbox());
  ok(ex.compliance === 'not_eligible', 'S2 原样(C/draft/false) → not_eligible');
  ex = cliEx(clientSandbox(mutator(true, false)));
  ok(ex.compliance === 'not_eligible', 'S3 强推active+enabled(C/*/*) → not_eligible（evidence硬闸）');
  ex = cliEx(clientSandbox(mutator(true, true)));
  console.log('   S4 诊断 compliance=' + ex.compliance + ' ok=' + ex.ok + ' text=' + (ex.text || '').slice(0, 40));
  ok(ex.compliance === 'pass' && ex.ok === true, 'S4 强推active+evidence翻B(B/*/*) → pass（证明拦因是evidence=C）');
}
console.log('\n===== 顾问端（线上 caebeacc）S07 三态 =====');
{
  let ex = advEx(advisorSandbox());
  ok(ex.compliance === 'not_eligible', 'S2 原样(C/draft/false) → not_eligible');
  ex = advEx(advisorSandbox(mutator(true, false)));
  ok(ex.compliance === 'not_eligible', 'S3 强推active+enabled(C/*/*) → not_eligible（evidence硬闸）');
  ex = advEx(advisorSandbox(mutator(true, true)));
  console.log('   S4 诊断 compliance=' + ex.compliance + ' ok=' + ex.ok + ' text=' + (ex.text || '').slice(0, 40));
  ok(ex.compliance === 'pass' && ex.ok === true, 'S4 强推active+evidence翻B(B/*/*) → pass（证明拦因是evidence=C）');
}
console.log('\n=== RESULT pass=' + pass + ' fail=' + fail + ' ===');
process.exit(fail ? 1 : 0);
