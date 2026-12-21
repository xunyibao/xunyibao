'use strict';
/* temp8Algo 多算法版本并存 · 本地验收（真 HTTP + 临时副本，不污染真源/不碰线上）
 * 按规格 §四：①单版本零回归 ②版本路由 ③未知版本400拒绝 ④缺省兼容 ⑤历史可追溯+旧记录兼容
 * ⑥鉴权闸不退化 ⑦零改底线。测试版本仅注入临时副本，真源注册表不动。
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
const WORK = path.join(ROOT, '_temp8_algo_multiver_work');
const RP = 18890, MP = 18891;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function safeRm(d) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {} }
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function token(sub) { return b64url({ alg: 'HS256', typ: 'JWT' }) + '.' + b64url({ sub: sub }) + '.sig'; }

let pass = 0, fail = 0;
function rec(name, ok, detail) { if (ok) { pass++; console.log('PASS', name, detail || ''); } else { fail++; console.log('FAIL', name, detail || ''); } }

function req(port, method, urlPath, body, headers) {
  return new Promise(resolve => {
    const data = body == null ? null : JSON.stringify(body);
    const h = Object.assign({}, headers || {});
    if (data) { h['Content-Type'] = 'application/json'; h['Content-Length'] = Buffer.byteLength(data); }
    const r = http.request({ host: '127.0.0.1', port, path: urlPath, method, headers: h }, res => {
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
      if (req.url && req.url.indexOf('/auth/v1/user/me') >= 0) { res.writeHead(200, {'Content-Type':'application/json'}); res.end('{"id":"mock","sub":"mock"}'); return; }
      res.writeHead(200, {'Content-Type':'application/json'}); res.end('{}');
    });
    s.listen(0, '127.0.0.1', () => resolve({ server: s, port: s.address().port }));
  });
}
function seedRelayDb(dir, pairs) {
  const dbSrc = path.join(RELAY_SRC, 'relay-data.db');
  if (fs.existsSync(dbSrc)) fs.copyFileSync(dbSrc, path.join(dir, 'relay-data.db'));
  ['relay-data.db-shm','relay-data.db-wal'].forEach(f => { try { fs.unlinkSync(path.join(dir, f)); } catch(e){} });
  const d = new DatabaseSync(path.join(dir, 'relay-data.db'));
  pairs.forEach(p => {
    const row = d.prepare("SELECT data FROM kv WHERE collection='users' AND key=?").get(p[0]);
    const u = row ? JSON.parse(row.data) : { id: p[0] };
    u.bound_advisor_id = p[1];
    d.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(p[0], JSON.stringify(u), new Date().toISOString());
  });
  d.close();
}
async function waitPort(port, pathP, headers, want, tries) {
  let t = 0;
  for (;;) {
    const r = await req(port, 'GET', pathP, null, headers);
    if (r.status === (want || 200)) return;
    if (t++ > (tries || 100)) throw new Error('port timeout ' + port + ' got ' + r.status);
    await sleep(100);
  }
}
function copyFiles(src, dst, files) { files.forEach(f => { const s = path.join(src, f); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(dst, f)); }); }

(async function main() {
  safeRm(WORK);
  const rw = path.join(WORK, 'relay'), mw = path.join(WORK, 'model');
  fs.mkdirSync(rw, { recursive: true }); fs.mkdirSync(mw, { recursive: true });

  copyFiles(MODEL_SRC, mw, ['server.js','kernel.js','surveys.json','prompts.js','temp8-core.js','model-manifest.json','svc.key','admin.key']);
  try { fs.unlinkSync(path.join(mw, 'temp8-sessions.jsonl')); } catch(e){}
  const MK = fs.readFileSync(path.join(mw, 'svc.key'), 'utf8').trim();
  const MKEY = { 'x-fhes-model-key': MK };

  copyFiles(RELAY_SRC, rw, ['server.js','phi-crypto.js','phi.key','fhes_model_gray.json','fhes_temp8_algo.json']);
  fs.mkdirSync(path.join(rw, 'public'), { recursive: true });
  fs.writeFileSync(path.join(rw, 'fhes_model_gray.json'), JSON.stringify({ mode:'ratio', ratio:100, whitelist:[] }));
  fs.writeFileSync(path.join(rw, 'fhes_temp8_algo.json'), JSON.stringify({ default:'TEMP8/1.0', routes:[] }));
  const C = 'algoCust', ADV = 'advisorB';
  seedRelayDb(rw, [[C, ADV]]);

  const auth = await makeAuthServer();
  const mch = spawn(process.execPath, ['server.js'], { cwd: mw, env: Object.assign({}, process.env, { PORT: String(MP) }), stdio: ['ignore','pipe','pipe'] });
  let mlog=''; mch.stdout.on('data',x=>mlog+=x); mch.stderr.on('data',x=>mlog+=x);
  try { await waitPort(MP, '/health', MKEY, 200); } catch(e){ console.log('MODEL_START_FAIL', mlog.slice(-600)); process.exit(2); }
  const renv = Object.assign({}, process.env, {
    PORT: String(RP), RELAY_CLOUD_ENDPOINT: 'http://127.0.0.1:' + auth.port,
    RELAY_BACKUP_CLOUD:'false', RELAY_MIGRATE_FROM_CLOUD:'false', RELAY_CLOUD_ENABLED:'false',
    RELAY_READ_TOKEN_REQUIRED:'0', RELAY_AUTO_REVERT_DISABLED:'1',
    FHES_MODEL_SVC_URL:'http://127.0.0.1:'+MP, FHES_MODEL_SVC_KEY:MK, FHES_MODEL_SVC_SHARECODE:'M4RPGIZME6'
  });
  const rch = spawn(process.execPath, ['server.js'], { cwd: rw, env: renv, stdio: ['ignore','pipe','pipe'] });
  let rlog=''; rch.stdout.on('data',x=>rlog+=x); rch.stderr.on('data',x=>rlog+=x);
  try { await waitPort(RP, '/api/health', null, 200); } catch(e){ console.log('RELAY_START_FAIL', rlog.slice(-600)); process.exit(2); }

  const tokAdv = token(ADV), tokC = token(C);
  const AH = { 'x-fhes-user-token': tokAdv }, CH = { 'x-fhes-user-token': tokC };
  const readings = { left_big_toe:[36.5,36.6], right_big_toe:[36.5,36.6], left_instep:[36.6,36.7], right_instep:[36.6,36.7], left_ankle:[36.7,36.8], right_ankle:[36.7,36.8], left_knee:[36.8,36.9], right_knee:[36.8,36.9] };
  const evBody = { customer_key:C, readings, durationSec:1700, mode:'manual' };
  const H = { 'x-fhes-model-key': MK };

  await req(RP, 'POST', '/api/fhes/consent?customer_key='+C, { grant_to:ADV, scope:['assess','temp8'], explicit:true }, CH);

  console.log('\n===== ① 单版本零回归（默认 routes=[]，全走 TEMP8/1.0）=====');
  const ver = await req(MP, 'GET', '/v1/model/version', null, H);
  rec('version 回 temp8Algo=TEMP8/1.0', ver.status===200 && ver.json.data.temp8Algo==='TEMP8/1.0', JSON.stringify(ver.json&&ver.json.data&&ver.json.data.temp8Algo));
  rec('version 新增 temp8Algos 列表含 v1', Array.isArray(ver.json.data.temp8Algos) && ver.json.data.temp8Algos.indexOf('TEMP8/1.0')>=0, JSON.stringify(ver.json&&ver.json.data&&ver.json.data.temp8Algos));
  const evDef = await req(MP, 'POST', '/v1/temp8/evaluate', { readings, durationSec:1700 }, H);
  rec('evaluate 缺省出参 algo=TEMP8/1.0', evDef.status===200 && evDef.json.data.algo==='TEMP8/1.0' && evDef.json.data.score.baseline8!=null, JSON.stringify(evDef.json&&evDef.json.data&&evDef.json.data.algo));
  const gray = await req(RP, 'GET', '/api/model/gray', null, null);
  rec('gray 端点 algo=default 且 algoRoutes=[]', gray.status===200 && gray.json.temp8.algo==='TEMP8/1.0' && Array.isArray(gray.json.temp8.algoRoutes) && gray.json.temp8.algoRoutes.length===0, JSON.stringify(gray.json&&gray.json.temp8));
  const evRelay = await req(RP, 'POST', '/api/model/temp8/evaluate', evBody, AH);
  rec('relay evaluate 200 + algo回带 + grayHit', evRelay.status===200 && evRelay.json.ok===true && evRelay.json.algo==='TEMP8/1.0' && evRelay.json.grayHit===true && evRelay.json.data.algo==='TEMP8/1.0', 'status='+evRelay.status+' body='+evRelay.body.slice(0,300));

  console.log('\n===== ② D1 未知版本 400 拒绝（不静默降级）=====');
  const evBad = await req(MP, 'POST', '/v1/temp8/evaluate', { readings, durationSec:1700 }, Object.assign({}, H, {'x-fhes-temp8-algo':'TEMP8/9.9'}));
  rec('evaluate 未知版本 400', evBad.status===400 && evBad.json.error.code==='UNKNOWN_TEMP8_ALGO', 'status='+evBad.status+' body='+evBad.body.slice(0,120));
  rec('未知版本不返回 v1 分数(防假绿)', !(evBad.json && evBad.json.data && evBad.json.data.score), 'hasScore='+!!(evBad.json&&evBad.json.data&&evBad.json.data.score));
  const sessBad = await req(MP, 'POST', '/v1/temp8/session', { id:'BAD-ALGO', readings }, Object.assign({}, H, {'x-fhes-temp8-algo':'TEMP8/9.9'}));
  rec('session 未知版本 400', sessBad.status===400 && sessBad.json.error.code==='UNKNOWN_TEMP8_ALGO', 'status='+sessBad.status);

  console.log('\n===== ③ 历史可追溯 + 旧记录兼容 =====');
  const sessBody = id => ({ id, ts:Date.now(), durationSec:1700, isReferenceOnly:false, readings:{ left_big_toe:[36.5] }, scores:{ A:80,G:70,T:60,baseline8:72 }, report:{ anomalies:[] } });
  const sOk = await req(MP, 'POST', '/v1/temp8/session', sessBody('ALGO-S1'), H);
  rec('session 缺省写入 algo=TEMP8/1.0', sOk.status===200 && sOk.json.ok===true, 'body='+sOk.body.slice(0,100));
  const g1 = await req(MP, 'GET', '/v1/temp8/session?id=ALGO-S1', null, H);
  rec('GET 回带 algo=TEMP8/1.0', g1.status===200 && g1.json.data.session.algo==='TEMP8/1.0', JSON.stringify(g1.json&&g1.json.data&&g1.json.data.session&&g1.json.data.session.algo));
  const jf = path.join(mw, 'temp8-sessions.jsonl');
  const oldLine = JSON.stringify({ id:'OLD-S0', ts:1, durationSec:1700, readings:{}, scores:{}, report:{}, recvAt:1, traceId:'old' });
  fs.appendFileSync(jf, oldLine+'\n');
  const gOld = await req(MP, 'GET', '/v1/temp8/session?id=OLD-S0', null, H);
  rec('旧记录无 algo → GET 按 default 解释', gOld.status===200 && gOld.json.data.session.algo==='TEMP8/1.0', JSON.stringify(gOld.json&&gOld.json.data&&gOld.json.data.session&&gOld.json.data.session.algo));

  console.log('\n===== ④ 鉴权闸不退化 =====');
  rec('evaluate 无 key 403', (await req(MP, 'POST', '/v1/temp8/evaluate', { readings, durationSec:1700 })).status===403);
  rec('relay evaluate 无 token 401', (await req(RP, 'POST', '/api/model/temp8/evaluate', evBody)).status===401);
  rec('model GET 无 key 403', (await req(MP, 'GET', '/v1/temp8/session?id=ALGO-S1')).status===403);

  console.log('\n===== ⑤ relay 版本分流（配置 routes，临时副本）=====');
  const mf = path.join(mw, 'server.js');
  let msrc = fs.readFileSync(mf, 'utf8');
  const regAnchor = "var TEMP8_ALGOS = Object.freeze({ 'TEMP8/1.0': temp8 });";
  if (msrc.indexOf(regAnchor) < 0) { console.log('FAIL registry anchor missing for test-version inject'); fail++; }
  else {
    msrc = msrc.replace(regAnchor,
      "var _t8v2 = Object.assign({}, temp8); _t8v2.score = function(){ var s=temp8.score.apply(this,arguments); return Object.assign({},s,{baseline8: s.baseline8==null?null:Math.max(0,s.baseline8-7)}); };\n" +
      "var TEMP8_ALGOS = Object.freeze({ 'TEMP8/1.0': temp8, 'TEMP8/2.0-test': _t8v2 });");
    fs.writeFileSync(mf, msrc);
    mch.kill('SIGTERM'); await sleep(250);
    const mch2 = spawn(process.execPath, ['server.js'], { cwd: mw, env: Object.assign({}, process.env, { PORT: String(MP) }), stdio: 'ignore' });
    await waitPort(MP, '/health', MKEY, 200);
    fs.writeFileSync(path.join(rw, 'fhes_temp8_algo.json'), JSON.stringify({ default:'TEMP8/1.0', routes:[{ algo:'TEMP8/2.0-test', ratio:100, ckWhitelist:[] }] }));
    await sleep(150);
    const v2 = await req(RP, 'POST', '/api/model/temp8/evaluate', evBody, AH);
    rec('routes ratio=100 → algo=TEMP8/2.0-test', v2.status===200 && v2.json.algo==='TEMP8/2.0-test' && v2.json.data.algo==='TEMP8/2.0-test', JSON.stringify({target:v2.json&&v2.json.algo,effective:v2.json&&v2.json.data&&v2.json.data.algo}));
    rec('v2 分数与 v1 不同(真实路由生效)', !!(v2.json&&v2.json.data&&v2.json.data.score) && !!(evRelay.json&&evRelay.json.data&&evRelay.json.data.score) && evRelay.json.data.score.baseline8!==v2.json.data.score.baseline8, 'v2='+(v2.json.data&&v2.json.data.score&&v2.json.data.score.baseline8)+' v1='+evRelay.json.data.score.baseline8);
    fs.writeFileSync(path.join(rw, 'fhes_temp8_algo.json'), JSON.stringify({ default:'TEMP8/1.0', routes:[{ algo:'TEMP8/2.0-test', ratio:0, ckWhitelist:[] }] }));
    await sleep(150);
    const v0 = await req(RP, 'POST', '/api/model/temp8/evaluate', evBody, AH);
    rec('routes ratio=0 → 回 default TEMP8/1.0', v0.status===200 && v0.json.algo==='TEMP8/1.0' && v0.json.data.algo==='TEMP8/1.0', JSON.stringify({target:v0.json&&v0.json.algo,effective:v0.json&&v0.json.data&&v0.json.data.algo}));
    fs.writeFileSync(path.join(rw, 'fhes_temp8_algo.json'), JSON.stringify({ default:'TEMP8/1.0', routes:[{ algo:'TEMP8/2.0-test', ratio:0, ckWhitelist:[C] }] }));
    await sleep(150);
    const vw = await req(RP, 'POST', '/api/model/temp8/evaluate', evBody, AH);
    rec('ckWhitelist 定点命中测试版本', vw.status===200 && vw.json.algo==='TEMP8/2.0-test' && vw.json.data.algo==='TEMP8/2.0-test', JSON.stringify({target:vw.json&&vw.json.algo,effective:vw.json&&vw.json.data&&vw.json.data.algo}));
    mch2.kill('SIGTERM');
  }

  console.log('\n===== ⑥ 零改底线（真源指纹）=====');
  const crypto = require('crypto');
  const md5 = p => crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0,8);
  rec('v1内核 temp8-core 未动 (50918d37)', md5(MODEL_SRC+'/temp8-core.js')==='50918d37', md5(MODEL_SRC+'/temp8-core.js'));
  rec('kernel 未动 (5ae90138)', md5(MODEL_SRC+'/kernel.js')==='5ae90138', md5(MODEL_SRC+'/kernel.js'));
  rec('surveys 未动 (be30377f)', md5(MODEL_SRC+'/surveys.json')==='be30377f', md5(MODEL_SRC+'/surveys.json'));
  rec('prompts 未动 (23f91c92)', md5(MODEL_SRC+'/prompts.js')==='23f91c92', md5(MODEL_SRC+'/prompts.js'));
  rec('manifest 未动 (42f1e150)', md5(MODEL_SRC+'/model-manifest.json')==='42f1e150', md5(MODEL_SRC+'/model-manifest.json'));
  rec('gray 配置未动 (609d2b06)', md5(RELAY_SRC+'/fhes_model_gray.json')==='609d2b06', md5(RELAY_SRC+'/fhes_model_gray.json'));
  rec('真源会话库未污染 0B', fs.statSync(MODEL_SRC+'/temp8-sessions.jsonl').size===0, 'size='+fs.statSync(MODEL_SRC+'/temp8-sessions.jsonl').size);

  try { rch.kill('SIGTERM'); } catch(e){}
  try { mch.kill('SIGTERM'); } catch(e){}
  auth.server.close(); await sleep(250); safeRm(WORK);
  console.log('\n==== RESULT ====');
  console.log('PASS='+pass+' FAIL='+fail+' TOTAL='+(pass+fail));
  process.exit(fail===0?0:1);
})().catch(e => { console.error('EXC', e); process.exit(2); });
