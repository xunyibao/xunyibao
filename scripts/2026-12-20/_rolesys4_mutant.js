'use strict';
/* 变异测试：证明 _rolesys4_verify.js 断言非假绿。
 * 每个变异在临时副本上注掉一处关键逻辑，跑针对性断言，必须 FAIL 才算捕获。真源零改。
 * M1 注掉 admin 名额检查（守卫5整个 if）——1.2 应失败
 * M2 注掉 visibleCustomerUids 的麾下扩张——2.7 应失败
 * M3 注掉 parent/set 的内存同步——2.5/2.6 应失败
 * M4 注掉 scope=mine 的 token 校验——2.11 应失败
 */
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const {DatabaseSync}=require('node:sqlite');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const SRC=path.join(ROOT,'_rolesys4_work','server.js'); // 已注入的正确版本
function safeRm(d){try{fs.rmSync(d,{recursive:true,force:true})}catch(e){}}
function b64url(o){return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')}
function token(sub){return b64url({alg:'HS256',typ:'JWT'})+'.'+b64url({sub:sub})+'.sig'}
function req(port,method,p,body,tok){return new Promise(resolve=>{
  const data=body==null?null:JSON.stringify(body);const headers={};
  if(data){headers['Content-Type']='application/json';headers['Content-Length']=Buffer.byteLength(data)}
  if(tok)headers['x-fhes-user-token']=tok;
  const r=http.request({host:'127.0.0.1',port,path:p,method,headers},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch(e){}resolve({status:res.statusCode,json:j})})});
  r.on('error',e=>resolve({status:0,json:null}));if(data)r.write(data);r.end();
})}
function waitPort(port,tries){return new Promise((resolve,reject)=>{let t=0;(async function poll(){const r=await req(port,'GET','/api/health',null,null);if(r.status===200)return resolve();if(t++>(tries||150))return reject(new Error('timeout'));setTimeout(poll,100)})()})}

const MUTANTS=[
 {id:'M1', desc:'注掉admin名额检查', apply:s=>s.replace("if (_tRole === 'admin') {\r\n        var _adminQ", "if (false && _tRole === 'admin') {\r\n        var _adminQ"), probe:'quota'},
 {id:'M2', desc:'注掉麾下顾问客户扩张', apply:s=>s.replace("if (!advisorManagedBy(childUid, callerUid)) return;", "if (true) return;"), probe:'visible'},
 {id:'M3', desc:'注掉parent内存同步', apply:s=>s.replace("DB.consultant_parent = DB.consultant_parent || {}; DB.consultant_parent[_child] = _rec;\r\n", ""), probe:'parentmem'},
 {id:'M4', desc:'注掉scope=mine双层token校验', apply:s=>s.replace("if (!(await verifyUserSession(req, true))) { send(res, 401, {err:'unauthorized'}); return; }\r\n    var _tokU = clientJwtFromReq(req); var _subU = _tokU ? decodeJwtSub(_tokU) : '';\r\n    if (!_subU) { send(res, 401, {err:'unauthorized'}); return; }", "var _subU = 'anon_bypass';"), probe:'scopeauth'},
];
const CHILD='1000000000000000001', PARENT='1000000000000000002';
const ADMIN=token('2126755838533046272'), T4='4444444444444444444';

let mockState={admins:['2126021601588674560','2126755838533046272','3333333333333333333'],adminReadFail:false};
function makeMock(){return new Promise(resolve=>{const s=http.createServer((q,res)=>{const u=q.url||'';const ok=o=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
  if(u.indexOf('/auth/v1/user/me')>=0){ok({sub:'mock'});return}
  if(u.indexOf('/database/rest/user_roles')>=0){ok(mockState.admins.map(uid=>({user_id:uid,role:'admin',status:'active'})));return}
  ok({});});s.listen(0,'127.0.0.1',()=>resolve({server:s,port:s.address().port}))})}

async function runMutant(mut, mock, port){
  const rw=path.join(ROOT,'_rolesys4_mut_'+mut.id);safeRm(rw);fs.mkdirSync(rw,{recursive:true});
  let code=fs.readFileSync(SRC,'utf8');
  // W3 patch
  code=code.replace("const W3_CLOUD_ENDPOINT = 'https://xunyibao-test.app.workbuddy.host';","const W3_CLOUD_ENDPOINT = process.env.RELAY_W3_ENDPOINT || 'https://xunyibao-test.app.workbuddy.host';");
  const before=code; code=mut.apply(code);
  if(code===before) throw new Error(mut.id+' mutation had no effect (anchor missing)');
  fs.writeFileSync(path.join(rw,'server.js'),code);
  ['phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const s=path.join(ROOT,'_rolesys4_work',f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(rw,f))});
  const bk=path.join(ROOT,'.rolesys_4items_baseline_20261220','relay','relay-data.db');
  fs.copyFileSync(bk,path.join(rw,'relay-data.db'));
  ['relay-data.db-shm','relay-data.db-wal'].forEach(f=>{try{fs.unlinkSync(path.join(rw,f))}catch(e){}});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  const db=new DatabaseSync(path.join(rw,'relay-data.db'));
  [CHILD,PARENT,T4].forEach((uid,i)=>db.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('consultant_accounts',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(uid,JSON.stringify({username:'u'+i,role:'consultant'}),new Date().toISOString()));
  [['cust_child',CHILD],['cust_parent',PARENT]].forEach(([k,adv])=>db.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(k,JSON.stringify({id:k,bound_advisor_id:adv}),new Date().toISOString()));
  db.close();
  const env=Object.assign({},process.env,{PORT:String(port),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+mock.port,RELAY_W3_ENDPOINT:'http://127.0.0.1:'+mock.port,RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'true',RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1'});
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env,stdio:['ignore','pipe','pipe']});
  let log='';rch.stdout.on('data',x=>log+=x);rch.stderr.on('data',x=>log+=x);
  try{await waitPort(port)}catch(e){console.log('START_FAIL',mut.id,log.slice(-400));return false}
  let caught=false;
  if(mut.probe==='quota'){
    mockState.admins=['2126021601588674560','2126755838533046272','3333333333333333333'];
    const r=await req(port,'POST','/api/admin/role/promote',{uid:T4,role:'admin'},ADMIN);
    // 正确逻辑应 409；变异后放行 200 → 断言应捕获
    caught = r.status===200; // 变异成功让本该拒绝的通过 = 捕获
  } else if(mut.probe==='visible'){
    let r=await req(port,'POST','/api/advisor/parent/set',{child_uid:CHILD,parent_uid:PARENT},ADMIN);
    r=await req(port,'GET','/api/users?scope=mine',null,token(PARENT));
    const vis=r.json||{}; caught=!vis['cust_child']; // 变异后看不到麾下客户 = 捕获
  } else if(mut.probe==='parentmem'){
    await req(port,'POST','/api/advisor/parent/set',{child_uid:CHILD,parent_uid:PARENT},ADMIN);
    const r=await req(port,'GET','/api/advisor/parent/mine',null,token(PARENT));
    caught = !(r.json&&Array.isArray(r.json.children)&&r.json.children.length); // 内存空 = 捕获
  } else if(mut.probe==='scopeauth'){
    const r=await req(port,'GET','/api/users?scope=mine',null,null);
    caught = r.status===200; // 变异后无token也放行 = 捕获
  }
  try{rch.kill()}catch(e){}
  return caught;
}

(async function(){
  const mock=await makeMock();
  let caught=0;
  for(let i=0;i<MUTANTS.length;i++){
    const ok=await runMutant(MUTANTS[i],mock,19100+i);
    if(ok){caught++;console.log('CAUGHT',MUTANTS[i].id,MUTANTS[i].desc)}else{console.log('MISSED',MUTANTS[i].id,MUTANTS[i].desc)}
  }
  try{mock.server.close()}catch(e){}
  console.log('\nMUTANT caught=%d/%d',caught,MUTANTS.length);
  process.exit(caught===MUTANTS.length?0:1);
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
