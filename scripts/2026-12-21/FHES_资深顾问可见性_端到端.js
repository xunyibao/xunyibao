/* 真 HTTP 端到端：起真实 node http server 加载注入后的 roster handler，用真实 HTTP 请求驱动三态鉴权 */
const http = require("http");
const fs = require("fs");
const SRC = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js";
const src = fs.readFileSync(SRC, "utf8");
const s = src.indexOf("// ===== __FHES_ADVISOR_ROSTER_V1__ + __FHES_SENIOR_SCOPE_V1__");
const e = src.indexOf("  if (method === 'POST' && url === '/api/assess/clear') {", s);
const rosterBody = src.slice(s + src.slice(s, e).indexOf("\n") + 1, e); // 去掉首行注释

const PROFILES = JSON.stringify([
  {id:"2126021601588674560",role:"consultant",consultant_code:"212602",phone:"18875926867"},
  {id:"2126755838533046272",role:"consultant",consultant_code:"212675",phone:"18875926867"}
]);
const DB = {
  consultant_accounts:{},
  advisor_of:{"C1":{advisor:"2126021601588674560"},"C2":{advisor:"2126755838533046272"}},
  consultant_parent:{"2126755838533046272":{child_uid:"2126755838533046272",parent_uid:"SENIOR_SUB"}}
};
const ADVISOR_UID_ALLOWLIST=["2126021601588674560","2126755838533046272"];

function scenario(role){
  const adminOk = role==="admin";
  const token = role==="anon" ? "" : "tok";
  const sub = role==="senior" ? "SENIOR_SUB" : (role==="admin" ? "ADMIN_SUB" : "CONS_SUB");
  const roles = role==="senior" ? [{user_id:"SENIOR_SUB",role:"senior",status:"active"}]
              : role==="consultant" ? [{user_id:"CONS_SUB",role:"consultant",status:"active"}] : [];
  const adminGate=async()=>adminOk?{ok:true,sub,token}:{ok:false,sub:"",token:""};
  const clientJwtFromReq=()=>token;
  const verifyUserSession=async()=>token!=="";
  const decodeJwtSub=()=>sub;
  const w3CloudReq=async(q)=>{
    if(q.indexOf("user_roles")===0)return{ok:true,text:JSON.stringify(roles)};
    if(q.indexOf("profiles")===0)return{ok:true,text:PROFILES};
    return{ok:false,text:""};
  };
  return {adminGate,clientJwtFromReq,verifyUserSession,decodeJwtSub,w3CloudReq};
}

const handlerBody = `
  const method = req.method, url = (req.url||'').split('?')[0];
  const send=(res,code,j)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(j))};
  const res={};
  ${rosterBody}
  if(!res.written && !sent){res.writeHead(404);res.end('no route')}
`;
// 上面 res 与 send 组合复杂，改用直接构造 send 写真实响应
function makeHandler(role){
  const sc = scenario(role);
  return async (req,res)=>{
    const method=req.method, url=(req.url||"").split("?")[0];
    let responded=false;
    const send=(r,code,j)=>{responded=true;res.writeHead(code,{"Content-Type":"application/json"});res.end(JSON.stringify(j))};
    const fn=new Function("req","res","send","adminGate","clientJwtFromReq","verifyUserSession","decodeJwtSub","encodeURIComponent",
      "w3CloudReq","DB","ADVISOR_UID_ALLOWLIST","method","url",
      "return (async()=>{"+rosterBody+"})()");
    try{
      await fn(req,res,send,sc.adminGate,sc.clientJwtFromReq,sc.verifyUserSession,sc.decodeJwtSub,encodeURIComponent,sc.w3CloudReq,DB,ADVISOR_UID_ALLOWLIST,method,url);
    }catch(err){if(!responded){res.writeHead(500);res.end(String(err))}}
    if(!responded){res.writeHead(404);res.end("no route")}
  };
}

function request(port,path,method="GET"){
  return new Promise((resolve,reject)=>{
    const req=http.request({host:"127.0.0.1",port,path,method},res=>{
      let d="";res.on("data",c=>d+=c);res.on("end",()=>{
        let j=null;try{j=JSON.parse(d)}catch(e){}
        resolve({status:res.statusCode,body:j,raw:d});
      });
    });
    req.on("error",reject);req.end();
  });
}

(async()=>{
  let P=0,F=0;const ok=(c,m)=>{if(c){P++}else{F++;console.error("FAIL:",m)}};
  for(const role of ["admin","senior","consultant","anon"]){
    const server=http.createServer(makeHandler(role));
    await new Promise(r=>server.listen(0,"127.0.0.1",r));
    const port=server.address().port;
    const r=await request(port,"/api/advisor/roster");
    if(role==="admin"){
      ok(r.status===200,"admin 200");ok(r.body.scope==="all","admin all");
      ok(r.body.count===2,"admin count 2 got "+(r.body&&r.body.count));
    }else if(role==="senior"){
      ok(r.status===200,"senior 200");ok(r.body.scope==="managed","senior managed");
      ok(r.body.count===1&&r.body.advisors[0].code==="212675","senior only 212675 got "+JSON.stringify(r.body.advisors));
    }else{
      ok(r.status===403,role+" 403 got "+r.status);
    }
    await new Promise(r=>server.close(r));
  }
  console.log("E2E RESULT PASS="+P+" FAIL="+F);
  process.exit(F?1:0);
})().catch(e=>{console.error("THROW",e);process.exit(3)});
