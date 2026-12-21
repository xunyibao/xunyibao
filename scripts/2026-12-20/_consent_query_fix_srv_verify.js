'use strict';
/* 服务端真 HTTP 断言：query 无 ck -> 400 customer_key required（闸口不退化）；
 * query 带 ck + 真实工号 212602 -> 200 且落库 grant_to=UID；撤销闭环。
 * mock 云端 profiles 212602 -> 2126021601588674560；只读临时副本，真源零动。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),crypto=require('crypto');
const {spawn}=require('child_process');
const {DatabaseSync}=require('node:sqlite');
const PKG='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RELAY_SRC=path.join(PKG,'_publish_relay_newcloud');
const WORK=fs.mkdtempSync(path.join(os.tmpdir(),'cqfsrv-'));
const RP=9521;
const C='custQueryFix', ADV='2126021601588674560';
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function token(sub){const h=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64');const p=Buffer.from(JSON.stringify({sub:sub})).toString('base64');return h+'.'+p+'.sig'}
function req(method,p,body,tok){return new Promise(resolve=>{const data=body==null?null:JSON.stringify(body);const headers={'Content-Type':'application/json'};if(tok)headers['x-fhes-user-token']=tok;const r=http.request({host:'127.0.0.1',port:RP,path:p,method,headers},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch(e){}resolve({status:res.statusCode,json:j,body:b})})});r.on('error',e=>resolve({status:0,json:null,body:String(e.message)}));if(data)r.write(data);r.end()})}
async function waitPort(){for(let i=0;i<120;i++){const r=await req('GET','/api/health',null,null);if(r.status===200)return;await new Promise(x=>setTimeout(x,100))}throw new Error('relay start timeout')}
(async()=>{
  const rw=path.join(WORK,'relay');fs.mkdirSync(rw,{recursive:true});
  ['server.js','phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const s=path.join(RELAY_SRC,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(rw,f))});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  // 种 clients->advisor 绑定（canWriteUser 门槛）
  {const db=new DatabaseSync(path.join(rw,'relay-data.db'));db.prepare("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data").run(C,JSON.stringify({id:C,bound_advisor_id:ADV}),new Date().toISOString());db.close()}
  // mock 云端：user/me 通过；profiles 查码 212602 -> UID
  const mock=http.createServer((q,res)=>{const u=q.url||'';
    if(u.indexOf('/auth/v1/user/me')>=0){res.writeHead(200,{'Content-Type':'application/json'});res.end('{"id":"mock","sub":"mock"}');return}
    if(u.indexOf('/.cloud/database/rest/profiles')>=0){const mm=u.match(/consultant_code=eq\.([^&]+)/);const code=mm?decodeURIComponent(mm[1]).toUpperCase():'';const rows=code==='212602'?[{id:ADV,role:'consultant',consultant_code:'212602'}]:[];res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(rows));return}
    res.writeHead(200,{'Content-Type':'application/json'});res.end('{}');
  });
  await new Promise(r=>mock.listen(0,'127.0.0.1',r));
  const env=Object.assign({},process.env,{PORT:String(RP),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+mock.address().port,RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'true',RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1',RELAY_ADVISOR_UID_ALLOWLIST:ADV});
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env,stdio:'ignore'});
  try{await waitPort()}catch(e){rch.kill('SIGTERM');mock.close();console.log('FATAL',e.message);process.exit(2)}
  const tok=token(C);
  // 1) query 无 ck（body 带 ck）-> 400 customer_key required（闸口不退化，正是原缺陷的服务端表现）
  const noCk=await req('POST','/api/fhes/consent',{customer_key:C,grant_to:'212602',scope:['assess'],explicit:true},tok);
  rec('query无ck仍400(闸口不退化)',noCk.status===400&&noCk.json&&noCk.json.err==='customer_key required',JSON.stringify(noCk.json||noCk.body));
  // 2) query 带 ck + 工号 212602 -> 200，落库 grant_to=UID
  const ok=await req('POST','/api/fhes/consent?customer_key='+C,{customer_key:C,grant_to:'212602',scope:['assess','temp8'],explicit:true},tok);
  rec('query带ck+工号212602签署200',ok.status===200&&ok.json&&ok.json.ok===1,JSON.stringify(ok.json||ok.body));
  const db=new DatabaseSync(path.join(rw,'relay-data.db'));
  const row=db.prepare("SELECT data FROM kv WHERE collection='consent'").all().map(r=>{try{return JSON.parse(r.data)}catch(e){return null}}).find(x=>x&&x.customer_key===C);
  rec('落库grant_to=顾问UID(非工号)',!!row&&row.grant_to===ADV,'grant_to='+(row&&row.grant_to));
  db.close();
  // 3) 撤销闭环
  const rv=await req('POST','/api/fhes/consent/revoke?customer_key='+C,{customer_key:C,grant_to:'212602'},tok);
  rec('query带ck撤销闭环200',rv.status===200&&rv.json&&rv.json.ok===1,JSON.stringify(rv.json||rv.body));
  console.log('RESULT PASS='+pass+' FAIL='+fail);
  rch.kill('SIGTERM');mock.close();process.exit(fail?1:0);
})().catch(e=>{console.log('FATAL',e.stack||e);process.exit(2)});
