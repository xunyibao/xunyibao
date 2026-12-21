// 授权即绑定 — 行为桩：抽取实际注入代码块，模拟不同 to/token 场景验证写入精确性
const fs = require('fs');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js';
const s = fs.readFileSync(SRC, 'utf8');

// 从真实文件抽取注入块（标记起点 → 外层 catch(e){} 结束，紧邻 send(res,200)）
const start = s.indexOf('/* ===== __FHES_CONSENT_BIND_V1__');
if (start < 0) throw new Error('注入块未找到');
const sendMark = "          send(res, 200, { ok: 1, consent_id: rec.consent_id";
const end = s.indexOf(sendMark, start);
if (end < 0) throw new Error('注入块结束未找到');
const block = s.slice(start, end);

let P = 0, F = 0;
function ok(n, c) { if (c) { P++; console.log('  PASS', n); } else { F++; console.log('  FAIL', n); } }

// 构造执行环境
function makeCtx(to, allowlist, hasToken) {
  const writes = { users: [], advisorOf: [], cloudPatch: [], audit: [] };
  const ctx = {
    ck: 'CUST001', caller: 'CUST001', to: to,
    ADVISOR_UID_ALLOWLIST: allowlist,
    clientJwtFromReq: () => hasToken ? 'jwt.token.here' : '',
    DB: { users: {}, advisor_of: {} },
    pUpsert: (coll, key, val) => { if (coll === 'users') writes.users.push({ key, val: JSON.parse(JSON.stringify(val)) }); if (coll === 'advisor_of') writes.advisorOf.push({ key, val: JSON.parse(JSON.stringify(val)) }); },
    w3CloudReq: (path, method, body, token) => { writes.cloudPatch.push({ path, method, body, token }); return { catch: () => {} }; },
    __p3Audit: (ev, a, b, d) => writes.audit.push({ ev, a, b, d }),
    __p3Hash: x => 'h:' + x,
    rec: { consent_id: 'cs_1' }, ver: 1, req: {},
    v: { to: to },
    writes
  };
  return ctx;
}
const run = new Function('ctx', `with(ctx){ ${block} }`);

console.log('=== 场景1：在册顾问 UID + 有 token → 应写全部绑定 ===');
{
  const c = makeCtx('2126021601588674560', ['2126021601588674560', '2126755838533046272'], true);
  run(c);
  ok('写 users.bound_advisor_id', c.writes.users.length === 1 && c.writes.users[0].val.bound_advisor_id === '2126021601588674560');
  ok('写 advisor_of src=consent_auto_bind', c.writes.advisorOf.length === 1 && c.writes.advisorOf[0].val.src === 'consent_auto_bind');
  ok('云 PATCH profiles 字段一致', c.writes.cloudPatch.length === 1 && c.writes.cloudPatch[0].method === 'PATCH' && c.writes.cloudPatch[0].body.bound_consultant_id === '2126021601588674560');
  ok('云 PATCH 带 JWT', c.writes.cloudPatch[0].token === 'jwt.token.here');
  ok('审计 consent_auto_bind', c.writes.audit.length === 1 && c.writes.audit[0].ev === 'consent_auto_bind');
}

console.log('=== 场景2：非白名单 UID → 不写任何绑定 ===');
{
  const c = makeCtx('9999999999999999999', ['2126021601588674560', '2126755838533046272'], true);
  run(c);
  ok('不写 users', c.writes.users.length === 0);
  ok('不写 advisor_of', c.writes.advisorOf.length === 0);
  ok('不写云', c.writes.cloudPatch.length === 0);
  ok('不写审计', c.writes.audit.length === 0);
}

console.log('=== 场景3：空白名单（禁用） → 不写绑定 ===');
{
  const c = makeCtx('2126021601588674560', null, true);
  run(c);
  ok('白名单禁用时不写', c.writes.users.length === 0 && c.writes.cloudPatch.length === 0);
}

console.log('=== 场景4：在册顾问但无 token → 写本地主源，不写云 ===');
{
  const c = makeCtx('2126755838533046272', ['2126021601588674560', '2126755838533046272'], false);
  run(c);
  ok('仍写本地 users', c.writes.users.length === 1 && c.writes.users[0].val.bound_advisor_id === '2126755838533046272');
  ok('仍写 advisor_of', c.writes.advisorOf.length === 1);
  ok('无 token 不写云', c.writes.cloudPatch.length === 0);
}

console.log('=== 场景5：云写抛错被吞，不影响主流程（不抛出）===');
{
  const c = makeCtx('2126021601588674560', ['2126021601588674560'], true);
  c.w3CloudReq = () => { throw new Error('cloud down'); };
  let threw = false;
  try { run(c); } catch (e) { threw = true; }
  ok('云写异常被吞不抛出', !threw);
  ok('本地写入仍完成', c.writes.users.length === 1);
}

console.log('\nTOTAL PASS=' + P + ' FAIL=' + F);
process.exit(F ? 1 : 0);
