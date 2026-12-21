'use strict';
/* CORS 预检 401 根因修复 · 本地真 HTTP 验收
 * 默认：验证修复态 consent/phi/temp8 OPTIONS -> 204 + CORS 头；业务鉴权不退化。
 * MUT=1 FILE_OVERRIDE=<path>：变异副本（无前置 OPTIONS），断言应捕获 consent OPTIONS 回 401。
 * 只读临时副本，真源零动。 */
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const {spawn}=require('child_process');
const PKG='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const RELAY_SRC=path.join(PKG,'_publish_relay_newcloud');
const MUT=process.env.MUT==='1';
const OVERRIDE=process.env.FILE_OVERRIDE||null;
const WORK=fs.mkdtempSync(path.join(os.tmpdir(),'corsfix-'));
const RP=process.env.PORT?Number(process.env.PORT):9531;
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}
function token(sub){const h=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64');const p=Buffer.from(JSON.stringify({sub:sub})).toString('base64');return h+'.'+p+'.sig'}
function rawReq(method,p,headers){return new Promise(resolve=>{const r=http.request({host:'127.0.0.1',port:RP,path:p,method,headers},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:b}))});r.on('error',e=>resolve({status:0,headers:{},body:String(e.message)}));r.end()})}
function preflight(p){return rawReq('OPTIONS',p,{'Origin':'https://xunyibao-advisor-workbench.app.workbuddy.host','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-fhes-user-token'})}
async function waitPort(){for(let i=0;i<120;i++){const r=await rawReq('GET','/api/health',{});if(r.status===200)return;await new Promise(x=>setTimeout(x,100))}throw new Error('relay start timeout')}
(async()=>{
  const rw=path.join(WORK,'relay');fs.mkdirSync(rw,{recursive:true});
  const srcServer=OVERRIDE||path.join(RELAY_SRC,'server.js');
  fs.copyFileSync(srcServer,path.join(rw,'server.js'));
  ['phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const s=path.join(RELAY_SRC,f);if(fs.existsSync(s))fs.copyFileSync(s,path.join(rw,f))});
  fs.mkdirSync(path.join(rw,'public'),{recursive:true});
  const mock=http.createServer((q,res)=>{res.writeHead(200,{'Content-Type':'application/json'});res.end('{"sub":"mock"}')});
  await new Promise(r=>mock.listen(0,'127.0.0.1',r));
  const env=Object.assign({},process.env,{PORT:String(RP),RELAY_CLOUD_ENDPOINT:'http://127.0.0.1:'+mock.address().port,RELAY_BACKUP_CLOUD:'false',RELAY_MIGRATE_FROM_CLOUD:'false',RELAY_CLOUD_ENABLED:'true',RELAY_READ_TOKEN_REQUIRED:'0',RELAY_AUTO_REVERT_DISABLED:'1'});
  const rch=spawn(process.execPath,['server.js'],{cwd:rw,env,stdio:'ignore'});
  try{await waitPort()}catch(e){rch.kill('SIGTERM');mock.close();console.log('FATAL',e.message);process.exit(2)}

  const c1=await preflight('/api/fhes/consent?customer_key=x');
  if(MUT){
    rec('变异:consent预检应回401(未被断言误放行)',c1.status===401,'status='+c1.status);
  }else{
    rec('consent预检204',c1.status===204,'status='+c1.status);
    rec('consent预检带CORS头',c1.headers['access-control-allow-origin']==='*'&&/POST/.test(c1.headers['access-control-allow-methods']||''),JSON.stringify({origin:c1.headers['access-control-allow-origin'],methods:c1.headers['access-control-allow-methods']}));
    const c2=await preflight('/api/phi/profile'); rec('phi预检204',c2.status===204,'status='+c2.status);
    const c3=await preflight('/api/temp8/history'); rec('temp8预检204',c3.status===204,'status='+c3.status);
    const c4=await preflight('/api/model/diagnose'); rec('diagnose预检204(不退化)',c4.status===204,'status='+c4.status);
    // 业务鉴权不退化：无 token 的 consent POST 仍 401
    const noTok=await rawReq('POST','/api/fhes/consent?customer_key=x',{'Content-Type':'application/json'});
    rec('无token consent POST仍401(鉴权不退化)',noTok.status===401,'status='+noTok.status);
    // health 不退化
    const h=await rawReq('GET','/api/health',{}); rec('health 200不退化',h.status===200&&/fhes-sync-bridge/.test(h.body),'status='+h.status);
  }
  console.log('RESULT PASS='+pass+' FAIL='+fail+(MUT?' [MUTANT MODE]':''));
  rch.kill('SIGTERM');mock.close();process.exit(fail?1:0);
})().catch(e=>{console.log('FATAL',e.stack||e);process.exit(2)});
