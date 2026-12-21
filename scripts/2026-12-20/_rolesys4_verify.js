'use strict';
/* FHES 角色体系4项落地 · 服务端验收（真 HTTP + mock 云 + 临时副本，不污染源、不碰线上）
 * 第1项 admin<=3 硬闸；第2项 parent 归属 + scope=mine 可见性；第4项发码端点锚点。
 */
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const {DatabaseSync}=require('node:sqlite');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const WORK=path.join(ROOT,'_rolesys4_work');
const SRC=path.join(WORK,'server.js');
let pass=0,fail=0;
function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function b64url(o){return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')}
function token(sub){return b64url({alg:'HS256',typ:'JWT'})+'.'+b64url({sub:sub})+'.sig'}
function req(port,method,p,body,tok){return new Promise(resolve=>{
  const data=body==null?null:JSON.stringify(body);const headers={};
  if(data){headers['Content-Type']='application/json';headers['Content-Length']=Buffer.byteLength(data)}
  if(tok)headers['x-fhes-user-token']=tok;
  const r=http.request({host:'127.0.0.1',port,path:p,method,headers},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch(e){}resolve({status:res.statusCode,body:b,json:j})})});
  r.on('error',e=>resolve({status:0,body:String(e.message),json:null}));if(data)r.write(data);r.end();
})}
function waitPort(port,p,want,tries){return new Promise((resolve,reject)=>{let t=0;(async function poll(){const r=await req(port,'GET',p,null,null);if(r.status===(want||200))return resolve();if(t++>(tries||150))return reject(new Error('timeout '+port+' got '+r.status));setTimeout(poll,100)})()})}
function safeRm(d){try{fs.rmSync(d,{recursive:true,force:true})}catch(e){}}

let mockState={ admins:['2126021601588674560','2126755838533046272'], adminReadFail:false };
function makeMock(){return new Promise(resolve=>{
  const s=http.createServer((q,res)=>{
    const u=q.url||'';const ok=(o)=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
    if(u.indexOf('/auth/v1/user/me')>=0){ok({id:'mock',sub:'mock'});return}
    if(u.indexOf('/database/rest/user_roles')>=0){
      // adminGate 带 user_id=eq.<sub>；名额检查不带 user_id。只让名额查询失败，验证守卫5 fail-closed
      var isGate = u.indexOf('user_id=eq.')>=0;
      if(mockState.adminReadFail && !isGate){res.writeHead(500,{'Content-Type':'application/json'});res.end('{}');return}
      ok(mockState.admins.map(uid=>({user_id:uid,role:'admin',status:'active'})));return;
    }
    if(u.indexOf('/database/rest/profiles')>=0){ok([]);return}
    ok({});
  });
  s.listen(0,'127.0.0.1',()=>resolve({server:s,port:s.address().port}));
})}

const CHILD='1000000000000000001', PARENT='1000000000000000002';
const T3='3333333333333333333', T4='4444444444444444444', T5='5555555555555555555', T6='6666666666666666666';
function prepRelay(idx){
  const rw=path.join(ROOT,'_rolesys4_w_'+idx);safeRm(rw);fs.mkdirSync(rw,{recursive:true});
  let code=fs.readFileSync(SRC,'utf8');
  code=code.replace("const W3_CLOUD_ENDPOINT = 'https://xunyibao-test.app.workbuddy.host';",
                    "const W3_CLOUD_ENDPOINT = process.env.RELAY_W3_ENDPOINT || 'https://xunyibao-test.app.workbuddy.host';");
  if(code.indexOf('process.env.RELAY_W3_ENDPOINT')<0) throw new Error('W3 endpoint patch failed');
  fs.writeFileSync(path.join(rw,'server.js'),code);
  ['phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const s=path.join(WORK,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(rw,f))});
  const bk=path.join(ROOT,'.rolesys_4items_baseline_20261220','relay','relay-data.db');
  if(fs.existsSync(bk))fs.copyFileSync(bk,path.join(rw,'relay-data.db'));
  ['relay-data.db-shm','relay-data.db-wal'].forEach(f=>{try{fs.unlinkSync(path.join(rw,f))}catch(e){}});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  // 一次性种好所有 consultant_accounts（含晋升目标）+ 客户绑定
  const db=new DatabaseSync(path.join(rw,'relay-data.db'));
  [CHILD,PARENT,T3,T4,T5,T6].forEach((uid,i)=>{
    db.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('consultant_accounts',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data")
      .run(uid,JSON.stringify({username:'u'+i,name:'n'+i,role:i===1?'senior':'consultant'}),new Date().toISOString());
  });
  [['cust_child',CHILD],['cust_parent',PARENT]].forEach(([k,adv])=>{
    db.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data")
      .run(k,JSON.stringify({id:k,bound_advisor_id:adv}),new Date().toISOString());
  });
  db.close();
  return rw;
}
async function startRelay(idx,port,mock){
  const rw=prepRelay(idx);
  const env=Object.assign({},process.env,{
    PORT:String(port),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+mock.port,
    RELAY_W3_ENDPOINT:'http://127.0.0.1:'+mock.port,
    RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'true',
    RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1',
  });
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env,stdio:['ignore','pipe','pipe']});
  let rlog='';rch.stdout.on('data',x=>rlog+=x);rch.stderr.on('data',x=>rlog+=x);global.__rlog=()=>rlog;rch.on('exit',(c)=>console.log('RELAY_EXIT code='+c+' log='+rlog.slice(-1200)));
  try{await waitPort(port,'/api/health',200)}catch(e){console.log('RELAY_START_FAIL '+port,rlog.slice(-800));throw e}
  return {child:rch,dir:rw};
}
const ADMIN=token('2126755838533046272');

(async function main(){
  const mock=await makeMock();
  const P=19011;
  const inst=await startRelay('main',P,mock);

  // ===== 第1项 =====
  mockState.admins=['2126021601588674560','2126755838533046272']; mockState.adminReadFail=false;
  let r=await req(P,'POST','/api/admin/role/promote',{uid:T3,role:'admin'},ADMIN);
  rec('1.1 admin 2人→晋升第3人放行', r.status===200&&r.json&&!!r.json.promotionSql&&r.json.promotionSql.indexOf('user_roles')>=0, 'status'+r.status+' '+JSON.stringify(r.json).slice(0,120));
  mockState.admins=['2126021601588674560','2126755838533046272',T3];
  r=await req(P,'POST','/api/admin/role/promote',{uid:T4,role:'admin'},ADMIN);
  rec('1.2 admin 3人→晋升第4人409', r.status===409&&r.json.err==='admin_quota_full'&&r.json.current===3, 'status'+r.status+' '+JSON.stringify(r.json));
  r=await req(P,'POST','/api/admin/role/promote',{uid:T3,role:'admin'},ADMIN);
  rec('1.3 已存在admin→幂等放行', r.status===200&&!!r.json.promotionSql, 'status'+r.status);
  mockState.adminReadFail=true;
  r=await req(P,'POST','/api/admin/role/promote',{uid:T5,role:'admin'},ADMIN);
  rec('1.4 云端读失败→502 fail-closed', r.status===502&&r.json.err==='admin_quota_check_failed', 'status'+r.status);
  mockState.adminReadFail=false; mockState.admins=['2126021601588674560','2126755838533046272',T3];
  r=await req(P,'POST','/api/admin/role/promote',{uid:T6,role:'senior'},ADMIN);
  rec('1.5 晋升senior不受名额限制', r.status===200&&!!r.json.promotionSql, 'status'+r.status);
  r=await req(P,'POST','/api/admin/role/promote',{uid:T4,role:'admin'},null);
  rec('1.6 无token管理端点401/403', r.status===401||r.status===403, 'status'+r.status);

  // ===== 第2项 =====
  r=await req(P,'POST','/api/advisor/parent/set',{child_uid:CHILD,parent_uid:PARENT},ADMIN);
  rec('2.1 admin设归属成功', r.status===200&&r.json.child_uid===CHILD&&r.json.parent_uid===PARENT, 'status'+r.status+' '+JSON.stringify(r.json));
  r=await req(P,'POST','/api/advisor/parent/set',{child_uid:CHILD,parent_uid:CHILD},ADMIN);
  rec('2.2 自环拒绝', r.status===400&&r.json.err==='self parent', 'status'+r.status);
  r=await req(P,'POST','/api/advisor/parent/set',{child_uid:'9999999999999999999',parent_uid:PARENT},ADMIN);
  rec('2.3 非在册child拒绝', r.status===403&&r.json.err==='not registered', 'status'+r.status+' '+JSON.stringify(r.json));
  r=await req(P,'POST','/api/advisor/parent/set',{child_uid:CHILD,parent_uid:PARENT},null);
  rec('2.4 无token设置401/403', r.status===401||r.status===403, 'status'+r.status);
  r=await req(P,'GET','/api/advisor/parent/get',null,ADMIN);
  rec('2.5 admin查全表含归属', r.status===200&&r.json.relations&&r.json.relations[CHILD]&&r.json.relations[CHILD].parent_uid===PARENT, 'status'+r.status+' body='+r.body.slice(0,300));
  r=await req(P,'GET','/api/advisor/parent/mine',null,token(PARENT));
  rec('2.6 senior查麾下顾问', r.status===200&&Array.isArray(r.json.children)&&r.json.children.indexOf(CHILD)>=0, 'status'+r.status+' '+JSON.stringify(r.json));
  r=await req(P,'GET','/api/users?scope=mine',null,token(PARENT));
  const vis=r.json||{};
  rec('2.7 senior可见麾下顾问客户', r.status===200&&!!vis['cust_child'], 'status'+r.status+' keys='+Object.keys(vis).join(','));
  rec('2.8 senior可见自己客户', r.status===200&&!!vis['cust_parent'], 'status'+r.status);
  r=await req(P,'GET','/api/users?scope=mine',null,token(CHILD));
  const vis2=r.json||{};
  rec('2.9 顾问只见自己客户', r.status===200&&!!vis2['cust_child']&&!vis2['cust_parent'], 'status'+r.status+' keys='+Object.keys(vis2).join(','));
  r=await req(P,'GET','/api/users',null,null);
  rec('2.10 默认/api/users零回归', r.status===200&&!!(r.json||{})['cust_parent'], 'status'+r.status);
  r=await req(P,'GET','/api/users?scope=mine',null,null);
  rec('2.11 scope=mine无token401', r.status===401, 'status'+r.status);

  // ===== 第4项 =====
  r=await req(P,'GET','/api/productcode/verify?code=FAKECODE00000000&kind=role',null,null);
  rec('4.1 productcode/verify端点可达', r.status===200||r.status===404, 'status'+r.status+' '+r.body.slice(0,80));

  try{inst.child.kill()}catch(e){}
  try{mock.server.close()}catch(e){}
  console.log('\nRESULT pass=%d fail=%d',pass,fail);
  process.exit(fail?1:0);
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
