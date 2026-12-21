'use strict';
/* 顾问工号授权 · 本地验收：真 HTTP + mock 鉴权 + mock profiles 查码 + 临时副本（不污染源、不碰线上）
 * 覆盖：工号签署→顾问UID落库→顾问读授权命中；UID原样兼容；坏码/多码/非白名单拒绝；
 *       撤销/查询工号闭环；授权鉴权闸（本人/explicit/scope/越权）不退化。
 */
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const {DatabaseSync}=require('node:sqlite');
const PKG='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RELAY_SRC=process.env.RELAY_SRC_OVERRIDE||(PKG+'/_publish_relay_newcloud');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const WORK=path.join(ROOT,'_advisor_staff_verify_work');
const RP=18820;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function safeRm(d){try{fs.rmSync(d,{recursive:true,force:true})}catch(e){}}
function b64url(o){return Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')}
function token(sub){return b64url({alg:'HS256',typ:'JWT'})+'.'+b64url({sub:sub})+'.sig'}
let pass=0,fail=0;
function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function req(port,method,p,body,tok,extra){return new Promise(resolve=>{
  const data=body==null?null:JSON.stringify(body);const headers=Object.assign({},extra||{});
  if(data){headers['Content-Type']='application/json';headers['Content-Length']=Buffer.byteLength(data)}
  if(tok)headers['x-fhes-user-token']=tok;
  const r=http.request({host:'127.0.0.1',port,path:p,method,headers},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch(e){}resolve({status:res.statusCode,body:b,json:j})})});
  r.on('error',e=>resolve({status:0,body:String(e.message),json:null}));if(data)r.write(data);r.end();
})}
function waitPort(port,p,want,tries){return new Promise((resolve,reject)=>{let t=0;(async function poll(){const r=await req(port,'GET',p,null,null);if(r.status===(want||200))return resolve();if(t++>(tries||120))return reject(new Error('timeout '+port+' got '+r.status));setTimeout(poll,100)})()})}

// mock：auth(/auth/v1/user/me) + profiles 查码
// profilesByCode: { AAAAAA:[{id:...}], BBBBBB:[], CCCCCC:[{id:..},{id:..}], DDDDDD:[{id:NOT_ALLOW}] }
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

(async function main(){
  safeRm(WORK);const rw=path.join(WORK,'relay');fs.mkdirSync(rw,{recursive:true});
  ['server.js','phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const s=path.join(RELAY_SRC,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(rw,f))});
  ['relay-data.db-shm','relay-data.db-wal'].forEach(f=>{try{fs.unlinkSync(path.join(rw,f))}catch(e){}});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  const C='custC', ADV='advisorB-uid-long', OTHER='outsiderX';
  // 种 clients 绑定顾问关系（canWriteUser 门槛，与工号改动无关）
  {
    const seedDb=new DatabaseSync(path.join(rw,'relay-data.db'));
    const row=seedDb.prepare("SELECT data FROM kv WHERE collection='users' AND key=?").get(C);
    const u=row?JSON.parse(row.data):{id:C};u.bound_advisor_id=ADV;
    seedDb.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(C,JSON.stringify(u),new Date().toISOString());
    seedDb.close();
  }
  const mock=await makeMock();
  const ALLOW=ADV; // 白名单只放 ADV，故 DDDDDD 返回的 NOT_ALLOW UID 会被拒
  const env=Object.assign({},process.env,{
    PORT:String(RP),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+mock.port,
    RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'true',
    RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1',
    RELAY_ADVISOR_UID_ALLOWLIST:ALLOW
  });
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env,stdio:['ignore','pipe','pipe']});
  let rlog='';rch.stdout.on('data',x=>rlog+=x);rch.stderr.on('data',x=>rlog+=x);
  try{await waitPort(RP,'/api/health',200)}catch(e){console.log('RELAY_START_FAIL',rlog.slice(-800));process.exit(2)}

  const tokC=token(C),tokAdv=token(ADV),tokOther=token(OTHER);
  const sign=(code,scope,tok,extra)=>req(RP,'POST','/api/fhes/consent?customer_key='+C,
    Object.assign({grant_to:code,scope:scope||['assess'],explicit:true},extra||{}),tok||tokC);

  console.log('\n===== A 工号解析签署 =====');
  profilesByCode={AAAAAA:[{id:ADV,role:'consultant',consultant_code:'AAAAAA'}]};
  const s1=await sign('AAAAAA');rec('工号AAAAAA签署200',s1.status===200&&s1.json.version>=1,JSON.stringify(s1.json||{}));
  // 顾问用自己UID读授权 → 命中（证明grant_to落库为UID）
  const stAdv=await req(RP,'GET','/api/fhes/consent?customer_key='+C+'&grant_to='+ADV,null,tokAdv);
  rec('顾问UID读授权 authorized=true',stAdv.status===200&&stAdv.json.authorized===true,JSON.stringify(stAdv.json||{}));
  // 用工号查也应命中（GET 解析闭环）
  const stCode=await req(RP,'GET','/api/fhes/consent?customer_key='+C+'&grant_to=AAAAAA',null,tokAdv);
  rec('工号查授权 authorized=true',stCode.status===200&&stCode.json.authorized===true,JSON.stringify(stCode.json||{}));
  // 落库 grant_to 必须是 UID（查 kv 明细 detail 里 hash 对得上 UID）
  const db=new DatabaseSync(path.join(rw,'relay-data.db'),{readOnly:true});
  const consRows=db.prepare("SELECT data FROM kv WHERE collection='consent'").all().map(r=>{try{return JSON.parse(r.data)}catch(e){return{}}});
  const one=consRows.find(r=>r.customer_key===C);
  rec('落库 grant_to=顾问UID(非工号)',!!one&&one.grant_to===ADV,'grant_to='+(one&&one.grant_to));
  const audit=db.prepare("SELECT code FROM events WHERE sys='p3' AND code LIKE 'advisor_code_%'").all().map(r=>r.code);
  rec('工号解析审计写入',audit.indexOf('advisor_code_resolved')>=0,audit.join(','));
  db.close();

  console.log('\n===== B UID 原样兼容 =====');
  const sUid=await sign(ADV,['assess']); // ADV 非6位，原样
  rec('UID原样签署200',sUid.status===200,JSON.stringify(sUid.json||{}));

  console.log('\n===== C 坏码/多码/非白名单 =====');
  profilesByCode={};
  const sBad=await sign('BBBBBB');rec('无效工号400',sBad.status===400&&sBad.json.err==='invalid_advisor_code',JSON.stringify(sBad.json||{}));
  profilesByCode={CCCCCC:[{id:'u1'},{id:'u2'}]};
  const sAmb=await sign('CCCCCC');rec('多义工号409',sAmb.status===409&&sAmb.json.err==='ambiguous_advisor_code',JSON.stringify(sAmb.json||{}));
  profilesByCode={DDDDDD:[{id:'NOT_ALLOWED_UID',role:'consultant'}]};
  const sNA=await sign('DDDDDD');rec('非白名单403',sNA.status===403&&sNA.json.err==='advisor_not_allowlisted',JSON.stringify(sNA.json||{}));

  console.log('\n===== D 撤销/查询工号闭环 =====');
  profilesByCode={AAAAAA:[{id:ADV,role:'consultant'}]};
  const rv=await req(RP,'POST','/api/fhes/consent/revoke?customer_key='+C,{grant_to:'AAAAAA'},tokC);
  rec('工号撤销200',rv.status===200&&rv.json.ok===1,JSON.stringify(rv.json||{}));
  const stAfter=await req(RP,'GET','/api/fhes/consent?customer_key='+C+'&grant_to='+ADV,null,tokAdv);
  rec('撤销后顾问读 unauthorized',stAfter.status===200&&stAfter.json.authorized===false,JSON.stringify(stAfter.json||{}));

  console.log('\n===== E 鉴权闸不退化 =====');
  const noExp=await req(RP,'POST','/api/fhes/consent?customer_key='+C,{grant_to:ADV,scope:['assess']},tokC);
  rec('缺explicit 400',noExp.status===400,JSON.stringify(noExp.json||{}));
  const proxy=await sign(ADV,['assess'],tokAdv);rec('顾问代签403',proxy.status===403,JSON.stringify(proxy.json||{}));
  const badScope=await sign(ADV,['bogus_scope']);rec('坏scope 400',badScope.status===400,JSON.stringify(badScope.json||{}));
  const noTok=await req(RP,'POST','/api/fhes/consent?customer_key='+C,{grant_to:ADV,scope:['assess'],explicit:true},null);
  rec('无token 401',noTok.status===401,JSON.stringify(noTok.json||{}));

  console.log('\n===== RESULT =====');console.log('PASS='+pass+' FAIL='+fail);
  mock.server.close();rch.kill('SIGTERM');
  process.exit(fail?1:0);
})().catch(e=>{console.log('FATAL',e.stack||e);process.exit(2)});
