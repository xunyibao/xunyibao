'use strict';
/* 仅①同意链部署源专项验收：真 HTTP + mock 云鉴权 + 临时副本（不污染、不碰线上）
 * relay server.js 来自 .temp8_m2r3_deploy_only1_20261219/relay；依赖文件仍取 E 盘真源；model 零改。
 * 覆盖①全部契约 + 断言②③端点/标记不存在（防止误带上云）。
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const PKG = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RELAY_DEPLOY = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.temp8_m2r3_deploy_only1_20261219/relay';
const RELAY_SRC = PKG + '/_publish_relay_newcloud';
const MODEL_SRC = PKG + '/fhes-model-svc';
const ROOT = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const WORK = path.join(ROOT, '_only1_verify_work');
const RP = 18890, MP = 18891;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function safeRm(d) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {} }
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function token(sub) { return b64url({ alg: 'HS256', typ: 'JWT' }) + '.' + b64url({ sub: sub }) + '.sig'; }
let pass = 0, fail = 0;
function rec(name, ok, detail) { if (ok) { pass++; console.log('PASS', name, detail || ''); } else { fail++; console.log('FAIL', name, detail || ''); } }

function req(port, method, urlPath, body, tok, extra) {
  return new Promise(resolve => {
    const data = body == null ? null : JSON.stringify(body);
    const headers = Object.assign({}, extra || {});
    if (data) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(data); }
    if (tok) headers['x-fhes-user-token'] = tok;
    const r = http.request({ host: '127.0.0.1', port, path: urlPath, method, headers }, res => {
      let b = ''; res.on('data', c => b += c); res.on('end', () => {
        let j = null; try { j = JSON.parse(b); } catch (e) {}
        resolve({ status: res.statusCode, body: b, json: j });
      });
    });
    r.on('error', e => resolve({ status: 0, body: String(e.message), json: null }));
    if (data) r.write(data);
    r.end();
  });
}
function makeAuthServer() {
  return new Promise(resolve => {
    const s = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(req.url && req.url.indexOf('/auth/v1/user/me') >= 0 ? '{"id":"mock","sub":"mock"}' : '{}');
    });
    s.listen(0, '127.0.0.1', () => resolve({ server: s, port: s.address().port }));
  });
}
function seedRelayDb(dir, pairs) {
  const dbSrc = path.join(RELAY_SRC, 'relay-data.db');
  if (fs.existsSync(dbSrc)) fs.copyFileSync(dbSrc, path.join(dir, 'relay-data.db'));
  ['relay-data.db-shm', 'relay-data.db-wal'].forEach(f => { try { fs.unlinkSync(path.join(dir, f)); } catch (e) {} });
  const d = new DatabaseSync(path.join(dir, 'relay-data.db'));
  pairs.forEach(function (p) {
    const row = d.prepare("SELECT data FROM kv WHERE collection='users' AND key=?").get(p[0]);
    const u = row ? JSON.parse(row.data) : { id: p[0] };
    u.bound_advisor_id = p[1];
    d.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(p[0], JSON.stringify(u), new Date().toISOString());
  });
  d.close();
}
function waitPort(port, pathP, headers, want, tries) {
  return new Promise((resolve, reject) => {
    let t = 0;
    (async function poll() {
      const r = await req(port, 'GET', pathP, null, null, headers);
      if (r.status === (want || 200)) return resolve();
      if (t++ > (tries || 100)) return reject(new Error('port timeout ' + port + ' got ' + r.status));
      setTimeout(poll, 100);
    })();
  });
}

(async function main() {
  safeRm(WORK);
  const rw = path.join(WORK, 'relay'), mw = path.join(WORK, 'model');
  fs.mkdirSync(rw, { recursive: true }); fs.mkdirSync(mw, { recursive: true });
  // relay: server.js 来自仅①部署源；依赖取 E 盘真源
  fs.copyFileSync(path.join(RELAY_DEPLOY, 'server.js'), path.join(rw, 'server.js'));
  ['phi-crypto.js', 'phi.key'].forEach(f => { const s = path.join(RELAY_SRC, f); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(rw, f)); });
  fs.mkdirSync(path.join(rw, 'public'), { recursive: true });
  fs.writeFileSync(path.join(rw, 'fhes_model_gray.json'), JSON.stringify({ mode: 'ratio', ratio: 100, whitelist: [] }));
  const C = 'custA', ADV = 'advisorB', OTHER = 'outsiderC', C2 = 'custD';
  seedRelayDb(rw, [[C, ADV], [C2, ADV]]);
  // model 零改副本
  ['server.js', 'kernel.js', 'surveys.json', 'prompts.js', 'temp8-core.js', 'model-manifest.json', 'svc.key', 'admin.key'].forEach(f => {
    const s = path.join(MODEL_SRC, f); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(mw, f));
  });
  try { fs.unlinkSync(path.join(mw, 'temp8-sessions.jsonl')); } catch (e) {}
  const MK = fs.readFileSync(path.join(mw, 'svc.key'), 'utf8').trim();

  const auth = await makeAuthServer();
  const mch = spawn(process.execPath, ['server.js'], { cwd: mw, env: Object.assign({}, process.env, { PORT: String(MP) }), stdio: 'ignore' });
  await waitPort(MP, '/health', { 'x-fhes-model-key': MK }, 200);
  const renv = Object.assign({}, process.env, {
    PORT: String(RP), RELAY_CLOUD_ENDPOINT: 'http://127.0.0.1:' + auth.port,
    RELAY_BACKUP_CLOUD: 'false', RELAY_MIGRATE_FROM_CLOUD: 'false', RELAY_CLOUD_ENABLED: 'false',
    RELAY_READ_TOKEN_REQUIRED: '0', RELAY_AUTO_REVERT_DISABLED: '1',
    FHES_MODEL_SVC_URL: 'http://127.0.0.1:' + MP, FHES_MODEL_SVC_KEY: MK, FHES_MODEL_SVC_SHARECODE: 'M4RPGIZME6'
  });
  const rch = spawn(process.execPath, ['server.js'], { cwd: rw, env: renv, stdio: ['ignore', 'pipe', 'pipe'] });
  let rlog = ''; rch.stdout.on('data', x => rlog += x); rch.stderr.on('data', x => rlog += x);
  try { await waitPort(RP, '/api/health', null, 200); } catch (e) { console.log('RELAY_START_FAIL', rlog.slice(-600)); process.exit(2); }

  const tokC = token(C), tokAdv = token(ADV), tokOther = token(OTHER);
  const evalBody = ck => ({ customer_key: ck, readings: { left_big_toe: [36.5, 36.6], right_big_toe: [36.5, 36.6], left_instep: [36.6, 36.7], right_instep: [36.6, 36.7], left_ankle: [36.7, 36.8], right_ankle: [36.7, 36.8], left_knee: [36.8, 36.9], right_knee: [36.8, 36.9] }, durationSec: 1700, mode: 'manual' });

  console.log('\n===== ① 同意链（仅①部署源）=====');
  rec('temp8 evaluate 无 token 401', (await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), null)).status === 401);
  rec('temp8 evaluate 无 customer_key 403', (await req(RP, 'POST', '/api/model/temp8/evaluate', { readings: {} }, tokAdv)).status === 403);
  rec('无 consent 顾问 evaluate 403', (await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv)).status === 403);
  rec('第三方越权 evaluate 403', (await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokOther)).status === 403);
  const noExplicit = await req(RP, 'POST', '/api/fhes/consent?customer_key=' + C, { grant_to: ADV, scope: ['temp8'] }, tokC);
  rec('缺 explicit 400（temp8 默认不签）', noExplicit.status === 400);
  const proxySign = await req(RP, 'POST', '/api/fhes/consent?customer_key=' + C, { grant_to: ADV, scope: ['temp8'], explicit: true }, tokAdv);
  rec('顾问代签 403', proxySign.status === 403);
  const signNarrow = await req(RP, 'POST', '/api/fhes/consent?customer_key=' + C, { grant_to: ADV, scope: ['assess'], explicit: true }, tokC);
  rec('仅签 assess scope 200', signNarrow.status === 200 && signNarrow.json.version === 1);
  rec('scope 隔离：仅 assess → temp8 403', (await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv)).status === 403);
  const signT8 = await req(RP, 'POST', '/api/fhes/consent?customer_key=' + C, { grant_to: ADV, scope: ['assess', 'temp8'], explicit: true, traceId: 'only1-consent-1' }, tokC);
  rec('本人显式签署含 temp8 200 v2', signT8.status === 200 && signT8.json.version === 2, JSON.stringify(signT8.json || {}));
  const evOk = await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv);
  rec('双授权 evaluate 200（①链路通）', evOk.status === 200 && evOk.json.ok === true, 'status=' + evOk.status + ' body=' + evOk.body.slice(0, 120));
  rec('evaluate 回云端 score', !!(evOk.json && evOk.json.data && evOk.json.data.score && evOk.json.data.score.baseline8 != null));
  rec('①回包无 grayHit 字段（③未带）', evOk.json && !('grayHit' in evOk.json), 'keys=' + Object.keys(evOk.json || {}).join(','));

  console.log('\n===== ① 审计 + 撤销 =====');
  const rev = await req(RP, 'POST', '/api/fhes/consent/revoke?customer_key=' + C, { grant_to: ADV }, tokC);
  rec('撤销 temp8 200', rev.status === 200 && rev.json.revoked_at > 0);
  rec('撤销后 evaluate 立即 403', (await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv)).status === 403);
  // 重新签回以便审计与 PII 验证
  await req(RP, 'POST', '/api/fhes/consent?customer_key=' + C, { grant_to: ADV, scope: ['assess', 'temp8'], explicit: true }, tokC);
  await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv);
  const sessBody = (id, ck) => ({ id: id, ts: Date.now(), durationSec: 1700, isReferenceOnly: false, customer_key: ck, readings: { left_big_toe: [36.5] }, scores: { A: 80, G: 70, T: 60, baseline8: 72 }, report: { anomalies: [] } });
  rec('session 身份字段 400（PII 闸保留）', (await req(RP, 'POST', '/api/model/temp8/session', Object.assign(sessBody('T8-C-1', C), { cid: 'C', name: '张三' }), tokAdv)).status === 400);
  const sessOk = await req(RP, 'POST', '/api/model/temp8/session', sessBody('T8-C-1', C), tokAdv);
  rec('双授权 session 200（①链路通）', sessOk.status === 200 && sessOk.json.ok === true, 'body=' + sessOk.body.slice(0, 120));
  const db = new DatabaseSync(path.join(rw, 'relay-data.db'), { readOnly: true });
  const t8codes = db.prepare("SELECT code,count(*) n FROM events WHERE sys='p3' GROUP BY code").all().map(r => r.code + ':' + r.n);
  rec('temp8_access 审计真写', t8codes.some(x => x.indexOf('temp8_access') >= 0), t8codes.join(',').slice(0, 240));
  const payloads = db.prepare("SELECT payload FROM events WHERE code='temp8_access'").all().map(r => r.payload).join(' ');
  rec('审计 payload 无 PHI 明文', payloads.indexOf('张三') < 0 && payloads.indexOf('36.5') < 0, 'len=' + payloads.length);
  const idxRows = db.prepare("SELECT data FROM kv WHERE collection='temp8_index'").all();
  rec('temp8_index 不存在（②未带）', idxRows.length === 0, 'rows=' + idxRows.length);
  db.close();

  console.log('\n===== 防误带：②③端点/配置不存在 =====');
  const hist = await req(RP, 'GET', '/api/temp8/history?customer_key=' + C, null, tokAdv);
  rec('history 端点不存在（②未带）', hist.status !== 200 || !(hist.json && hist.json.ok === 1), 'status=' + hist.status + ' body=' + hist.body.slice(0, 80));
  const gray = await req(RP, 'GET', '/api/model/gray', null, null);
  rec('gray 无 temp8 统计字段（③未带）', gray.status === 200 && !(gray.json && gray.json.temp8), 'temp8=' + JSON.stringify(gray.json && gray.json.temp8));
  const mGet = await req(MP, 'GET', '/v1/temp8/session?id=T8-C-1', null, { 'x-fhes-model-key': MK });
  rec('模型云无 GET 端点（②未带）', mGet.status === 404 || !(mGet.json && mGet.json.ok === true && mGet.json.data && mGet.json.data.found === true), 'status=' + mGet.status);
  const allAfter = await req(RP, 'GET', '/api/all');
  rec('既有 /api/all 不破坏', allAfter.status === 200 && allAfter.json.ok !== false);

  if (rlog && /error|exception|throw|TypeError|ReferenceError/i.test(rlog)) console.log('\n[RELAY LOG]\n' + rlog.slice(-1500));
  rch.kill('SIGTERM'); mch.kill('SIGTERM'); auth.server.close();
  await sleep(250); safeRm(WORK);
  console.log('\n==== RESULT ====');
  console.log('PASS=' + pass + ' FAIL=' + fail + ' TOTAL=' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => { console.error('EXC', e); process.exit(2); });
