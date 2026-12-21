'use strict';
/* M2 余三项 ①②③ 本地验收：真 HTTP + mock 云鉴权 + 临时副本（不污染源、不碰线上）
 * ①同意链 scope/双授权/审计 ②跨端云历史 索引+只读回源+隔离 ③灰度 ratio 放量
 * mock 只让 verifyUserSession 通过；JWT sub 自造；其余全是产品真实代码。
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const PKG = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RELAY_SRC = PKG + '/_publish_relay_newcloud';
const MODEL_SRC = PKG + '/fhes-model-svc';
const ROOT = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const WORK = path.join(ROOT, '_m2r3_verify_work');
const RP = 18790, MP = 18791;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function safeRm(d) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {} }
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function token(sub) { return b64url({ alg: 'HS256', typ: 'JWT' }) + '.' + b64url({ sub: sub }) + '.sig'; }
function hash(v) { var h = 0; v = String(v || ''); for (var i = 0; i < v.length; i++) h = (h * 31 + v.charCodeAt(i)) | 0; return Math.abs(h) % 100; }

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
      if (req.url && req.url.indexOf('/auth/v1/user/me') >= 0) {
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"id":"mock","sub":"mock"}'); return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{}');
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
  // relay 副本
  ['server.js', 'phi-crypto.js', 'phi.key', 'fhes_model_gray.json'].forEach(f => {
    const s = path.join(RELAY_SRC, f); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(rw, f));
  });
  fs.mkdirSync(path.join(rw, 'public'), { recursive: true });
  // 灰度配 ratio=100（R7 默认探针）
  fs.writeFileSync(path.join(rw, 'fhes_model_gray.json'), JSON.stringify({ mode: 'ratio', ratio: 100, whitelist: [] }));
  const C = 'custA', ADV = 'advisorB', OTHER = 'outsiderC', C2 = 'custD';
  const GHIT = 'grayHitCk' + (hash('grayHitCk') < 50 ? '' : 'X'); // 确保命中样本
  seedRelayDb(rw, [[C, ADV], [C2, ADV], [GHIT, ADV]]);
  // model 副本
  ['server.js', 'kernel.js', 'surveys.json', 'prompts.js', 'temp8-core.js', 'model-manifest.json', 'svc.key', 'admin.key'].forEach(f => {
    const s = path.join(MODEL_SRC, f); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(mw, f));
  });
  try { fs.unlinkSync(path.join(mw, 'temp8-sessions.jsonl')); } catch (e) {}
  const MK = fs.readFileSync(path.join(mw, 'svc.key'), 'utf8').trim();

  const auth = await makeAuthServer();
  // model server
  const mch = spawn(process.execPath, ['server.js'], { cwd: mw, env: Object.assign({}, process.env, { PORT: String(MP) }), stdio: 'ignore' });
  await waitPort(MP, '/health', { 'x-fhes-model-key': MK }, 200);
  // relay server
  const renv = Object.assign({}, process.env, {
    PORT: String(RP), RELAY_CLOUD_ENDPOINT: 'http://127.0.0.1:' + auth.port,
    RELAY_BACKUP_CLOUD: 'false', RELAY_MIGRATE_FROM_CLOUD: 'false', RELAY_CLOUD_ENABLED: 'false',
    RELAY_READ_TOKEN_REQUIRED: '0', RELAY_AUTO_REVERT_DISABLED: '1',
    FHES_MODEL_SVC_URL: 'http://127.0.0.1:' + MP, FHES_MODEL_SVC_KEY: MK, FHES_MODEL_SVC_SHARECODE: 'M4RPGIZME6'
  });
  const rch = spawn(process.execPath, ['server.js'], { cwd: rw, env: renv, stdio: ['ignore', 'pipe', 'pipe'] });
  let rlog = ''; rch.stdout.on('data', x => rlog += x); rch.stderr.on('data', x => rlog += x);
  try { await waitPort(RP, '/api/health', null, 200); } catch (e) { console.log('RELAY_START_FAIL', rlog.slice(-600)); process.exit(2); }

  const tokC = token(C), tokAdv = token(ADV), tokOther = token(OTHER), tokC2 = token(C2), tokGH = token(GHIT);
  const sessBody = (id, ck) => ({ id: id, ts: Date.now(), durationSec: 1700, isReferenceOnly: false, customer_key: ck, readings: { left_big_toe: [36.5] }, scores: { A: 80, G: 70, T: 60, baseline8: 72 }, report: { anomalies: [] } });
  const evalBody = ck => ({ customer_key: ck, readings: { left_big_toe: [36.5, 36.6], right_big_toe: [36.5, 36.6], left_instep: [36.6, 36.7], right_instep: [36.6, 36.7], left_ankle: [36.7, 36.8], right_ankle: [36.7, 36.8], left_knee: [36.8, 36.9], right_knee: [36.8, 36.9] }, durationSec: 1700, mode: 'manual' });

  console.log('\n===== ① 同意链 =====');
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
  const signT8 = await req(RP, 'POST', '/api/fhes/consent?customer_key=' + C, { grant_to: ADV, scope: ['assess', 'temp8'], explicit: true, traceId: 't8-consent-1' }, tokC);
  rec('本人显式签署含 temp8 200 v2', signT8.status === 200 && signT8.json.version === 2, JSON.stringify(signT8.json || {}));
  const evOk = await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv);
  rec('双授权 evaluate 200 + grayHit', evOk.status === 200 && evOk.json.ok === true && evOk.json.grayHit === true, 'status=' + evOk.status + ' body=' + evOk.body.slice(0, 120));
  rec('evaluate 回云端 score', !!(evOk.json && evOk.json.data && evOk.json.data.score && evOk.json.data.score.baseline8 != null));

  console.log('\n===== ③ 灰度（ratio）=====');
  const gray100 = await req(RP, 'GET', '/api/model/gray', null, null);
  rec('gray 端点 temp8 字段', gray100.status === 200 && gray100.json.temp8 && gray100.json.temp8.algo === 'TEMP8/1.0', JSON.stringify(gray100.json && gray100.json.temp8));
  fs.writeFileSync(path.join(rw, 'fhes_model_gray.json'), JSON.stringify({ mode: 'ratio', ratio: 0, whitelist: [] }));
  await sleep(120);
  const evOff = await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv);
  rec('ratio=0 → degraded gray_off', evOff.status === 200 && evOff.json.ok === false && evOff.json.reason === 'gray_off' && evOff.json.grayHit === false, 'body=' + evOff.body.slice(0, 120));
  fs.writeFileSync(path.join(rw, 'fhes_model_gray.json'), JSON.stringify({ mode: 'ratio', ratio: 100, whitelist: [] }));
  await sleep(120);

  console.log('\n===== ② 跨端云历史 =====');
  const pii = Object.assign(sessBody('T8-C-1', C), { cid: 'C', name: '张三' });
  rec('session 身份字段 400', (await req(RP, 'POST', '/api/model/temp8/session', pii, tokAdv)).status === 400);
  const sessOk = await req(RP, 'POST', '/api/model/temp8/session', sessBody('T8-C-1', C), tokAdv);
  rec('双授权 session 200', sessOk.status === 200 && sessOk.json.ok === true, 'body=' + sessOk.body.slice(0, 120));
  const sessOk2 = await req(RP, 'POST', '/api/model/temp8/session', sessBody('T8-C-2', C), tokAdv);
  rec('第二条 session 200', sessOk2.status === 200 && sessOk2.json.ok === true);
  await sleep(150);
  const mGet = await req(MP, 'GET', '/v1/temp8/session?id=T8-C-1', null, null, { 'x-fhes-model-key': MK });
  rec('模型云 GET 只读 200 found', mGet.status === 200 && mGet.json.ok === true && mGet.json.data.found === true, 'body=' + mGet.body.slice(0, 120));
  rec('模型云 GET 仅白名单字段', !!(mGet.json && mGet.json.data.session && mGet.json.data.session.id === 'T8-C-1' && !('cid' in mGet.json.data.session) && !('customer_key' in mGet.json.data.session)));
  rec('模型云 GET 无 key 403', (await req(MP, 'GET', '/v1/temp8/session?id=T8-C-1', null)).status === 403);
  const hist = await req(RP, 'GET', '/api/temp8/history?customer_key=' + C, null, tokAdv);
  rec('history 双授权 200 且 2 条', hist.status === 200 && hist.json.ok === 1 && hist.json.sessions.length === 2 && hist.json.source === 'cloud', 'body=' + hist.body.slice(0, 160));
  rec('history 会话含 id/scores 且无身份', hist.json && hist.json.sessions.length === 2 && hist.json.sessions[0].id && !('cid' in hist.json.sessions[0]) && !('customer_key' in hist.json.sessions[0]));
  rec('history 无 consent 403', (await req(RP, 'GET', '/api/temp8/history?customer_key=' + C2, null, tokAdv)).status === 403);
  rec('history 第三方越权 403', (await req(RP, 'GET', '/api/temp8/history?customer_key=' + C, null, tokOther)).status === 403);
  rec('history 无 customer_key 400', (await req(RP, 'GET', '/api/temp8/history', null, tokAdv)).status === 400);

  console.log('\n===== 审计 + 撤销 + 兼容 =====');
  const db = new DatabaseSync(path.join(rw, 'relay-data.db'), { readOnly: true });
  const t8codes = db.prepare("SELECT code,count(*) n FROM events WHERE sys='p3' GROUP BY code").all().map(r => r.code + ':' + r.n);
  rec('temp8_access 审计真写', t8codes.some(x => x.indexOf('temp8_access') >= 0), t8codes.join(',').slice(0, 240));
  const payloads = db.prepare("SELECT payload FROM events WHERE code='temp8_access'").all().map(r => r.payload).join(' ');
  rec('审计 payload 无 PHI 明文', payloads.indexOf('张三') < 0 && payloads.indexOf('36.5') < 0, 'len=' + payloads.length);
  const idxRaw = db.prepare("SELECT data FROM kv WHERE collection='temp8_index'").all();
  const idx = idxRaw.map(r => { try { return JSON.parse(r.data); } catch (e) { return {}; } });
  rec('temp8_index 加密索引写入', idx.length === 1 && Array.isArray(idx[0].ids) && idx[0].ids.length === 2 && !!idx[0].cidEnc, 'rows=' + idx.length + ' ids=' + (idx[0].ids || []).length + ' enc=' + !!idx[0].cidEnc);
  db.close();
  const rev = await req(RP, 'POST', '/api/fhes/consent/revoke?customer_key=' + C, { grant_to: ADV }, tokC);
  rec('撤销 temp8 200', rev.status === 200 && rev.json.revoked_at > 0);
  rec('撤销后 evaluate 立即 403', (await req(RP, 'POST', '/api/model/temp8/evaluate', evalBody(C), tokAdv)).status === 403);
  rec('撤销后 history 立即 403', (await req(RP, 'GET', '/api/temp8/history?customer_key=' + C, null, tokAdv)).status === 403);
  const allAfter = await req(RP, 'GET', '/api/all');
  rec('既有 /api/all 不破坏', allAfter.status === 200 && allAfter.json.ok !== false);

  rch.kill('SIGTERM'); mch.kill('SIGTERM'); auth.server.close();
  await sleep(250); safeRm(WORK);
  console.log('\n==== RESULT ====');
  console.log('PASS=' + pass + ' FAIL=' + fail + ' TOTAL=' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => { console.error('EXC', e); process.exit(2); });
