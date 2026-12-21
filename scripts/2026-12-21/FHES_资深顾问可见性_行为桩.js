/* roster 分级鉴权行为桩：admin 全量 / senior 仅归属名下 / 匿名普通顾问 403 / 云端降级兜底 */
const fs = require("fs");
const SRC = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js";
const src = fs.readFileSync(SRC, "utf8");
const s = src.indexOf("// ===== __FHES_ADVISOR_ROSTER_V1__ + __FHES_SENIOR_SCOPE_V1__");
const e = src.indexOf("  if (method === 'POST' && url === '/api/assess/clear') {", s);
if (s < 0 || e < 0) throw new Error("roster block not found");
let body = src.slice(s, e);
if (process.env.MUT_FROM) {
  if (body.indexOf(process.env.MUT_FROM) < 0) throw new Error("MUT_FROM not found");
  body = body.replace(process.env.MUT_FROM, process.env.MUT_TO);
}

const PROFILES = JSON.stringify([
  {id:"2126021601588674560",role:"consultant",consultant_code:"212602",phone:"18875926867"},
  {id:"2126755838533046272",role:"consultant",consultant_code:"212675",phone:"18875926867"}
]);

let P=0,F=0;
function ok(c,m){if(c){P++}else{F++;console.error("FAIL:",m)}}
async function run(cfg){
  const {adminOk, rolesSub, parentRows, profilesOk=true, token="tok_x", sub="SENIOR_SUB", verifyOk=true} = cfg;
  let sent=null;
  const send=(res,code,j)=>{sent={code,j}};
  const adminGate=async()=>adminOk?{ok:true,sub:"ADMIN_SUB",token}:{ok:false,sub:"",token:""};
  const clientJwtFromReq=()=>token;
  const verifyUserSession=async()=>verifyOk;
  const decodeJwtSub=()=>sub;
  const encodeURIComponentG=encodeURIComponent;
  const w3CloudReq=async(q)=>{
    if(q.indexOf("user_roles")===0)return{ok:true,text:JSON.stringify(rolesSub||[])};
    if(q.indexOf("profiles")===0)return{ok:profilesOk,text:profilesOk?PROFILES:"err"};
    return{ok:false,text:""};
  };
  const DB={consultant_accounts:{}, advisor_of:{
      "C1":{advisor:"2126021601588674560"},"C2":{advisor:"2126755838533046272"},"C3":{advisor:"2126755838533046272"}
    }, consultant_parent:parentRows||{}};
  const ADVISOR_UID_ALLOWLIST=["2126021601588674560","2126755838533046272"];
  const req={headers:{}};
  const fn=new Function("req","res","send","adminGate","clientJwtFromReq","verifyUserSession","decodeJwtSub","encodeURIComponent",
    "w3CloudReq","DB","ADVISOR_UID_ALLOWLIST","method","url",
    "return (async()=>{"+body+"})()");
  await fn(req,{},send,adminGate,clientJwtFromReq,verifyUserSession,decodeJwtSub,encodeURIComponentG,w3CloudReq,DB,ADVISOR_UID_ALLOWLIST,"GET","/api/advisor/roster");
  return sent;
}
(async()=>{
  // 1) admin 全量
  let r=await run({adminOk:true});
  ok(r&&r.code===200,"admin 200"); ok(r.j.scope==="all","admin scope=all");
  ok(r.j.count===2,"admin count=2 got "+(r.j&&r.j.count));
  ok(r.j.advisors.find(a=>a.code==="212675").boundClients===2,"boundClients 212675=2");
  ok(r.j.advisors.every(a=>a.whitelisted===true),"whitelisted all");
  // 2) senior 归属：只把 212602 归属给 SENIOR_SUB
  r=await run({adminOk:false,rolesSub:[{user_id:"SENIOR_SUB",role:"senior",status:"active"}],
    parentRows:{"2126021601588674560":{child_uid:"2126021601588674560",parent_uid:"SENIOR_SUB"}}});
  ok(r&&r.code===200,"senior 200"); ok(r.j.scope==="managed","senior scope=managed");
  ok(r.j.count===1&&r.j.advisors[0].code==="212602","senior only 212602 got "+JSON.stringify(r.j.advisors));
  // 3) senior 兜底：user_roles 空，但 consultant_parent 有 parent_uid=SENIOR_SUB
  r=await run({adminOk:false,rolesSub:[],parentRows:{"2126755838533046272":{child_uid:"2126755838533046272",parent_uid:"SENIOR_SUB"}}});
  ok(r&&r.code===200,"senior fallback 200"); ok(r.j.count===1&&r.j.advisors[0].code==="212675","senior fallback only 212675");
  // 4) 匿名：无 token
  r=await run({adminOk:false,token:""});
  ok(r&&r.code===403,"no token 403");
  // 5) 有效会话但无 senior 角色无归属（普通顾问）
  r=await run({adminOk:false,rolesSub:[{user_id:"SENIOR_SUB",role:"consultant",status:"active"}],parentRows:{}});
  ok(r&&r.code===403,"consultant 403");
  // 6) 会话失效
  r=await run({adminOk:false,verifyOk:false,rolesSub:[{user_id:"SENIOR_SUB",role:"senior",status:"active"}],parentRows:{}});
  ok(r&&r.code===403,"verify fail 403");
  // 7) 云端降级：profiles 失败但 senior 有归属 → 本地兜底仍返回归属顾问
  r=await run({adminOk:false,rolesSub:[{user_id:"SENIOR_SUB",role:"senior"}],profilesOk:false,
    parentRows:{"2126021601588674560":{parent_uid:"SENIOR_SUB"}}});
  // 注：profiles 失败时 _advMap 为空（本地 consultant_accounts 也空），故 count=0，degraded=true
  ok(r&&r.code===200,"degraded 200"); ok(r.j.degraded===true&&r.j.count===0,"degraded flag+empty");
  console.log("BEHAVIOR RESULT PASS="+P+" FAIL="+F);
  process.exit(F?1:0);
})().catch(e=>{console.error("THROW",e);process.exit(3)});
