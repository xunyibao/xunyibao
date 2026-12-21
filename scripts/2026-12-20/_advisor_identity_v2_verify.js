'use strict';
/* FHES 顾问身份体系统一 v2 · 服务端验收
 * 重点：默认白名单含云端实测 2 个在册 uid（212602/212675）均可解析；
 *       env 覆盖 / env 空串禁用 / 非在册 uid 拒绝；审计 roles_note 字段；查码 role=eq.consultant 未放宽；
 *       授权鉴权闸不退化。真 HTTP + mock 鉴权 + mock profiles + 临时副本（不污染源、不碰线上）。
 */
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const {DatabaseSync}=require('node:sqlite');
const PKG='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RELAY_SRC=process.env.RELAY_SRC_OVERRIDE||(PKG+'/_publish_relay_newcloud');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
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

let profilesByCode={};
function makeMock(){return new Promise(resolve=>{
  const s=http.createServer((q,res)=>{
    const u=q.url||'';
    if(u.indexOf('/auth/v1/user/me')>=0){res.writeHead(200,{'Content-Type':'application/json'});res.end('{"id":"mock","sub":"mock"}');return}
    if(u.indexOf('/.cloud/database/rest/profiles')>=0){
      let code='';const mm=u.match(/consultant_code=eq\.([^&]+)/);if(mm)code=decodeURIComponent(mm[1]).toUpperCase();
      const rows=Object.prototype.hasOwnProperty.call(profilesByCode,code)?profilesByCode[code]:[];
      res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(rows));return;
    }
    res.writeHead(200,{'Content-Type':'application/json'});res.end('{}');
  });
  s.listen(0,'127.0.0.1',()=>resolve({server:s,port:s.address().port}));
})}

const U1='2126021601588674560', U2='2126755838533046272', NOTIN='9999999999999999999';
const C='custC';
function safeRm(d){try{fs.rmSync(d,{recursive:true,force:true})}catch(e){}}

async function startRelay(port, allowValue, allowProvided, mock){
  const rw=path.join(ROOT,'_adv_v2_w_'+port);
  safeRm(rw);fs.mkdirSync(rw,{recursive:true});
  ['server.js','phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const s=path.join(RELAY_SRC,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(rw,f))});
  ['relay-data.db-shm','relay-data.db-wal'].forEach(f=>{try{fs.unlinkSync(path.join(rw,f))}catch(e){}});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  const seedDb=new DatabaseSync(path.join(rw,'relay-data.db'));
  const row=seedDb.prepare("SELECT data FROM kv WHERE collection='users' AND key=?").get(C);
  const u=row?JSON.parse(row.data):{id:C};u.bound_advisor_id=U1;
  seedDb.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(C,JSON.stringify(u),new Date().toISOString());
  seedDb.close();
  const env=Object.assign({},process.env,{
    PORT:String(port),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+mock.port,
    RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'true',
    RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1',
  });
  if(allowProvided)env.RELAY_ADVISOR_UID_ALLOWLIST=allowValue; else delete env.RELAY_ADVISOR_UID_ALLOWLIST;
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env,stdio:['ignore','pipe','pipe']});
  let rlog='';rch.stdout.on('data',x=>rlog+=x);rch.stderr.on('data',x=>rlog+=x);
  try{await waitPort(port,'/api/health',200)}catch(e){console.log('RELAY_START_FAIL '+port,rlog.slice(-600));throw e}
  return rch;
}
const sign=(port,code,tok)=>req(port,'POST','/api/fhes/consent?customer_key='+C,
  {grant_to:code,scope:['assess'],explicit:true},tok||token(C));
function readAudit(port){
  const db=new DatabaseSync(path.join(ROOT,'_adv_v2_w_'+port,'relay-data.db'));
  let rows=[];try{rows=db.prepare("SELECT code,payload FROM events WHERE sys='p3' AND code LIKE 'advisor_code_%'").all()}catch(e){}
  db.close();return rows.map(r=>({code:r.code,payload:(function(){try{return JSON.parse(r.payload)}catch(e){return {}}})()}));
}

(async function main(){
  const mock=await makeMock();
  const P1=18831,P2=18832,P3=18833;
  const r1=await startRelay(P1,null,false,mock);   // 不传 env → 代码默认2 uid
  const r2=await startRelay(P2,'CUSTOM_UID_X',true,mock); // env 显式覆盖为单 uid
  const r3=await startRelay(P3,'',true,mock);       // env 空串 → 禁用白名单

  console.log('\n===== A 默认白名单含2个在册uid =====');
  profilesByCode={AAAAAA:[{id:U1,role:'consultant',consultant_code:'AAAAAA'}]};
  const a1=await sign(P1,'AAAAAA');rec('默认白名单 uid212602 可签署',a1.status===200,JSON.stringify(a1.json||{}));
  profilesByCode={BBBBBB:[{id:U2,role:'consultant',consultant_code:'BBBBBB'}]};
  const a2=await sign(P1,'BBBBBB');rec('默认白名单 uid212675 可签署',a2.status===200,JSON.stringify(a2.json||{}));
  profilesByCode={CCCCCC:[{id:NOTIN,role:'consultant'}]};
  const a3=await sign(P1,'CCCCCC');rec('默认非在册uid 403',a3.status===403&&a3.json.err==='advisor_not_allowlisted',JSON.stringify(a3.json||{}));

  console.log('\n===== B env 覆盖 / 空串禁用 =====');
  profilesByCode={AAAAAA:[{id:U1,role:'consultant'}]};
  const b1=await sign(P2,'AAAAAA');rec('env覆盖后原uid212602被拒403',b1.status===403&&b1.json.err==='advisor_not_allowlisted',JSON.stringify(b1.json||{}));
  profilesByCode={DDDDDD:[{id:'CUSTOM_UID_X',role:'consultant'}]};
  const b2=await sign(P2,'DDDDDD');rec('env指定uid可签署200',b2.status===200,JSON.stringify(b2.json||{}));
  profilesByCode={CCCCCC:[{id:NOTIN,role:'consultant'}]};
  const b3=await sign(P3,'CCCCCC');rec('env空串禁用白名单→任意uid放行200',b3.status===200,JSON.stringify(b3.json||{}));

  console.log('\n===== C 审计字段 + 查码口径 =====');
  const audit=readAudit(P1);
  const resolved=audit.filter(x=>x&&x.code==='advisor_code_resolved');
  const hasRoles=resolved.some(x=>x.payload&&x.payload.roles_note==='user_roles_multi_role_ok');
  const hasHash=resolved.some(x=>x.payload&&x.payload.resolved_uid_hash);
  rec('resolved审计含roles_note',hasRoles,'resolved='+resolved.length);
  rec('resolved审计含resolved_uid_hash',hasHash,'');
  const src=fs.readFileSync(path.join(RELAY_SRC,'server.js'),'utf8');
  rec('查码仍role=eq.consultant未放宽senior',src.indexOf("consultant_code=eq.' + encodeURIComponent(s) + '&role=eq.consultant")>=0);

  console.log('\n===== D 授权鉴权闸不退化 =====');
  profilesByCode={AAAAAA:[{id:U1,role:'consultant'}]};
  const noTok=await req(P1,'POST','/api/fhes/consent?customer_key='+C,{grant_to:'AAAAAA',scope:['assess'],explicit:true},null);
  rec('无token 401',noTok.status===401,JSON.stringify(noTok.json||{}));
  const noExp=await req(P1,'POST','/api/fhes/consent?customer_key='+C,{grant_to:'AAAAAA',scope:['assess']},token(C));
  rec('缺explicit 400',noExp.status===400,JSON.stringify(noExp.json||{}));
  const badScope=await sign(P1,'AAAAAA',token(C));
  const bogus=await req(P1,'POST','/api/fhes/consent?customer_key='+C,{grant_to:'AAAAAA',scope:['bogus'],explicit:true},token(C));
  rec('坏scope 400',bogus.status===400,JSON.stringify(bogus.json||{}));

  [r1,r2,r3].forEach(r=>{try{r.kill('SIGTERM')}catch(e){}});
  try{mock.server.close()}catch(e){}
  console.log('\nPASS='+pass+' FAIL='+fail);
  process.exit(fail===0?0:1);
})().catch(e=>{console.log('FATAL',e.stack||e.message);process.exit(2)});
