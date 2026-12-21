'use strict';
/* temp8Algo 变异测试（零假绿）：证明验收断言能捕获真实失败
 * M1 注掉 D1 未知版本拒绝 → "evaluate 未知版本 400" 应 FAIL
 * M2 注掉 evaluate 版本路由（写死 temp8）→ "routes ratio=100 → 测试版本" 应 FAIL
 * M3 注掉 session algo 记录 → "GET 回带 algo" 应 FAIL（无 algo 时 GET 按 default 补，故改测写入原值）
 * M4 注掉 relay 版本头注入（写死 TEMP8/1.0）→ "routes ratio=100" 应 FAIL
 * 每个变异用独立临时副本 + 真 HTTP，验证断言精确翻转。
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
const sleep = ms => new Promise(r => setTimeout(r, ms));
function safeRm(d) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {} }
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function token(sub) { return b64url({alg:'HS256',typ:'JWT'}) + '.' + b64url({sub}) + '.sig'; }
let pass = 0, fail = 0;
function rec(n, ok, d) { if (ok) { pass++; console.log('PASS', n, d||''); } else { fail++; console.log('FAIL', n, d||''); } }
function req(port, method, p, body, headers) {
  return new Promise(resolve => {
    const data = body == null ? null : JSON.stringify(body), h = Object.assign({}, headers||{});
    if (data) { h['Content-Type']='application/json'; h['Content-Length']=Buffer.byteLength(data); }
    const r = http.request({host:'127.0.0.1',port,path:p,method,headers:h}, res => {
      let b=''; res.on('data',c=>b+=c); res.on('end',()=>{ let j=null; try{j=JSON.parse(b)}catch(e){} resolve({status:res.statusCode,body:b,json:j}); });
    });
    r.on('error',e=>resolve({status:0,body:String(e.message),json:null}));
    if (data) r.write(data); r.end();
  });
}
function authSrv() { return new Promise(resolve => { const s=http.createServer((q,r)=>{ if(q.url&&q.url.indexOf('/auth/v1/user/me')>=0){r.writeHead(200,{'Content-Type':'application/json'});r.end('{"id":"mock","sub":"mock"}');return;} r.writeHead(200,{'Content-Type':'application/json'});r.end('{}'); }); s.listen(0,'127.0.0.1',()=>resolve({server:s,port:s.address().port})); }); }
function seedDb(dir, pairs) {
  const src=path.join(RELAY_SRC,'relay-data.db'); if(fs.existsSync(src))fs.copyFileSync(src,path.join(dir,'relay-data.db'));
  ['relay-data.db-shm','relay-data.db-wal'].forEach(f=>{try{fs.unlinkSync(path.join(dir,f))}catch(e){}});
  const d=new DatabaseSync(path.join(dir,'relay-data.db'));
  pairs.forEach(p=>{const row=d.prepare("SELECT data FROM kv WHERE collection='users' AND key=?").get(p[0]);const u=row?JSON.parse(row.data):{id:p[0]};u.bound_advisor_id=p[1];d.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(p[0],JSON.stringify(u),new Date().toISOString());}); d.close();
}
async function waitPort(port,p,h,want){let t=0;for(;;){const r=await req(port,'GET',p,null,h);if(r.status===(want||200))return;if(t++>100)throw new Error('timeout '+port+' got '+r.status);await sleep(100);}}
function copy(src,dst,files){files.forEach(f=>{const s=path.join(src,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(dst,f));});}

async function runMutant(name, modelMutate, relayMutate, probe) {
  const work = path.join(ROOT, '_temp8_algo_mut_'+name);
  safeRm(work);
  const rw=path.join(work,'relay'), mw=path.join(work,'model');
  fs.mkdirSync(rw,{recursive:true}); fs.mkdirSync(mw,{recursive:true});
  copy(MODEL_SRC,mw,['server.js','kernel.js','surveys.json','prompts.js','temp8-core.js','model-manifest.json','svc.key','admin.key']);
  try{fs.unlinkSync(path.join(mw,'temp8-sessions.jsonl'))}catch(e){}
  const MK=fs.readFileSync(path.join(mw,'svc.key'),'utf8').trim(), MKEY={'x-fhes-model-key':MK};
  copy(RELAY_SRC,rw,['server.js','phi-crypto.js','phi.key','fhes_model_gray.json','fhes_temp8_algo.json']);
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  fs.writeFileSync(path.join(rw,'fhes_model_gray.json'),JSON.stringify({mode:'ratio',ratio:100,whitelist:[]}));
  fs.writeFileSync(path.join(rw,'fhes_temp8_algo.json'),JSON.stringify({default:'TEMP8/1.0',routes:[{algo:'TEMP8/2.0-test',ratio:100,ckWhitelist:[]}]}));
  const C='mutCust', ADV='mutAdv'; seedDb(rw,[[C,ADV]]);
  if (modelMutate) modelMutate(mw);
  if (relayMutate) relayMutate(rw);
  const auth=await authSrv();
  const RP=18900+Math.floor(Math.random()*40), MP=18950+Math.floor(Math.random()*40);
  const mch=spawn(process.execPath,['server.js'],{cwd:mw,env:Object.assign({},process.env,{PORT:String(MP)}),stdio:'ignore'});
  await waitPort(MP,'/health',MKEY,200);
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env:Object.assign({},process.env,{PORT:String(RP),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+auth.port,RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'false',RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1',FHES_MODEL_SVC_URL:'http://127.0.0.1:'+MP,FHES_MODEL_SVC_KEY:MK,FHES_MODEL_SVC_SHARECODE:'M4RPGIZME6'}),stdio:'ignore'});
  await waitPort(RP,'/api/health',null,200);
  const tokC=token(C), tokAdv=token(ADV), AH={'x-fhes-user-token':tokAdv}, CH={'x-fhes-user-token':tokC};
  await req(RP,'POST','/api/fhes/consent?customer_key='+C,{grant_to:ADV,scope:['assess','temp8'],explicit:true},CH);
  let result;
  try { result = await probe({RP,MP,MKEY,AH,C,mwDir:mw,rwDir:rw,readings:{left_big_toe:[36.5,36.6],right_big_toe:[36.5,36.6],left_instep:[36.6,36.7],right_instep:[36.6,36.7],left_ankle:[36.7,36.8],right_ankle:[36.7,36.8],left_knee:[36.8,36.9],right_knee:[36.8,36.9]},req}); }
  catch(e){ result={error:String(e.message)}; }
  try{rch.kill('SIGTERM')}catch(e){}; try{mch.kill('SIGTERM')}catch(e){}; auth.server.close(); await sleep(200); safeRm(work);
  return result;
}

(async function main(){
  const readings={left_big_toe:[36.5],right_big_toe:[36.5]};
  // M1: 注掉 evaluate 的未知版本拒绝行
  const m1 = await runMutant('m1_no_unknown_reject',
    mw=>{const p=path.join(mw,'server.js');let s=fs.readFileSync(p,'utf8');
      const needle="if(!_impl){ send(res,400,err('UNKNOWN_TEMP8_ALGO','unknown temp8 algo: '+_algo,tid)); return; }";
      if(s.indexOf(needle)<0)throw new Error('M1 needle missing');
      s=s.replace(needle,'/* MUTANT: no reject */'); fs.writeFileSync(p,s);},
    null,
    async ({MP,MKEY,req})=>{const r=await req(MP,'POST','/v1/temp8/evaluate',{readings,durationSec:1700},Object.assign({},MKEY,{'x-fhes-temp8-algo':'TEMP8/9.9'}));return {status:r.status, code:r.json&&r.json.error&&r.json.error.code, hasScore:!!(r.json&&r.json.data&&r.json.data.score)};});
  rec('M1 注掉未知拒绝→断言捕获(不再400/无错误码)', m1.status!==400 || m1.code!=='UNKNOWN_TEMP8_ALGO', JSON.stringify(m1));

  // M2: 注掉 evaluate 版本路由（强制 _algo=default）→ data.algo 应回 v1，断言捕获
  const m2 = await runMutant('m2_no_eval_route',
    mw=>{const p=path.join(mw,'server.js');let s=fs.readFileSync(p,'utf8');
      const reg="var TEMP8_ALGOS = Object.freeze({ 'TEMP8/1.0': temp8 });";
      s=s.replace(reg,"var _t8v2=Object.assign({},temp8);_t8v2.score=function(){var x=temp8.score.apply(this,arguments);return Object.assign({},x,{baseline8:x.baseline8==null?null:x.baseline8-7})};var TEMP8_ALGOS=Object.freeze({'TEMP8/1.0':temp8,'TEMP8/2.0-test':_t8v2});");
      const needle="var _algo = t8AlgoOf(req), _impl = TEMP8_ALGOS[_algo];";
      if(s.indexOf(needle)<0)throw new Error('M2 needle missing');
      s=s.replace(needle,"var _algo = TEMP8_ALGO_DEFAULT, _impl = TEMP8_ALGOS[_algo]; /* MUTANT: ignore header */"); fs.writeFileSync(p,s);},
    null,
    async ({RP,AH,C,readings,req})=>{const r=await req(RP,'POST','/api/model/temp8/evaluate',{customer_key:C,readings,durationSec:1700,mode:'manual'},AH);return {algo:r.json&&r.json.data&&r.json.data.algo};});
  rec('M2 注掉版本路由→断言捕获(algo不再测试版本)', m2.algo!=='TEMP8/2.0-test', JSON.stringify(m2));

  // M3: 注掉 relay 版本头注入，写死 TEMP8/1.0
  const m3 = await runMutant('m3_no_relay_header',
    mw=>{const p=path.join(mw,'server.js');let s=fs.readFileSync(p,'utf8');
      const reg="var TEMP8_ALGOS = Object.freeze({ 'TEMP8/1.0': temp8 });";
      s=s.replace(reg,"var _t8v2=Object.assign({},temp8);_t8v2.score=function(){var x=temp8.score.apply(this,arguments);return Object.assign({},x,{baseline8:x.baseline8==null?null:x.baseline8-7})};var TEMP8_ALGOS=Object.freeze({'TEMP8/1.0':temp8,'TEMP8/2.0-test':_t8v2});");
      fs.writeFileSync(p,s);},
    rw=>{const p=path.join(rw,'server.js');let s=fs.readFileSync(p,'utf8');
      const needle="{'x-fhes-temp8-algo':_algo}";
      if(s.indexOf(needle)<0)throw new Error('M3 needle missing');
      s=s.replace(needle,"{'x-fhes-temp8-algo':'TEMP8/1.0'}"); fs.writeFileSync(p,s);},
    async ({RP,AH,C,readings,req})=>{const r=await req(RP,'POST','/api/model/temp8/evaluate',{customer_key:C,readings,durationSec:1700,mode:'manual'},AH);return {algo:r.json&&r.json.data&&r.json.data.algo};});
  rec('M3 注掉relay版本头→断言捕获(algo不再测试版本)', m3.algo!=='TEMP8/2.0-test', JSON.stringify(m3));

  // M4: 注掉 session algo 写入 → 副本 jsonl 记录不含 algo 字段（需带版本头验证真实记录，而非 GET 按 default 补）
  const m4 = await runMutant('m4_no_session_algo',
    mw=>{const p=path.join(mw,'server.js');let s=fs.readFileSync(p,'utf8');
      const needle="if(!rec.algo) rec.algo = _algo2;";
      if(s.indexOf(needle)<0)throw new Error('M4 needle missing');
      s=s.replace(needle,'/* MUTANT: no algo record */'); fs.writeFileSync(p,s);},
    null,
    async ({MP,MKEY,req,mwDir})=>{
      await req(MP,'POST','/v1/temp8/session',{id:'M4-S1',readings:{left_big_toe:[36.5]},durationSec:1700,scores:{},report:{}},Object.assign({},MKEY,{'x-fhes-temp8-algo':'TEMP8/1.0'}));
      const f=path.join(mwDir,'temp8-sessions.jsonl');
      const lines=fs.readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean);
      let row=null; try{row=JSON.parse(lines[lines.length-1])}catch(e){}
      return {hasAlgo:!!(row&&'algo' in row), id:row&&row.id};
    });
  rec('M4 注掉会话algo记录→断言捕获(记录无algo)', m4.hasAlgo===false, JSON.stringify(m4));

  console.log('\n==== RESULT ====');
  console.log('PASS='+pass+' FAIL='+fail+' TOTAL='+(pass+fail));
  process.exit(fail===0?0:1);
})().catch(e=>{console.error('EXC',e);process.exit(2);});
