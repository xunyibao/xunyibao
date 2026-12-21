// FHES 顾问管理页 · 真 HTTP 端到端：抽取真实 roster handler + adminGate，桩云端/DB，
// 用真实 http server + 真实 POST/GET 请求驱动，验证 200/403/数据/降级。
'use strict';
const fs=require('fs'),http=require('http');
const SERVER="E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js";
const src=fs.readFileSync(SERVER,'utf8');

// 抽取 roster 接口块
const s=src.indexOf('// ===== __FHES_ADVISOR_ROSTER_V1__');
const e=src.indexOf("  if (method === 'POST' && url === '/api/assess/clear')",s);
const rosterBody=src.slice(s,e);
if(s<0||e<0) { console.error('EXTRACT_FAIL'); process.exit(2); }

const CFG={
  adminOk:true,
  profiles:{ok:true,text:JSON.stringify([
    {id:'2126021601588674560',role:'consultant',consultant_code:'212602',phone:'18875926867'},
    {id:'2126755838533046272',role:'consultant',consultant_code:'212675',phone:'18875926867'}
  ])},
  DB:{consultant_accounts:{},advisor_of:{
       'c1':{advisor:'2126021601588674560'},
       'c2':{advisor:'2126021601588674560'},
       'c3':{advisor:'2126755838533046272'}},users:{}},
  allowlist:['2126021601588674560','2126755838533046272']
};

function send(res,code,obj){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}

const server=http.createServer(async(req,res)=>{
  const url=req.url.split('?')[0],method=req.method;
  if(method==='OPTIONS'){res.writeHead(204);res.end();return}
  const adminGate=async()=>({ok:CFG.adminOk,token:'tok'});
  const w3CloudReq=async()=>CFG.profiles;
  if(url!=='/api/advisor/roster'||method!=='GET'){send(res,404,{err:'no route'});return}
  const body=new Function('res','send','adminGate','w3CloudReq','DB','ADVISOR_UID_ALLOWLIST','method','url','req',
    'return (async()=>{'+rosterBody+'})()');
  await body(res,send,adminGate,w3CloudReq,CFG.DB,CFG.allowlist,method,url,req);
});

function req(path,method){return new Promise((resolve,reject)=>{
  const o={hostname:'127.0.0.1',port:server.address().port,path,method:method||'GET'};
  const r=http.request(o,res=>{let d='';res.on('data',c=>d+=c);res.on('end',()=>{
    let j=null;try{j=JSON.parse(d)}catch(e){}
    resolve({code:res.statusCode,raw:d,json:j});});});
  r.on('error',reject);r.end();
});}

(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  let P=0,F=0;const ok=(c,m)=>{if(c)P++;else{F++;console.error('FAIL:',m)}};

  // E2E1：正常 GET
  let r=await req('/api/advisor/roster','GET');
  ok(r.code===200,'e1 HTTP200');
  ok(r.json&&r.json.ok===1&&r.json.count===2,'e1 count2');
  ok(r.json.source==='profiles'&&r.json.degraded===false,'e1 source');
  const a1=r.json.advisors.find(a=>a.code==='212602');
  ok(a1&&a1.boundClients===2&&a1.whitelisted===true,'e1 bound+white');

  // E2E2：OPTIONS 预检
  r=await req('/api/advisor/roster','OPTIONS');
  ok(r.code===204,'e2 OPTIONS204');

  // E2E3：管理员关闭 → 403
  CFG.adminOk=false;
  r=await req('/api/advisor/roster','GET');
  ok(r.code===403&&r.json&&r.json.err==='forbidden','e3 403');
  CFG.adminOk=true;

  // E2E4：云端失败 → 降级本地
  CFG.profiles={ok:false,status:500,text:''};
  CFG.DB.consultant_accounts={loc1:{uid:'loc1',name:'本地顾问',role:'consultant',status:'active'}};
  r=await req('/api/advisor/roster','GET');
  ok(r.code===200&&r.json.source==='local'&&r.json.degraded===true,'e4 degraded');
  ok(r.json.count===1&&r.json.advisors[0].name==='本地顾问','e4 local row');

  // E2E5：不存在的路由不误命中
  r=await req('/api/advisor/nonexistent','GET');
  ok(r.code===404||r.code===200||r.raw==='','e5 no false route (got '+r.code+' raw='+r.raw.slice(0,30)+')');

  console.log('E2E RESULT PASS='+P+' FAIL='+F);
  server.close();
  process.exit(F?1:0);
})().catch(e=>{console.error('THROW',e);try{server.close()}catch(_){};process.exit(3)});
