'use strict';
/* M2 余三项 变异测试：证明断言非假绿。
 * 每个变异体：复制 server.js → 注缺陷 → 起服务 → 跑针对性断言 → 期望 FAIL。
 * 变异点：
 *  M1 ①删 consent scope 校验 → 「无 consent evaluate 403」应失败
 *  M2 ①删 customer_key 必带 → 「无 customer_key 403」应失败
 *  M3 ③删 grayHit 放量闸 → 「ratio=0 degraded」应失败
 *  M4 ②删索引写入 → 「history 返回会话」应失败
 *  M5 ②删模型云 PII 闸 → 「身份字段 400」应失败
 *  M6 ②删 GET 只读端点 → 「模型云 GET 200」应失败
 */
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const {DatabaseSync}=require('node:sqlite');
const PKG='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RS=PKG+'/_publish_relay_newcloud', MS=PKG+'/fhes-model-svc';
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function safeRm(d){try{fs.rmSync(d,{recursive:true,force:true})}catch(e){}}
function b64url(o){return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')}
function token(sub){return b64url({alg:'HS256',typ:'JWT'})+'.'+b64url({sub:sub})+'.sig'}
function req(port,method,p,body,tok,extra){return new Promise(res=>{const data=body==null?null:JSON.stringify(body);const h=Object.assign({},extra||{});if(data){h['Content-Type']='application/json';h['Content-Length']=Buffer.byteLength(data)}if(tok)h['x-fhes-user-token']=tok;const r=http.request({host:'127.0.0.1',port,path:p,method,headers:h},x=>{let b='';x.on('data',c=>b+=c);x.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch(e){}res({status:x.statusCode,body:b,json:j})})});r.on('error',e=>res({status:0,body:String(e.message),json:null}));if(data)r.write(data);r.end()})}
function authSrv(){return new Promise(res=>{const s=http.createServer((q,r)=>{if(q.url&&q.url.indexOf('/auth/v1/user/me')>=0){r.writeHead(200,{'Content-Type':'application/json'});r.end('{"ok":1}');return}r.writeHead(200,{'Content-Type':'application/json'});r.end('{}')});s.listen(0,'127.0.0.1',()=>res(s))})}
function wait(port,p,h){return new Promise((res,rej)=>{let t=0;(async function poll(){const r=await req(port,'GET',p,null,null,h);if(r.status===200)return res();if(t++>80)return rej(new Error('timeout '+port));setTimeout(poll,100)})()})}
function seedDb(dir){const s=path.join(RS,'relay-data.db');if(fs.existsSync(s))fs.copyFileSync(s,path.join(dir,'relay-data.db'));['relay-data.db-shm','relay-data.db-wal'].forEach(f=>{try{fs.unlinkSync(path.join(dir,f))}catch(e){}});const d=new DatabaseSync(path.join(dir,'relay-data.db'));const row=d.prepare("SELECT data FROM kv WHERE collection='users' AND key='custA'").get();const u=row?JSON.parse(row.data):{id:'custA'};u.bound_advisor_id='advisorB';d.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users','custA',?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(JSON.stringify(u),new Date().toISOString());d.close()}

let caught=0,missed=0;
function expectFail(mut,assertionHolds){ if(!assertionHolds){caught++;console.log('  CAUGHT '+mut+' (断言如预期失败)')}else{missed++;console.log('  MISSED '+mut+' (断言未失败=假绿!)')} }

async function startStack(rw,mw,port){
  const auth=await authSrv();
  const MK=fs.readFileSync(path.join(mw,'svc.key'),'utf8').trim();
  const mch=spawn(process.execPath,['server.js'],{cwd:mw,env:Object.assign({},process.env,{PORT:String(port+1)}),stdio:'ignore'});
  await wait(port+1,'/health',{'x-fhes-model-key':MK});
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env:Object.assign({},process.env,{PORT:String(port),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+auth.address().port,RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'false',RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1',FHES_MODEL_SVC_URL:'http://127.0.0.1:'+(port+1),FHES_MODEL_SVC_KEY:MK,FHES_MODEL_SVC_SHARECODE:'M4RPGIZME6'}),stdio:'ignore'});
  await wait(port,'/api/health',null);
  return {auth,rch,mch,MK};
}
function stopStack(st){try{st.rch.kill('SIGTERM')}catch(e){}try{st.mch.kill('SIGTERM')}catch(e){}try{st.auth.close()}catch(e){}}

const evalBody={customer_key:'custA',readings:{left_big_toe:[36.5,36.6],right_big_toe:[36.5,36.6],left_instep:[36.6,36.7],right_instep:[36.6,36.7],left_ankle:[36.7,36.8],right_ankle:[36.7,36.8],left_knee:[36.8,36.9],right_knee:[36.8,36.9]},durationSec:1700,mode:'manual'};
const sessBody={id:'T8-M-1',ts:Date.now(),durationSec:1700,isReferenceOnly:false,customer_key:'custA',readings:{left_big_toe:[36.5]},scores:{A:80,G:70,T:60,baseline8:72},report:{anomalies:[]}};

async function mutant(name,mutateRelay,mutateModel,probe,grayRatio){
  const work=path.join(ROOT,'_m2r3_mut_'+name);safeRm(work);
  const rw=path.join(work,'relay'),mw=path.join(work,'model');fs.mkdirSync(rw,{recursive:true});fs.mkdirSync(mw,{recursive:true});
  ['server.js','phi-crypto.js','phi.key','fhes_model_gray.json'].forEach(f=>{const s=path.join(RS,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(rw,f))});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  fs.writeFileSync(path.join(rw,'fhes_model_gray.json'),JSON.stringify({mode:'ratio',ratio:(grayRatio==null?100:grayRatio),whitelist:[]}));
  seedDb(rw);
  ['server.js','kernel.js','surveys.json','prompts.js','temp8-core.js','model-manifest.json','svc.key','admin.key'].forEach(f=>{const s=path.join(MS,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(mw,f))});
  try{fs.unlinkSync(path.join(mw,'temp8-sessions.jsonl'))}catch(e){}
  let rs=fs.readFileSync(path.join(rw,'server.js'),'utf8'),ms=fs.readFileSync(path.join(mw,'server.js'),'utf8');
  if(mutateRelay){const n=rs;rs=mutateRelay(rs);if(rs===n)throw new Error(name+' relay mutant anchor miss')}
  if(mutateModel){const n=ms;ms=mutateModel(ms);if(ms===n)throw new Error(name+' model mutant anchor miss')}
  fs.writeFileSync(path.join(rw,'server.js'),rs);fs.writeFileSync(path.join(mw,'server.js'),ms);
  const port=18800+Object.keys({M1:1,M2:1,M3:1,M4:1,M5:1,M6:1}).indexOf(name)*4;
  let st;try{st=await startStack(rw,mw,port);await sleep(200);const assertionHolds=await probe(port,st.MK);expectFail(name,assertionHolds)}catch(e){console.log('  '+name+' ERR '+e.message);missed++}finally{stopStack(st);safeRm(work)}
}

(async()=>{
  console.log('== M1 ① 删 scope 校验 ==');
  await mutant('M1',rs=>rs.replace("if(!canWriteUser(_caller, _ck) || !__p3ConsentOK(_ck, _caller, ['temp8'])){","if(false){"),null,
    async(P)=>{const r=await req(P,'POST','/api/model/temp8/evaluate',evalBody,token('advisorB'));return r.status===200&&r.json.ok===1});

  console.log('== M2 ① 删 customer_key 必带 ==');
  await mutant('M2',rs=>rs.replace("if(!_ck){ __p3Deny","if(false){ __p3Deny"),null,
    async(P)=>{const r=await req(P,'POST','/api/model/temp8/evaluate',{readings:{}},token('advisorB'));return r.status===200&&r.json.ok===1});

  console.log('== M3 ③ 删 gray 放量闸（ratio=0 下仍应放行）==');
  await mutant('M3',rs=>rs.replace("if(!_t8gray){","if(false){"),null,
    async(P)=>{const r=await req(P,'POST','/api/model/temp8/evaluate',evalBody,token('advisorB'));return r.status===200&&r.json.ok===1},0);

  console.log('== M4 ② 删索引写入 ==');
  await mutant('M4',rs=>rs.replace("if(!isEval && _r && _r.ok && _p.id){","if(false && !isEval && _r && _r.ok && _p.id){"),null,
    async(P,MK)=>{await req(P,'POST','/api/model/temp8/session',sessBody,token('advisorB'));await sleep(150);const h=await req(P,'GET','/api/temp8/history?customer_key=custA',null,token('advisorB'));return h.json&&h.json.sessions&&h.json.sessions.length===1});

  console.log('== M5 ② 删模型云 PII 闸 ==');
  await mutant('M5',null,ms=>ms.replace("if (FORBID.indexOf(k)>=0){","if (false){"),
    async(P,MK)=>{const r=await req(P+1,'POST','/v1/temp8/session',Object.assign({},sessBody,{cid:'C',name:'张三'}),null,{'x-fhes-model-key':MK});return r.status===200});

  console.log('== M6 ② 删模型云 GET 只读端点 ==');
  await mutant('M6',null,ms=>ms.replace("if (method === 'GET' && u === '/v1/temp8/session'){","if (method === 'GET' && u === '/v1/temp8/session__MUT__'){"),
    async(P,MK)=>{const r=await req(P+1,'GET','/v1/temp8/session?id=T8-M-1',null,null,{'x-fhes-model-key':MK});return r.status===200&&r.json.ok===true&&r.json.data&&r.json.data.found===true});

  console.log('\n==== RESULT ====');
  console.log('CAUGHT='+caught+' MISSED='+missed);
  process.exit(missed===0?0:1);
})().catch(e=>{console.error('EXC',e);process.exit(2)});
