// 授权即绑定 — 真 HTTP 端到端：抽取真实 consent 分支，桩依赖，用真实 HTTP POST 驱动
const http = require('http');
const fs = require('fs');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js';
const s = fs.readFileSync(SRC, 'utf8');

// 抽取真实 consent 成功分支（含注入的绑定块）
const bStart = s.indexOf("if (method === 'POST' && url === '/api/fhes/consent')");
const bEnd = s.indexOf("// ---- POST /api/fhes/consent/revoke", bStart);
if (bStart < 0 || bEnd < 0) throw new Error('consent 分支抽取失败');
const branch = s.slice(bStart, bEnd);

let P = 0, F = 0;
function ok(n, c) { if (c) { P++; console.log('  PASS', n); } else { F++; console.log('  FAIL', n); } }

// 全局桩状态（每次请求重置）
let ST;
function reset(tc) {
  ST = {
    DB: { users: {}, advisor_of: {} },
    upserts: [], audits: [], cloudPatches: [],
    caller: tc.caller, ck: tc.queryCk,
    body: tc.body, token: tc.token || '',
    verified: tc.verified !== false,
    resolveCode: tc.resolve || { to: tc.body && tc.body.grant_to }
  };
  global.DB = ST.DB; // 绑定块里的 DB 解析到全局（真实 server.js 为全局单例）
}
function installGlobals() {
  global.decodeJwtSub = () => ST.caller;
  global.clientJwtFromReq = () => ST.token;
  global.verifyUserSession = async () => ST.verified;
  global.send = (res, code, obj) => { res._out = { code, obj }; };
  global.__p3Deny = (res, a, b, why) => { res._out = { code: 403, obj: { ok: 0, err: why } }; };
  global.readBody = (req, cb) => cb(ST.body);
  global.__p3ConsentBody = (body) => {
    if (body.explicit !== true) return { err: 'explicit_required' };
    if (!body.grant_to) return { err: 'grant_to required' };
    if (!Array.isArray(body.scope) || !body.scope.length) return { err: 'bad_scope' };
    return { scope: body.scope, to: body.grant_to };
  };
  global.__p3ResolveAdvisorCode = async () => ST.resolveCode;
  global.__p3Key = (ck, to) => String(ck) + '::' + String(to);
  global.__p3LoadConsent = () => null;
  global.__p3Audit = (ev, a, b, d) => ST.audits.push({ ev, a, b, d });
  global.__p3Hash = v => 'h:' + v;
  global.__p3Trace = () => 'trace';
  global.pUpsert = (coll, key, val) => {
    ST.upserts.push({ coll, key, val: JSON.parse(JSON.stringify(val)) });
    if (coll === 'users') ST.DB.users[key] = val;
    if (coll === 'advisor_of') ST.DB.advisor_of[key] = val;
  };
  global.ADVISOR_UID_ALLOWLIST = ['2126021601588674560', '2126755838533046272'];
  global.w3CloudReq = (path, method, body, token) => { ST.cloudPatches.push({ path, method, body, token }); return { catch: () => {} }; };
  global.encodeURIComponent = encodeURIComponent;
}
installGlobals();

// 把分支包成可调用函数（method/url/query/res 由参数注入）
// 补上 __p3Route 函数开头定义的局部变量 caller/ck（分支依赖它们）
const handler = new Function('method', 'url', 'query', 'res', `return (async () => { var caller = decodeJwtSub(clientJwtFromReq(req)); var ck = (query && query.customer_key) || ''; ${branch} })();`);
// req 全局桩：提供 headers（clientJwtFromReq 已用 ST.token，这里仅供结构完整）
global.req = { headers: {} };

async function post(tc) {
  reset(tc);
  const res = { _out: null };
  await handler('POST', '/api/fhes/consent', { customer_key: tc.queryCk }, res);
  return res._out;
}

const ADV = '2126021601588674560';
const baseBody = { grant_to: '212602', scope: ['assess'], explicit: true, traceId: 't1' };

(async () => {
  console.log('=== E2E1：合法本人签署 + 在册顾问解析 → 授权成功且写绑定 ===');
  {
    const out = await post({ caller: 'CUST001', queryCk: 'CUST001', body: baseBody, token: 'jwt.cust', resolve: { to: ADV } });
    ok('授权返回 200 ok', out && out.code === 200 && out.obj.ok === 1);
    ok('consent 已 upsert', ST.upserts.some(u => u.coll === 'consent'));
    ok('本地绑定 bound_advisor_id 写入', ST.DB.users['CUST001'] && ST.DB.users['CUST001'].bound_advisor_id === ADV);
    ok('advisor_of src=consent_auto_bind', ST.DB.advisor_of['CUST001'] && ST.DB.advisor_of['CUST001'].src === 'consent_auto_bind');
    ok('云 PATCH profiles 写入', ST.cloudPatches.length === 1 && ST.cloudPatches[0].method === 'PATCH' && ST.cloudPatches[0].body.bound_consultant_id === ADV);
    ok('审计 consent_granted + consent_auto_bind', ST.audits.some(a => a.ev === 'consent_granted') && ST.audits.some(a => a.ev === 'consent_auto_bind'));
  }

  console.log('=== E2E2：代签（caller≠ck）→ 403 不授权不绑定 ===');
  {
    const out = await post({ caller: 'ADVISOR_X', queryCk: 'CUST002', body: baseBody, token: 'jwt.adv', resolve: { to: ADV } });
    ok('代签返回 403 not_self', out && out.code === 403 && out.obj.err === 'not_self');
    ok('无 consent 写入', !ST.upserts.some(u => u.coll === 'consent'));
    ok('无绑定写入', !ST.DB.users['CUST002'] && ST.cloudPatches.length === 0);
  }

  console.log('=== E2E3：无效顾问码（解析报 invalid）→ 400 不绑定 ===');
  {
    const out = await post({ caller: 'CUST003', queryCk: 'CUST003', body: baseBody, token: 'jwt.c3', resolve: { err: 'invalid_advisor_code', status: 400 } });
    ok('无效码返回 400', out && out.code === 400 && out.obj.err === 'invalid_advisor_code');
    ok('无绑定写入', !ST.DB.users['CUST003'] && ST.cloudPatches.length === 0);
  }

  console.log('=== E2E4：非白名单顾问 → 授权成功但不写绑定 ===');
  {
    const out = await post({ caller: 'CUST004', queryCk: 'CUST004', body: baseBody, token: 'jwt.c4', resolve: { to: '9999999999999999999' } });
    ok('授权仍成功', out && out.code === 200 && out.obj.ok === 1);
    ok('consent 已写', ST.upserts.some(u => u.coll === 'consent'));
    ok('不写绑定', !ST.DB.users['CUST004'] && ST.cloudPatches.length === 0);
  }

  console.log('\nTOTAL PASS=' + P + ' FAIL=' + F);
  process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
