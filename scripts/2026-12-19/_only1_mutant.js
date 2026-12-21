'use strict';
/* 仅①同意链 变异测试：复制仅①relay server.js 到隔离目录注缺陷 → 起服务 → 跑针对性断言 → 期望 FAIL。
 * 证明本地验收断言真实捕获缺陷、非零假绿。
 */
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const {DatabaseSync}=require('node:sqlite');
const DEPLOY='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.temp8_m2r3_deploy_only1_20261219/relay';
const RELAY_SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud';
const MODEL_SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/fhes-model-svc';
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function safeRm(d){try{fs.rmSync(d,{recursive:true,force:true})}catch(e){}}
function b64url(o){return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')}
function token(sub){return b64url({alg:'HS256',typ:'JWT'})+'.'+b64url({sub:sub})+'.sig'}
function req(port,method,p,body,tok,extra){return new Promise(res=>{const d=body==null?null:JSON.stringify(body);const h=Object.assign({},extra||{});if(d){h['Content-Type']='application/json';h['Content-Length']=Buffer.byteLength(d)}if(tok)h['x-fhes-user-token']=tok;const r=http.request({host:'127.0.0.1',port,path:p,method,headers:h},x=>{let b='';x.on('data',c=>b+=c);x.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch(e){}res({status:x.statusCode,json:j,body:b})})});r.on('error',e=>res({status:0,json:null,body:e.message}));if(d)r.write(d);r.end()})}
function wait(port,pathP,h,tries){return new Promise((res,rej)=>{let t=0;(async function poll(){const r=await req(port,'GET',pathP||'/api/health',null,null,h);if(r.status===200)return res();if(t++>(tries||100))return rej(new Error('timeout '+port));setTimeout(poll,100)})()})}
function authServer(){return new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'application/json'});r.end(q.url&&q.url.indexOf('/auth/v1/user/me')>=0?'{"id":"mock","sub":"mock"}':'{}')});s.listen(0,'127.0.0.1',()=>res({s,port:s.address().port}))})}

let caught=0,missed=0;
async function mutant(name,mutate,probe,port){
  const work=path.join(ROOT,'_only1_mut_'+name); safeRm(work);
  const rw=path.join(work,'relay'),mw=path.join(work,'model');
  fs.mkdirSync(rw,{recursive:true});fs.mkdirSync(mw,{recursive:true});
  let rs=fs.readFileSync(path.join(DEPLOY,'server.js'),'utf8');
  const mutated=mutate(rs);
  if(mutated===rs){console.log('MUTANT '+name+' NO_ANCHOR_MUTATED (skip)');missed++;return}
  fs.writeFileSync(path.join(rw,'server.js'),mutated);
  ['phi-crypto.js','phi.key'].forEach(f=>{const p=path.join(RELAY_SRC,f);if(fs.existsSync(p))fs.copyFileSync(p,path.join(rw,f))});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  fs.writeFileSync(path.join(rw,'fhes_model_gray.json'),JSON.stringify({mode:'ratio',ratio:100,whitelist:[]}));
  const dbSrc=path.join(RELAY_SRC,'relay-data.db');if(fs.existsSync(dbSrc))fs.copyFileSync(dbSrc,path.join(rw,'relay-data.db'));
  ['relay-data.db-shm','relay-data.db-wal'].forEach(f=>{try{fs.unlinkSync(path.join(rw,f))}catch(e){}});
  const d=new DatabaseSync(path.join(rw,'relay-data.db'));
  const row=d.prepare("SELECT data FROM kv WHERE collection='users' AND key=?").get('custA');
  const u=row?JSON.parse(row.data):{id:'custA'};u.bound_advisor_id='advisorB';
  d.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run('custA',JSON.stringify(u),new Date().toISOString());d.close();
  ['server.js','kernel.js','surveys.json','prompts.js','temp8-core.js','model-manifest.json','svc.key','admin.key'].forEach(f=>{const p=path.join(MODEL_SRC,f);if(fs.existsSync(p))fs.copyFileSync(p,path.join(mw,f))});
  try{fs.unlinkSync(path.join(mw,'temp8-sessions.jsonl'))}catch(e){}
  const MK=fs.readFileSync(path.join(mw,'svc.key'),'utf8').trim();
  const auth=await authServer();
  const mch=spawn(process.execPath,['server.js'],{cwd:mw,env:Object.assign({},process.env,{PORT:String(port+1)}),stdio:'ignore'});
  await wait(port+1,'/health',{'x-fhes-model-key':MK});
  const renv=Object.assign({},process.env,{PORT:String(port),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+auth.port,RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'false',RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1',FHES_MODEL_SVC_URL:'http://127.0.0.1:'+(port+1),FHES_MODEL_SVC_KEY:MK,FHES_MODEL_SVC_SHARECODE:'M4RPGIZME6'});
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env:renv,stdio:'ignore'});
  try{await wait(port,'/api/health',null)}catch(e){console.log('MUTANT '+name+' SERVER_START_FAIL');rch.kill('SIGTERM');mch.kill('SIGTERM');auth.s.close();missed++;return}
  const ok=await probe(port);
  console.log('MUTANT '+name+' => '+(ok?'CAUGHT(断言捕获缺陷)':'MISSED(缺陷未捕获!)'));
  if(ok)caught++;else missed++;
  rch.kill('SIGTERM');mch.kill('SIGTERM');auth.s.close();safeRm(work);await sleep(200);
}
const evalBody=(ck)=>({customer_key:ck,readings:{left_big_toe:[36.5,36.6],right_big_toe:[36.5,36.6],left_instep:[36.6,36.7],right_instep:[36.6,36.7],left_ankle:[36.7,36.8],right_ankle:[36.7,36.8],left_knee:[36.8,36.9],right_knee:[36.8,36.9]},durationSec:1700,mode:'manual'});
const sign=async(port)=>req(port,'POST','/api/fhes/consent?customer_key=custA',{grant_to:'advisorB',scope:['assess','temp8'],explicit:true},token('custA'));

(async()=>{
  // M1: 删除无客户键 403 闸 → 期望无ck请求不再403（缺陷被捕获）
  await mutant('M1_ck_gate',rs=>rs.replace("if(!_ck){ __p3Deny(res, _caller, '', 'temp8_customer_key_required', url); return; }","if(false){ __p3Deny(res, _caller, '', 'temp8_customer_key_required', url); return; }"),
    async(port)=>{await sign(port);const r=await req(port,'POST','/api/model/temp8/evaluate',{readings:{}},token('advisorB'));const err=(r.json&&r.json.err)||'';const caught=(err!=='temp8_customer_key_required' && r.status===403);return caught},18850);
  // M2: 删除 consent 校验 → 期望无 consent 请求不再403
  await mutant('M2_consent_gate',rs=>rs.replace("if(!canWriteUser(_caller, _ck) || !__p3ConsentOK(_ck, _caller, ['temp8'])){","if(false){"),
    async(port)=>{const r=await req(port,'POST','/api/model/temp8/evaluate',evalBody('custA'),token('advisorB'));return r.status!==403},18852);
  // M3: 白名单非白名单字段400（回退掉 continue 改动）→ 期望 customer_key 导致400（缺陷被捕获）
  await mutant('M3_whitelist',rs=>rs.replace("if(WHITE.indexOf(_k[i])<0){ continue; } // 非白名单字段（customer_key/grant_to 等）不透传","if(WHITE.indexOf(_k[i])<0){ _bad=_k[i]; break; }"),
    async(port)=>{await sign(port);const r=await req(port,'POST','/api/model/temp8/session',{id:'X',ts:Date.now(),durationSec:1700,isReferenceOnly:false,customer_key:'custA',readings:{left_big_toe:[36.5]},scores:{baseline8:72},report:{anomalies:[]}},token('advisorB'));return r.status===400},18854);
  console.log('\n==== ONLY-1 MUTANT RESULT CAUGHT='+caught+' MISSED='+missed+' ====');
  process.exit(missed===0?0:1);
})().catch(e=>{console.error(e);process.exit(2)});
