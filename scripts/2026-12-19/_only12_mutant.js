'use strict';
/* ②部署源 变异测试：把②关键缺陷注入临时副本，确认断言真能捕获（零假绿）。
 * M1: 删 model GET 只读端点 → 历史回源失败
 * M2: 删 relay history 路由拦截 → history 404
 * M3: 删索引写入 → temp8_index 不存在
 * M4: 删 model GET 身份字段白名单 → 返回 cid（越权泄露）
 */
const fs = require('fs'), path = require('path'), http = require('http');
const { spawn } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const PKG = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RELAY_DEP = PKG + '/_publish_relay_newcloud', MODEL_DEP = PKG + '/fhes-model-svc';
const O12 = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.temp8_m2r3_deploy_only12_20261219';
const ROOT = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function safeRm(d) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {} }
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function token(sub) { return b64url({ alg: 'HS256', typ: 'JWT' }) + '.' + b64url({ sub: sub }) + '.sig'; }
function req(port, method, p, body, tok, extra) {
  return new Promise(res => {
    const d = body == null ? null : JSON.stringify(body), h = Object.assign({}, extra || {});
    if (d) { h['Content-Type'] = 'application/json'; h['Content-Length'] = Buffer.byteLength(d); }
    if (tok) h['x-fhes-user-token'] = tok;
    const r = http.request({ host: '127.0.0.1', port, path: p, method, headers: h }, x => {
      let b = ''; x.on('data', c => b += c); x.on('end', () => { let j = null; try { j = JSON.parse(b); } catch (e) {} res({ status: x.statusCode, body: b, json: j }); });
    });
    r.on('error', e => res({ status: 0, body: String(e.message), json: null }));
    if (d) r.write(d); r.end();
  });
}
function makeAuth() { return new Promise(res => { const s = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(q.url && q.url.indexOf('/auth/v1/user/me') >= 0 ? '{"id":"mock"}' : '{}'); }); s.listen(0, '127.0.0.1', () => res(s)); }); }
function wait(port, p, h) { return new Promise((res, rej) => { let t = 0; (async function poll() { const r = await req(port, 'GET', p, null, null, h); if (r.status === 200) return res(); if (t++ > 100) return rej(new Error('timeout ' + port)); setTimeout(poll, 100); })(); }); }
function seedDb(dir) {
  const src = path.join(RELAY_DEP, 'relay-data.db'); if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dir, 'relay-data.db'));
  ['relay-data.db-shm', 'relay-data.db-wal'].forEach(f => { try { fs.unlinkSync(path.join(dir, f)); } catch (e) {} });
  const d = new DatabaseSync(path.join(dir, 'relay-data.db'));
  const u = { id: 'custA', bound_advisor_id: 'advisorB' };
  d.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run('custA', JSON.stringify(u), new Date().toISOString());
  d.close();
}

async function mutant(name, mutateRelay, mutateModel, probe) {
  const work = path.join(ROOT, '_only12_mut_' + name); safeRm(work);
  const rw = path.join(work, 'relay'), mw = path.join(work, 'model');
  fs.mkdirSync(rw, { recursive: true }); fs.mkdirSync(mw, { recursive: true });
  ['server.js'].forEach(f => fs.copyFileSync(path.join(O12, 'relay', f), path.join(rw, f)));
  ['phi-crypto.js', 'phi.key'].forEach(f => fs.copyFileSync(path.join(RELAY_DEP, f), path.join(rw, f)));
  fs.writeFileSync(path.join(rw, 'fhes_model_gray.json'), JSON.stringify({ mode: 'ratio', ratio: 100, whitelist: [] }));
  fs.mkdirSync(path.join(rw, 'public'), { recursive: true }); seedDb(rw);
  fs.copyFileSync(path.join(O12, 'model', 'server.js'), path.join(mw, 'server.js'));
  ['kernel.js', 'surveys.json', 'prompts.js', 'temp8-core.js', 'model-manifest.json', 'svc.key', 'admin.key'].forEach(f => fs.copyFileSync(path.join(MODEL_DEP, f), path.join(mw, f)));
  try { fs.unlinkSync(path.join(mw, 'temp8-sessions.jsonl')); } catch (e) {}
  const MK = fs.readFileSync(path.join(mw, 'svc.key'), 'utf8').trim();
  if (mutateRelay) { const p = path.join(rw, 'server.js'); let s = fs.readFileSync(p, 'utf8'); const n = s.split(mutateRelay[0]).length - 1; if (n !== 1) { console.log('  MUT_ANCHOR_FAIL ' + name + ' relay count=' + n); return false; } fs.writeFileSync(p, s.replace(mutateRelay[0], mutateRelay[1])); }
  if (mutateModel) { const p = path.join(mw, 'server.js'); let s = fs.readFileSync(p, 'utf8'); const n = s.split(mutateModel[0]).length - 1; if (n !== 1) { console.log('  MUT_ANCHOR_FAIL ' + name + ' model count=' + n); return false; } fs.writeFileSync(p, s.replace(mutateModel[0], mutateModel[1])); }
  const auth = await makeAuth();
  const MP = 18830, RP = 18829;
  const mc = spawn(process.execPath, ['server.js'], { cwd: mw, env: Object.assign({}, process.env, { PORT: String(MP) }), stdio: 'ignore' });
  await wait(MP, '/health', { 'x-fhes-model-key': MK });
  const rc = spawn(process.execPath, ['server.js'], { cwd: rw, env: Object.assign({}, process.env, { PORT: String(RP), RELAY_CLOUD_ENDPOINT: 'http://127.0.0.1:' + auth.port, RELAY_BACKUP_CLOUD: 'false', RELAY_MIGRATE_FROM_CLOUD: 'false', RELAY_CLOUD_ENABLED: 'false', RELAY_READ_TOKEN_REQUIRED: '0', RELAY_AUTO_REVERT_DISABLED: '1', FHES_MODEL_SVC_URL: 'http://127.0.0.1:' + MP, FHES_MODEL_SVC_KEY: MK, FHES_MODEL_SVC_SHARECODE: 'M4RPGIZME6' }), stdio: 'ignore' });
  await wait(RP, '/api/health', null);
  const caught = await probe({ RP, MP, MK, rw, mw });
  rc.kill('SIGTERM'); mc.kill('SIGTERM'); auth.close(); await sleep(200); safeRm(work);
  return caught;
}

const sign = async RP => { const t = token('custA'); await req(RP, 'POST', '/api/fhes/consent?customer_key=custA', { grant_to: 'advisorB', scope: ['assess', 'temp8'], explicit: true }, t); };
const sessBody = id => ({ id, ts: Date.now(), durationSec: 1700, isReferenceOnly: false, customer_key: 'custA', readings: { left_big_toe: [36.5] }, scores: { A: 80, G: 70, T: 60, baseline8: 72 }, report: { anomalies: [] } });

(async () => {
  let caught = 0, missed = 0;
  // M1: 删 model GET 端点 → 历史回源应拿不到会话（断言：history sessions=0 或 degraded）
  {
    const r = await mutant('M1', null, ["  if (method === 'GET' && u === '/v1/temp8/session'){", "  if (method === 'GET' && u === '/v1/temp8/session__MUT'){"],
      async ({ RP, MP, MK }) => {
        await sign(RP); const t = token('advisorB');
        await req(RP, 'POST', '/api/model/temp8/session', sessBody('T8-M1'), t);
        const h = await req(RP, 'GET', '/api/temp8/history?customer_key=custA', null, t);
        return !(h.json && h.json.sessions && h.json.sessions.length >= 1); // 删端点后 history 拿不到会话→断言应判 FAIL→被捕获
      });
    console.log((r ? '  M1 CAUGHT' : '  M1 MISSED') + ' 删model GET端点'); r ? caught++ : missed++;
  }
  // M2: 删 relay history 路由拦截 → history 应 404
  {
    const r = await mutant('M2', [" || url === '/api/temp8/history'", ""], null,
      async ({ RP }) => {
        await sign(RP); const t = token('advisorB');
        const h = await req(RP, 'GET', '/api/temp8/history?customer_key=custA', null, t);
        return h.status === 404; // 删拦截后路由不识别→404→断言应判 FAIL→被捕获
      });
    console.log((r ? '  M2 CAUGHT' : '  M2 MISSED') + ' 删relay history路由'); r ? caught++ : missed++;
  }
  // M3: 删索引写入 → temp8_index 不存在
  {
    const r = await mutant('M3', ["          if(!isEval && _r && _r.ok && _p.id){", "          if(false && !isEval && _r && _r.ok && _p.id){"], null,
      async ({ RP, rw }) => {
        await sign(RP); const t = token('advisorB');
        await req(RP, 'POST', '/api/model/temp8/session', sessBody('T8-M3'), t);
        const d = new DatabaseSync(path.join(rw, 'relay-data.db'), { readOnly: true });
        const rows = d.prepare("SELECT data FROM kv WHERE collection='temp8_index'").all(); d.close();
        return rows.length === 0; // 删索引后无索引行→断言应判 FAIL→被捕获
      });
    console.log((r ? '  M3 CAUGHT' : '  M3 MISSED') + ' 删索引写入'); r ? caught++ : missed++;
  }
  // M4: model GET 身份白名单放开 → 返回 cid（越权泄露）
  {
    const r = await mutant('M4', null, ["'readings','scores','report','recvAt','traceId'];", "'readings','scores','report','recvAt','traceId','cid','customer_key'];"],
      async ({ RP, MP, MK, rw }) => {
        await sign(RP); const t = token('advisorB');
        // 直接往 model 会话存储塞一条含身份字段的记录（模拟历史脏数据），验证 GET 白名单这第二道闸
        const jl = require('path').join(MODEL_DEP, '..', 'x'); // placeholder
        const mJL = require('path').join('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25', '_only12_mut_M4', 'model', 'temp8-sessions.jsonl');
        fs.writeFileSync(mJL, JSON.stringify({ id:'T8-M4', ts:Date.now(), cid:'LEAK', phone:'13800000000', readings:{}, scores:{}, report:{} }) + '\n');
        const g = await req(MP, 'GET', '/v1/temp8/session?id=T8-M4', null, null, { 'x-fhes-model-key': MK });
        return !!(g.json && g.json.data && g.json.data.session && ('cid' in g.json.data.session || 'phone' in g.json.data.session)); // 放开白名单后身份泄露→被捕获
      });
    console.log((r ? '  M4 CAUGHT' : '  M4 MISSED') + ' 放开model身份白名单'); r ? caught++ : missed++;
  }
  console.log('\n==== ONLY12 MUTANT RESULT CAUGHT=' + caught + ' MISSED=' + missed + ' ====');
  process.exit(missed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
