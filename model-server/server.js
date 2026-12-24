'use strict';
/* FHES 独立模型云服务（纯 HTTP，无第三方依赖，沿用 relay 惯例）
 * 单一权威内核 FHES_SIX_SYSTEM/v1；双端经各自 relay 服务端代理调用（浏览器直连受 exact Origin 限制，不走）。
 * 本阶段仅内网绑定 + 可选 KEY 头校验；鉴权/租户隔离由两端 relay 负责。 */
const http = require('http');
const fs = require('fs');
const path = require('path');
let kernel = require('./kernel'); // __FHES_D2_FIX__ 可热重载
let surveys = require('./surveys.json'); // __FHES_MODEL_ADMIN_V1__ 可热重载
let prompts = require('./prompts'); // __FHES_MODEL_ADMIN_V1__ 可热重载
let temp8 = require('./temp8-core'); // __FHES_TEMP8_CLOUD_V1__ 8点温度算法权威（逐字同源两端）
let actions = require('./actions'); // __FHES_ACTIONS_CLOUD_V1__ 34项动作推荐唯一权威
let concepts = require('./concepts'); // __FHES_CONCEPTS_CLOUD_V1__ 首页三概念只读口径常量（不参与评分）
let xyzmap = require('./xyzmap'); // __FHES_XYZMAP_CLOUD_V1__ 34项×X/Y/Z三轴全格位只读口径（不参与评分）
// __FHES_TEMP8_ALGO_V1__ 多算法版本并存：注册表（v1 内核逐字不动，新版本在此登记）
var TEMP8_ALGOS = Object.freeze({ 'TEMP8/1.0': temp8 });
var TEMP8_ALGO_DEFAULT = 'TEMP8/1.0';
function t8AlgoOf(req){
  var _h = (req && req.headers && req.headers['x-fhes-temp8-algo']) ? String(req.headers['x-fhes-temp8-algo']) : '';
  return _h || TEMP8_ALGO_DEFAULT;
}
function loadManifest(){ // FHES_MODEL_MANIFEST_V1 版本单一权威源，缺失时兜底等价旧行为
  try { return require('./model-manifest.json'); }
  catch(e){ return {schema:'FHES_MODEL_MANIFEST/1(fallback)',algoVer:'FHES_SIX_SYSTEM/v1',
    surveyVer:'2026.12',promptVer:'IPT/1.0',reportTemplateVer:'RPT/1.0',svcVer:'0.2.0',updatedAt:'fallback'}; }
}
let MANIFEST = loadManifest(); // __FHES_MODEL_ADMIN_V1__ 可热重载

const PORT = process.env.PORT || 8790;
const HOST = process.env.HOST || '0.0.0.0'; // 部署沙箱要求绑定 0.0.0.0；本地自检仍可连 127.0.0.1
let VERSION = MANIFEST.svcVer; // FHES_MODEL_MANIFEST_V1 __FHES_MODEL_ADMIN_V1__
// KEY 来源优先级：环境变量 > 同目录 svc.key 文件 > 空(不校验)。部署沙箱无 env 注入参数，故随包放 svc.key。
function loadKey(){
  if (process.env.FHES_MODEL_SVC_KEY) return process.env.FHES_MODEL_SVC_KEY;
  try { return require('fs').readFileSync(require('path').join(__dirname,'svc.key'),'utf8').trim(); }
  catch(e){ return ''; }
}
const SVC_KEY = loadKey(); // 非空即强制 x-fhes-model-key 头校验；双端 relay 持有此 key 代理调用
// __FHES_P5_KEYRING_V1__ 凭证热轮换：多 key 并存 + 实时读文件（env 优先 > keyring 文件 > 单 key 兜底），进程不重启即生效
function keyId(s){ try{ return 'kid:'+require('crypto').createHash('sha256').update(String(s)).digest('hex').slice(0,16); }catch(e){ return 'kid:?'; } }
function loadKeyRing(ringFile, fallbackFile, envName){
  var out=[];
  var envVal = envName ? (process.env[envName]||'') : '';
  if (envVal){ out = String(envVal).split(',').map(function(x){return String(x).trim()}).filter(Boolean); if(out.length) return out; }
  try {
    var raw = fs.readFileSync(path.join(__dirname, ringFile),'utf8').trim();
    var j = JSON.parse(raw);
    if (j && Array.isArray(j.active)) { out = j.active.map(function(x){return String(x).trim()}).filter(Boolean); if(out.length) return out; }
  } catch(e){}
  try { var one = fs.readFileSync(path.join(__dirname, fallbackFile),'utf8').trim(); if(one) out.push(one); } catch(e){}
  return out;
}

// __FHES_MODEL_ADMIN_V1__ 管理面：admin key 独立于服务 key；history 与快照 append-only。浏览器不可达，relay 服务端持 admin key 调用。
function loadAdminKey(){
  if (process.env.FHES_MODEL_ADMIN_KEY) return process.env.FHES_MODEL_ADMIN_KEY;
  try { return fs.readFileSync(path.join(__dirname,'admin.key'),'utf8').trim(); }
  catch(e){ return ''; }
}
const ADMIN_KEY = loadAdminKey(); // __FHES_MODEL_ADMIN_V1__ 空=管理端点未启用(503)，业务端点不受影响
const HISTORY_FILE = path.join(__dirname, 'model-history.jsonl');
const SNAPSHOT_ROOT = path.join(__dirname, 'snapshots');

// LLM 凭证（仿 relay 惯例：env > 同目录文件兜底）。部署工具无 env 注入参数，故文件化。
// 缺失凭证 ⇒ interpret 走明确降级，评分照常，绝不静默或崩溃。凭证永不出现在响应体。
function loadSecret(envName, files){
  if (process.env[envName]) return process.env[envName];
  for (let i=0;i<files.length;i++){
    try { const s = fs.readFileSync(path.join(__dirname, files[i]),'utf8').trim(); if (s) return s; } catch(_){}
  }
  return '';
}
const LLM_KEY   = loadSecret('FHES_LLM_KEY',  ['llm_key','.llm_key']);
const LLM_URL   = loadSecret('FHES_LLM_URL',  ['llm_url','.llm_url']) || 'https://api.openai.com/v1/chat/completions';
const LLM_MODEL = loadSecret('FHES_LLM_MODEL',['llm_model','.llm_model']) || 'gpt-4o-mini';
const LLM_TIMEOUT = 20000;

// 解读缓存：key=输入指纹（含四版本），同输入同输出；只缓存成功解读，失败/降级不缓存。
const INTERPRET_CACHE = new Map();
const INTERPRET_CACHE_MAX = 500;
function cacheKey(d, body){
  const ans = body.answers || {};
  const norm = JSON.stringify(Object.keys(ans).sort().map(function(k){
    const a = ans[k] && ans[k].answers ? ans[k].answers : {};
    return [k, Object.keys(a).sort().map(function(q){ return q+':' + a[q]; }).join(',')].join('|');
  }));
  return [MANIFEST.algoVer, VERSION, MANIFEST.surveyVer, MANIFEST.reportTemplateVer, MANIFEST.promptVer,
    d.mid, d.model, d.system, body.role||'self', body.audience||'client', norm, body.__deidNorm||''].join('~'); // __FHES_DEID_CACHE_V1__
}
function stableAnswers(body){ return body.answers || {}; }
// ===== FHES 脱敏画像校验（阶段A, __FHES_DEID_SANITIZE_V1__) ====
// 纵深防御第2层：白名单字段 + 字符串截断 + 枚举钳制；白名单外字段整体拒绝，绝不入提示词/缓存。
var DEID_TOPLVL = {schema:1,purpose:1,assess:1,features:1,disease:1,journey:1};
var DEID_STR_MAX = 120;
function _deidStr(v){ return String(v == null ? '' : v).slice(0, DEID_STR_MAX); }
function _deidNum(v){ var n = Number(v); return isFinite(n) ? Math.round(n) : 0; }
function _deidArr(a, fields, cap){
  if (!Array.isArray(a)) return [];
  var capn = Math.min(a.length, cap || 50), out = [];
  for (var i = 0; i < capn; i++){
    var it = a[i] || {}, o = {};
    for (var k = 0; k < fields.length; k++){
      var f = fields[k]; if (!(f in it)) continue;
      var v = it[f];
      if (f === 'verified') o[f] = !!v;
      else if (f === 'score' || f === 'created_at') o[f] = _deidNum(v);
      else if (Array.isArray(v)) o[f] = v.slice(0, 20).map(_deidStr);
      else o[f] = _deidStr(v);
    }
    out.push(o);
  }
  return out;
}
function sanitizeDeid(obj){
  if (obj == null) return { ok:true, profile:null, norm:'' };
  if (typeof obj !== 'object' || Array.isArray(obj)) throw new Error('BAD_DEID_PROFILE type');
  Object.keys(obj).forEach(function(k){ if (!DEID_TOPLVL[k]) throw new Error('BAD_DEID_PROFILE field:' + k); });
  var p = { schema:'FHES_DEID_PROFILE/1', purpose: obj.purpose === 'improvement' ? 'improvement' : 'conclusion' };
  if (obj.assess   != null) p.assess   = _deidArr(obj.assess,   ['test_id','score','tier','action','created_at'], 50);
  if (obj.features != null) p.features = _deidArr(obj.features, ['code','dim','rule'], 50);
  if (obj.disease  != null) p.disease  = _deidArr(obj.disease,  ['source','verified','bound_dims','bound_features'], 30);
  if (obj.journey  != null) p.journey  = _deidArr(obj.journey,  ['action','status','outcome'], 30);
  return { ok:true, profile:p, norm:JSON.stringify(p) };
}
function deidHash(s){ var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h).toString(36); }


const ALLOWED = {
  personal:['six_01','six_02','six_03','six_04','six_05','six_06'],
  family:['six_07','six_10','six_11','six_12','six_13','six_14'],
  career:['six_08','six_15','six_16','six_17','six_18','six_19']
};

function send(res, code, obj){
  const body = JSON.stringify(obj);
  res.writeHead(code, {'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});
  res.end(body);
}
function traceId(){ return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function ok(data, tid){ return {ok:true, version:VERSION, traceId:tid||traceId(), data:data}; }
function err(code, msg, tid){ return {ok:false, version:VERSION, traceId:tid||traceId(), error:{code:code, msg:msg}}; }
function readBody(req){
  return new Promise(function(resolve){
    const chunks=[];let size=0;req.on('data',function(c){const buf=Buffer.isBuffer(c)?c:Buffer.from(c);chunks.push(buf);size+=buf.length;if(size>2e6)req.destroy()});
    req.on('end',function(){try{const b=Buffer.concat(chunks).toString('utf8');resolve(b?JSON.parse(b):{})}catch(e){resolve({__badjson:true})}});
  });
}
function authorized(req){
  var ks = loadKeyRing('svc.keyring.json','svc.key','FHES_MODEL_SVC_KEY');
  if(!ks.length) return true; // 无有效 key ⇒ 不校验（兼容未配置态）
  return ks.indexOf(req.headers['x-fhes-model-key'])>=0; // __FHES_P5_KEYRING_V1__ 多 key 并存
}

// __FHES_MODEL_ADMIN_V1__ 管理面辅助（纯本地逻辑，不触碰业务计算端点）
function adminAuthorized(req){
  if (!ADMIN_KEY) return false; // __FHES_P5_KEYRING_V1__ 管理面未启用（保持既有判空语义）
  var ks = loadKeyRing('admin.keyring.json','admin.key','FHES_MODEL_ADMIN_KEY');
  if(!ks.length) return false;
  return authorized(req) && ks.indexOf(req.headers['x-fhes-admin-key'])>=0;
}
function sha16(s){ return require('crypto').createHash('sha256').update(String(s)).digest('hex').slice(0,16); }
function writeKeepStyle(target, text){
  let old = '';
  try { old = fs.readFileSync(target,'utf8'); } catch(e){}
  let out = (old.indexOf('\r\n') >= 0) ? text.replace(/\r?\n/g,'\r\n') : text.replace(/\r\n/g,'\n');
  const tmp = target + '.tmp_' + Date.now().toString(36);
  fs.writeFileSync(tmp, out, 'utf8');
  fs.renameSync(tmp, target); // 原子替换
}
function appendHistory(rec){ fs.appendFileSync(HISTORY_FILE, JSON.stringify(rec) + '\n', 'utf8'); }
function readHistory(){
  try {
    return fs.readFileSync(HISTORY_FILE,'utf8').split('\n').filter(Boolean).map(function(l){
      try { return JSON.parse(l); } catch(e){ return null; }
    }).filter(Boolean);
  } catch(e){ return []; }
}
function modelPaths(){
  return {
    surveys: {file:'surveys.json', verKey:'surveyVer'},
    prompts: {file:'prompts.js',  verKey:'promptVer'},
    manifest:{file:'model-manifest.json', verKey:'svcVer'},
    actions: {file:'actions.js',       verKey:'actionsVer'}
  };
}
function currentVersionOf(part){ const p = modelPaths()[part]; return p ? (MANIFEST[p.verKey] || '') : ''; }
function validateApply(part, payload, newVersion){
  const p = modelPaths()[part];
  if (!p) return {ok:false, code:'BAD_PART', msg:'part must be surveys|prompts|manifest|actions'};
  if (typeof newVersion !== 'string' || !newVersion) return {ok:false, code:'BAD_VERSION', msg:'newVersion required'};
  if (part === 'surveys'){
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {ok:false, code:'BAD_PAYLOAD', msg:'surveys payload must be object'};
    if (payload.__surveyVersion !== newVersion) return {ok:false, code:'VERSION_MISMATCH', msg:'__surveyVersion != newVersion'};
    if (!Array.isArray(payload.personal) || payload.personal.length !== 6) return {ok:false, code:'BAD_SURVEYS', msg:'personal must be 6'};
    if (!Array.isArray(payload.index) || payload.index.length !== 12) return {ok:false, code:'BAD_SURVEYS', msg:'index must be 12'};
    const all = payload.personal.concat(payload.index);
    const ids = all.map(function(s){return s && s.id;});
    if (new Set(ids).size !== ids.length) return {ok:false, code:'DUP_ID', msg:'duplicate questionnaire id'};
    const forbid = /^S(2[5-9]|3[0-4])$/;
    for (let i=0;i<all.length;i++){
      const s = all[i];
      if (!s || !s.id || !Array.isArray(s.dims)) return {ok:false, code:'BAD_SURVEY', msg:'survey needs id/dims'};
      for (let j=0;j<s.dims.length;j++){
        const c = s.dims[j] && s.dims[j].code;
        if (typeof c === 'string' && forbid.test(c)) return {ok:false, code:'FORBIDDEN_CODE', msg:'S25-S34 forbidden: '+c};
      }
    }
    return {ok:true, text:JSON.stringify(payload)}; // 单行无换行，保持原格式
  }
  if (part === 'prompts'){
    if (typeof payload !== 'string' || !payload) return {ok:false, code:'BAD_PAYLOAD', msg:'prompts payload must be JS source string'};
    let mod = {exports:{}};
    try { new Function('module','exports', payload)(mod, mod.exports); }
    catch(e){ return {ok:false, code:'BAD_JS', msg:'prompts source invalid'}; }
    const ex = mod.exports || {};
    const need = ['PROMPT_VERSION','SYSTEM_PROMPT','buildInterpretPrompt','DEGRADED_NO_KEY','DEGRADED_ERROR'];
    for (let i=0;i<need.length;i++){ if (!(need[i] in ex)) return {ok:false, code:'MISSING_EXPORT', msg:'missing '+need[i]}; }
    if (ex.PROMPT_VERSION !== newVersion) return {ok:false, code:'VERSION_MISMATCH', msg:'PROMPT_VERSION != newVersion'};
    const anchors = ['不作医学或心理诊断','不承诺疗效','不构成医学或心理诊断'];
    const sys = String(ex.SYSTEM_PROMPT || '');
    for (let i=0;i<anchors.length;i++){ if (sys.indexOf(anchors[i]) < 0) return {ok:false, code:'BOUNDARY_SHRINK', msg:'boundary anchor lost: '+anchors[i]}; }
    return {ok:true, text:payload};
  }
  if (part === 'actions'){
    if (typeof payload !== 'string' || !payload) return {ok:false, code:'BAD_PAYLOAD', msg:'actions payload must be JS source string'};
    let am = {exports:{}};
    try { new Function('module','exports', payload)(am, am.exports); }
    catch(e){ return {ok:false, code:'BAD_JS', msg:'actions source invalid'}; }
    const ax = am.exports || {};
    if (ax.VERSION !== newVersion) return {ok:false, code:'VERSION_MISMATCH', msg:'VERSION != newVersion'};
    if (!Array.isArray(ax.CASES) || ax.CASES.length < 34) return {ok:false, code:'BAD_ACTIONS', msg:'CASES must be >=34 (baseline 34 immutable, append-only by class)'};
    if (!Array.isArray(ax.RULES) || ax.RULES.length !== 34) return {ok:false, code:'BAD_ACTIONS', msg:'RULES must be 34'};
    const dist={A:0,B:0,C:0}; ax.CASES.forEach(function(c){ if(c&&dist[c.evidence]!==undefined) dist[c.evidence]++; });
    if (dist.A<7||dist.B<19||dist.C<8) return {ok:false, code:'BAD_DIST', msg:'evidence dist below baseline A7B19C8'};
    const need=['fillActions','candidatesForSid','recommend']; for(let i=0;i<need.length;i++){ if(typeof ax[need[i]]!=='function') return {ok:false,code:'MISSING_EXPORT',msg:'missing '+need[i]}; }
    const anchors=['CH_ME_BAN_BOTH','不构成医学或心理诊断']; const src=String(payload);
    for(let i=0;i<anchors.length;i++){ if(src.indexOf(anchors[i])<0) return {ok:false,code:'BOUNDARY_SHRINK',msg:'anchor lost: '+anchors[i]}; }
    return {ok:true, text:payload};
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {ok:false, code:'BAD_PAYLOAD', msg:'manifest payload must be object'};
  const fields = ['algoVer','surveyVer','promptVer','reportTemplateVer','svcVer'];
  for (let i=0;i<fields.length;i++){ if (typeof payload[fields[i]] !== 'string' || !payload[fields[i]]) return {ok:false, code:'BAD_MANIFEST', msg:'missing '+fields[i]}; }
  if (payload.svcVer !== newVersion) return {ok:false, code:'VERSION_MISMATCH', msg:'svcVer != newVersion'};
  payload.schema = 'FHES_MODEL_MANIFEST/1';
  payload.updatedAt = new Date().toISOString();
  return {ok:true, text:JSON.stringify(payload, null, 2) + '\n'};
}
function reloadModules(parts){
  for (let i=0;i<parts.length;i++){
    const p = modelPaths()[parts[i]];
    if (!p) continue;
    try { delete require.cache[require.resolve(path.join(__dirname, p.file))]; } catch(e){}
  }
  try { delete require.cache[require.resolve('./model-manifest.json')]; } catch(e){}
  MANIFEST = loadManifest();
  VERSION = MANIFEST.svcVer;
  surveys = require('./surveys.json');
  prompts = require('./prompts');
  try { delete require.cache[require.resolve('./actions')]; actions = require('./actions'); } catch(e){}
  try { delete require.cache[require.resolve('./kernel')]; kernel = require('./kernel'); } catch(e){} // __FHES_D2_FIX__ kernel 重建 SURVEYS
  INTERPRET_CACHE.clear();
}

// 调用 LLM（OpenAI 兼容 /chat/completions），超时中断；失败抛错由调用方转降级，不影响评分。
async function callLlm(messages){
  const ac = new AbortController();
  const timer = setTimeout(function(){ ac.abort(); }, LLM_TIMEOUT);
  try {
    const r = await fetch(LLM_URL, {
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+LLM_KEY},
      body: JSON.stringify({model:LLM_MODEL, messages:messages, temperature:0.6, max_tokens:800}),
      signal: ac.signal
    });
    const j = await r.json();
    const t = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    if (!t) throw new Error('empty LLM content');
    return String(t);
  } finally { clearTimeout(timer); }
}

const server = http.createServer(async function(req,res){
  const u = (req.url||'/').split('?')[0];
  const method = req.method || 'GET';
  if (method === 'OPTIONS'){ send(res,204,{}); return; }
  if (!authorized(req)){ send(res,403,err('FORBIDDEN','invalid model key')); return; }

  if (method === 'GET' && u === '/health'){
    send(res,200,ok({svc:'fhes-model-svc',algo:kernel.ALGO,version:VERSION,ts:Date.now(),uptime:process.uptime()})); return;
  }
  if (method === 'GET' && u === '/v1/model/version'){
    send(res,200,ok({algo:MANIFEST.algoVer,svcVersion:VERSION,surveyVersion:MANIFEST.surveyVer,
      reportTemplate:MANIFEST.reportTemplateVer, promptVersion:MANIFEST.promptVer,
      manifestVersion:MANIFEST.schema, manifestUpdatedAt:MANIFEST.updatedAt,
      llmConfigured:!!LLM_KEY, llmModel:LLM_KEY?LLM_MODEL:'',
      ragVersion:MANIFEST.ragVer||'RAG/1.0',actionsVersion:actions.VERSION,actionsDigest:actions.DIGEST,conceptVersion:concepts.VERSION,conceptsLoaded:!!concepts.THEORY,xyzmapVersion:xyzmap.VERSION,xyzmapLoaded:!!xyzmap.X_WORD_TO_GATE,channel:'stable',systems:Object.keys(ALLOWED),temp8Algo:TEMP8_ALGO_DEFAULT,temp8Algos:Object.keys(TEMP8_ALGOS)})); return;
  }
  // __FHES_ACTIONS_CLOUD_V1__ 34项动作推荐权威端点（只读，合规逻辑在 actions.js，非 LLM）
  if (method === 'GET' && u === '/v1/actions/version'){
    const dist={A:0,B:0,C:0}; actions.CASES.forEach(function(c){ if(c&&dist[c.evidence]!==undefined) dist[c.evidence]++; });
    send(res,200,ok({actionsVersion:actions.VERSION,digest:actions.DIGEST,caseCount:actions.CASES.length,ruleCount:actions.RULES.length,evidence:dist})); return;
  }
  if (method === 'GET' && u === '/v1/actions/cases'){
    send(res,200,ok({actionsVersion:actions.VERSION,digest:actions.DIGEST,cases:actions.CASES,rules:actions.RULES})); return;
  }
  if (method === 'POST' && u === '/v1/actions/recommend'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const abn = Array.isArray(body.abnormal) ? body.abnormal : (Array.isArray(body.sids) ? body.sids.map(function(s){return {id:s};}) : []);
    const items = actions.recommend(abn);
    send(res,200,ok({items:items,count:items.length,actionsVersion:actions.VERSION})); return;
  }
  // __FHES_TEMP8_CLOUD_V1__ 8点温度评分权威 + 脱敏会话摘要（模型云侧，纯计算/append-only）
  if (method === 'POST' && u === '/v1/temp8/evaluate'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const tid = traceId();
    var readings = body && body.readings;
    if (!readings || typeof readings !== 'object' || Array.isArray(readings)){
      send(res,400,err('BAD_READINGS','readings must be object',tid)); return;
    }
    var dur = Number(body.durationSec);
    if (!isFinite(dur) || dur < 0 || dur > 86400){ send(res,400,err('BAD_DURATION','durationSec out of range',tid)); return; }
    try {
      var _algo = t8AlgoOf(req), _impl = TEMP8_ALGOS[_algo];
      if(!_impl){ send(res,400,err('UNKNOWN_TEMP8_ALGO','unknown temp8 algo: '+_algo,tid)); return; }
      const score = _impl.score({readings:readings, durationSec:dur, mode:body.mode||'manual'});
      send(res,200,ok({score:score, algo:_algo, source:'model-cloud'},tid)); return;
    } catch(e){ send(res,500,err('INTERNAL',String(e&&e.message||e),tid)); return; }
  }
  if (method === 'POST' && u === '/v1/temp8/session'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const tid = traceId();
    // 字段白名单：禁止任何身份字段进入模型云
    var WHITE = ['id','ts','durationSec','isReferenceOnly','readings','scores','report','algo'];
    var FORBID = ['name','phone','cid','mid','uid','memberId','email','client','consultant'];
    var keys = Object.keys(body||{});
    for (var i=0;i<keys.length;i++){
      var k = keys[i];
      if (FORBID.indexOf(k)>=0){ send(res,400,err('PII_FORBIDDEN','identity field not allowed: '+k,tid)); return; }
      if (WHITE.indexOf(k)<0){ send(res,400,err('BAD_FIELD','unknown field: '+k,tid)); return; }
    }
    var rec = {};
    for (var j=0;j<keys.length;j++) rec[keys[j]] = body[keys[j]];
    var _algo2 = t8AlgoOf(req);
    if(!TEMP8_ALGOS[_algo2]){ send(res,400,err('UNKNOWN_TEMP8_ALGO','unknown temp8 algo: '+_algo2,tid)); return; }
    if(!rec.algo) rec.algo = _algo2;
    rec.recvAt = Date.now(); rec.traceId = tid;
    try {
      var f = require('path').join(__dirname,'temp8-sessions.jsonl');
      var lines = [];
      try { lines = require('fs').readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean); } catch(e){}
      lines.push(JSON.stringify(rec));
      if (lines.length > 2000) lines = lines.slice(-2000);
      require('fs').writeFileSync(f, lines.join('\n')+'\n');
      send(res,200,ok({stored:true,count:lines.length},tid)); return;
    } catch(e){ send(res,500,err('STORE_FAILED',String(e&&e.message||e),tid)); return; }
  }
  // __FHES_TEMP8_CLOUD_HIST_V1__ ② 只读回源：按 id 取匿名会话（仅白名单字段，零身份）
  if (method === 'GET' && u === '/v1/temp8/session'){
    var _qp=(req.url||'').split('?')[1]||'',_id='';
    _qp.split('&').forEach(function(kv){var p=kv.split('=');if(p[0]==='id')_id=decodeURIComponent(p[1]||'')});
    if(!_id){ send(res,400,err('BAD_ID','id required')); return; }
    var tid=traceId(), WHITE=['id','ts','durationSec','isReferenceOnly','readings','scores','report','recvAt','traceId','algo'];
    var lines=[];try{lines=require('fs').readFileSync(require('path').join(__dirname,'temp8-sessions.jsonl'),'utf8').split(/\r?\n/).filter(Boolean)}catch(e){}
    var found=null;
    for(var i=lines.length-1;i>=0;i--){ try{var o=JSON.parse(lines[i]); if(o.id===_id){found=o;break}}catch(e){} }
    if(!found){ send(res,200,ok({found:false,session:null},tid)); return; }
    var sess={}; WHITE.forEach(function(k){if(k in found)sess[k]=found[k]});
    if(!sess.algo) sess.algo = TEMP8_ALGO_DEFAULT;
    send(res,200,ok({found:true,session:sess},tid)); return;
  }

  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){
    const key = decodeURIComponent(u.slice('/v1/questionnaire/'.length));
    const all = (surveys.personal||[]).concat(surveys.index||[]);
    let list = [];
    if (key === 'all') list = all;
    else if (ALLOWED[key]) list = all.filter(function(s){return ALLOWED[key].indexOf(s.id)>=0});
    else list = all.filter(function(s){return s.id===key});
    if (!list.length){ send(res,404,err('NOT_FOUND','unknown questionnaire: '+key)); return; }
    send(res,200,ok({key:key,count:list.length,surveys:list})); return;
  }

  if (method === 'POST' && (u === '/v1/six/evaluate' || u === '/v1/diagnose' || u === '/v1/report/compose')){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const tid = traceId();
    const system = body.system || 'all';
    const model  = body.model  || 'A';
    const mid    = body.mid    || 'me';
    const answers = body.answers || {};
    if (system !== 'all' && !ALLOWED[system]){ send(res,400,err('BAD_SYSTEM','unknown system: '+system,tid)); return; }
    if (['A','B','C'].indexOf(model) < 0){ send(res,400,err('BAD_MODEL','unknown model: '+model,tid)); return; }
    try {
      const d = kernel.diag(system, answers, mid, model);
      if (u === '/v1/six/evaluate'){
        send(res,200,ok({system:system,model:model,systems:d.systems,fused:d.fused,any:d.any,tid:tid},tid)); return;
      }
      if (u === '/v1/diagnose'){ send(res,200,ok(d,tid)); return; }
      // report/compose：报告编排收敛到云，前端只渲染
      const r = kernel.composeReport(d); r.traceId = tid;
      send(res,200,ok(r,tid)); return;
    } catch(e){ send(res,500,err('INTERNAL',String(e&&e.message||e),tid)); return; }
  }

  // P1：LLM 解读（与评分解耦）。评分永远给出，解读失败仅置 available=false + 明确降级。
  if (method === 'POST' && u === '/v1/interpret'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const tid = traceId();
    const system = body.system || 'all';
    const model  = body.model  || 'A';
    const mid    = body.mid    || 'me';
    const role   = body.role === 'consultant' ? 'consultant' : 'self';
    const audience = body.audience === 'internal' ? 'internal' : 'client';
    // __FHES_DEID_TRYCATCH_V1__：脱敏画像第2层校验（异常须返回400，不得崩溃进程）
    var deid;
    try {
      deid = sanitizeDeid(body.deidProfile || null);
      body.__deidNorm = deid.norm ? deidHash(deid.norm) : '';
    } catch(_de) {
      send(res, 400, err('BAD_DEID_PROFILE', String(_de && _de.message || _de), tid)); return;
    }
    if (system !== 'all' && !ALLOWED[system]){ send(res,400,err('BAD_SYSTEM','unknown system: '+system,tid)); return; }
    if (['A','B','C'].indexOf(model) < 0){ send(res,400,err('BAD_MODEL','unknown model: '+model,tid)); return; }
    try {
      // 评分与报告结构：复用单一内核，与解读完全解耦，任何解读失败都不影响这两项。
      const d = kernel.diag(system, stableAnswers(body), mid, model);
      const report = kernel.composeReport(d);
      const scoring = {systems:d.systems, fused:d.fused, any:d.any};
      const ck = cacheKey(d, Object.assign({}, body, {role:role, audience:audience}));
      const base = {scoring:scoring, report:report, mid:mid, model:model, role:role, audience:audience,
        promptVersion:prompts.PROMPT_VERSION};
      // 缓存命中：同输入同输出；命中结果必是历史成功解读，不冒充最新评分（评分本次重算）。
      if (INTERPRET_CACHE.has(ck)){
        send(res,200,ok(Object.assign({}, base, {
          interpretation:{available:true, text:INTERPRET_CACHE.get(ck), source:'cache', promptVersion:prompts.PROMPT_VERSION},
          cache:{hit:true,key:ck.slice(0,16)}
        }),tid)); return;
      }
      if (!LLM_KEY){
        send(res,200,ok(Object.assign({}, base, {
          interpretation:{available:false, text:prompts.DEGRADED_NO_KEY, source:'degraded-no-key', promptVersion:prompts.PROMPT_VERSION},
          cache:{hit:false,key:ck.slice(0,16)}
        }),tid)); return;
      }
      const p = prompts.buildInterpretPrompt(d, report, {role:role, audience:audience, deidProfile:deid.profile});
      let text, source='llm', reason;
      try { text = await callLlm(p.messages); }
      catch(e){ text = prompts.DEGRADED_ERROR; source='degraded-error'; reason=String(e&&e.message||e).slice(0,120); }
      if (source==='llm'){
        if (INTERPRET_CACHE.size >= INTERPRET_CACHE_MAX) INTERPRET_CACHE.delete(INTERPRET_CACHE.keys().next().value);
        INTERPRET_CACHE.set(ck, text);
      }
      send(res,200,ok(Object.assign({}, base, {
        interpretation:{available:source==='llm', text:text, source:source, model:LLM_MODEL,
          promptVersion:prompts.PROMPT_VERSION, reason:reason},
        cache:{hit:false,key:ck.slice(0,16)}
      }),tid)); return;
    } catch(e){ send(res,500,err('INTERNAL',String(e&&e.message||e),tid)); return; }
  }

  // P1：批量评估（顾问端批量出报告）。逐条复用内核，单条失败隔离，不做 LLM 解读。
  if (method === 'POST' && u === '/v1/batch/evaluate'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const tid = traceId();
    const items = body.items;
    if (!Array.isArray(items) || items.length===0 || items.length>200){
      send(res,400,err('BAD_ITEMS','items must be a non-empty array (<=200)',tid)); return;
    }
    const withReport = body.withReport === true;
    const results = []; let succeeded=0, failed=0;
    for (let i=0;i<items.length;i++){
      const it = items[i] || {};
      try {
        const system = it.system || 'all';
        const model  = it.model  || body.model || 'A';
        const mid    = it.mid    || ('batch_'+i);
        if (system !== 'all' && !ALLOWED[system]) throw new Error('unknown system: '+system);
        if (['A','B','C'].indexOf(model) < 0) throw new Error('unknown model: '+model);
        const d = kernel.diag(system, it.answers || {}, mid, model);
        const row = {index:i, ok:true, mid:mid, system:system, model:model,
          systems:d.systems, fused:d.fused, any:d.any};
        if (withReport) row.report = kernel.composeReport(d);
        results.push(row); succeeded++;
      } catch(e){
        results.push({index:i, ok:false, error:{code:'ITEM_ERROR',msg:String(e&&e.message||e).slice(0,160)}});
        failed++;
      }
    }
    send(res,200,ok({batch:true, summary:{total:items.length, succeeded:succeeded, failed:failed}, items:results},tid)); return;
  }
  // __FHES_MODEL_ADMIN_V1__ 管理面：独立 admin 鉴权、浏览器不可达、写操作全留痕。
  if (u.indexOf('/v1/admin/') === 0){
    if (!ADMIN_KEY){ send(res,503,err('ADMIN_NOT_CONFIGURED','admin key not configured')); return; }
    if (!adminAuthorized(req)){ send(res,403,err('FORBIDDEN','invalid admin key')); return; }
    if (method === 'POST' && u === '/v1/admin/model/apply'){
      const body = await readBody(req);
      if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
      const tid = traceId();
      const part = body.part, newVersion = body.newVersion, payload = body.payload;
      const v = validateApply(part, payload, newVersion);
      if (!v.ok){ send(res,400,err(v.code, v.msg, tid)); return; }
      if (body.expectVersion !== undefined && body.expectVersion !== currentVersionOf(part)){
        send(res,409,err('PRECONDITION_FAILED','expectVersion mismatch, current='+currentVersionOf(part),tid)); return;
      }
      try {
        const p = modelPaths()[part];
        const target = path.join(__dirname, p.file);
        const oldText = fs.readFileSync(target,'utf8');
        const oldVer = currentVersionOf(part);
        const snapDir = path.join(SNAPSHOT_ROOT, part);
        fs.mkdirSync(snapDir,{recursive:true});
        const snapRef = part + '/' + oldVer + '_' + tid + '.bak';
        fs.writeFileSync(path.join(SNAPSHOT_ROOT, snapRef), oldText, 'utf8');
        writeKeepStyle(target, v.text); // 原子替换 + 行尾保真
        if (part === 'manifest'){
          MANIFEST = Object.assign({}, payload);
        } else {
          const fresh = JSON.parse(JSON.stringify(MANIFEST));
          fresh[p.verKey] = newVersion;
          fresh.updatedAt = new Date().toISOString();
          fresh.schema = 'FHES_MODEL_MANIFEST/1';
          writeKeepStyle(path.join(__dirname,'model-manifest.json'), JSON.stringify(fresh,null,2)+'\n');
          MANIFEST = fresh;
        }
        reloadModules([part]); // 内存即时生效 + 清解读缓存
        appendHistory({traceId:tid, ts:new Date().toISOString(), type:'model_change', part:part,
          oldVersion:oldVer, newVersion:newVersion, reason:String(body.reason||''),
          crosscheck:body.crosscheck||null, diffDigest:sha16(oldText+'\n---\n'+v.text),
          snapshotRef:snapRef, manifestAfter:{algoVer:MANIFEST.algoVer, surveyVer:MANIFEST.surveyVer,
            promptVer:MANIFEST.promptVer, reportTemplateVer:MANIFEST.reportTemplateVer, svcVer:MANIFEST.svcVer},
          actor:'admin'});
        send(res,200,ok({part:part, oldVersion:oldVer, newVersion:newVersion,
          snapshotRef:snapRef, versionEcho:VERSION, historyTraceId:tid},tid)); return;
      } catch(e){ send(res,500,err('APPLY_FAILED',String(e&&e.message||e).slice(0,160),tid)); return; }
    }
    if (method === 'GET' && u === '/v1/admin/model/history'){
      let rows = readHistory();
      const q = (req.url||'').split('?')[1] || '';
      const params = {};
      q.split('&').forEach(function(kv){ const i=kv.indexOf('='); if(i>0) params[decodeURIComponent(kv.slice(0,i))]=decodeURIComponent(kv.slice(i+1)); });
      if (params.part) rows = rows.filter(function(r){return r.part===params.part;});
      if (params.since) rows = rows.filter(function(r){return String(r.ts)>=params.since;});
      const limit = Math.min(parseInt(params.limit,10)||100, 500);
      send(res,200,ok({count:rows.length, limit:limit, items:rows.slice(-limit).reverse()})); return;
    }
    if (method === 'GET' && u === '/v1/admin/model/snapshot'){
      const items = [];
      try {
        fs.readdirSync(SNAPSHOT_ROOT).forEach(function(pt){
          const dir = path.join(SNAPSHOT_ROOT, pt);
          if (!fs.statSync(dir).isDirectory()) return;
          fs.readdirSync(dir).forEach(function(f){
            const fp = path.join(dir,f); const st = fs.statSync(fp);
            items.push({part:pt, file:pt+'/'+f, bytes:st.size, sha16:sha16(fs.readFileSync(fp,'utf8'))});
          });
        });
      } catch(e){}
      send(res,200,ok({count:items.length, items:items})); return;
    }
    send(res,404,err('NOT_FOUND','no such admin endpoint')); return;
  }

  // __FHES_RAG_CLOUD_V1__ 混合检索知识库端点：离线确定性实现，三区物理隔离，口径同源 prompts.js
  if (method === 'POST' && u === '/v1/rag/query'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const q = String(body.query||'').trim();
    const role = (body.role==='consultant'||body.role==='internal') ? body.role : 'client';
    if (!q || q.length > 500){ send(res,400,err('BAD_QUERY','query required, <=500 chars')); return; }
    try {
      var ragmod = require('./rag/rag');
      var a = ragmod.answer(q, role, {});
      send(res,200,ok({answer:a.answer, hits:a.hits, refuse:!!a.refuse, zones:a.zones,
        gate:a.gate||null, thresholds:a.thresholds||null, ragVer:MANIFEST.ragVer||'RAG/1.0'})); return;
    } catch(e){ send(res,500,err('RAG_ERROR', String(e&&e.message||e).slice(0,160))); return; }
  }
  // __FHES_MODEL_ADMIN_V1__ 占位审计替换为真实追溯（append-only history）
  if (method === 'GET' && u.indexOf('/v1/audit/') === 0){
    const id = u.slice('/v1/audit/'.length);
    const rec = readHistory().filter(function(r){return r.traceId===id;})[0] || null;
    send(res,200,ok({traceId:id, found:!!rec, record:rec})); return;
  }

  send(res,404,err('NOT_FOUND','no such endpoint'));
});

if (require.main === module){
  server.listen(PORT, HOST, function(){
    console.log('FHES model service listening on http://' + HOST + ':' + PORT + ' (' + kernel.ALGO + ')');
  });
}
module.exports = { server:server, PORT:PORT };
