// FHES 顾问管理页 · 服务端 roster 行为桩（抽取真实接口逻辑，桩依赖，验证判绿/降级/权限/统计）
'use strict';
const fs=require('fs');
const SERVER="E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js";
const src=fs.readFileSync(SERVER,'utf8');

// 抽取 roster 接口体
const mark='// ===== __FHES_ADVISOR_ROSTER_V1__';
const s=src.indexOf(mark), e=src.indexOf("  if (method === 'POST' && url === '/api/assess/clear')",s);
let body=src.slice(s,e);
if(s<0||e<0||!/if \(method === 'GET' && url === '\/api\/advisor\/roster'\)/.test(body)){
  console.error('EXTRACT_FAIL');process.exit(2);
}

let PASS=0,FAIL=0;
function ok(c,m){if(c){PASS++}else{FAIL++;console.error('FAIL:',m)}}
function runCase(opts){
  const {adminOk,profiles,db,_advAllowlist}=opts;
  let sent=null;
  const send=(res,code,obj)=>{sent={code,obj}};
  const res={};
  const adminGate=async()=>({ok:adminOk,token:'tok'});
  const w3CloudReq=async()=>profiles;
  const DB=db;
  const ADVISOR_UID_ALLOWLIST=_advAllowlist;
  const method='GET', url='/api/advisor/roster', req={headers:{}};
  const fn=new Function('res','send','adminGate','w3CloudReq','DB','ADVISOR_UID_ALLOWLIST','method','url','req',
    'return (async()=>{'+body+'})()');
  return fn(res,send,adminGate,w3CloudReq,DB,ADVISOR_UID_ALLOWLIST,method,url,req).then(()=>sent);
}

(async()=>{
  // 用例1：admin + 云端2顾问 + 1本地补充 + 绑定统计 + 白名单
  let r=await runCase({
    adminOk:true,
    profiles:{ok:true,text:JSON.stringify([
      {id:'u1',role:'consultant',consultant_code:'212602',phone:'18875926867'},
      {id:'u2',role:'consultant',consultant_code:'212675',phone:'18875926867'}
    ])},
    db:{consultant_accounts:{u3:{uid:'u3',name:'张三',role:'senior',status:'active',phone:'13900000000'}},
        advisor_of:{c1:{advisor:'u1'},c2:{advisor:'u1'},c3:{advisor:'u2'}}},
    _advAllowlist:['u1','u2']
  });
  ok(r&&r.code===200,'1 HTTP200');
  ok(r&&r.obj&&r.obj.ok===1,'1 ok');
  ok(r&&r.obj.count===3,'1 count=3 got '+(r&&r.obj&&r.obj.count));
  ok(r&&r.obj.source==='profiles','1 source profiles');
  ok(r&&r.obj.degraded===false,'1 degraded false');
  const u1=r.obj.advisors.find(a=>a.uid==='u1');
  ok(u1&&u1.code==='212602','1 u1 code');
  ok(u1&&u1.boundClients===2,'1 u1 boundClients=2 got '+(u1&&u1.boundClients));
  ok(u1&&u1.whitelisted===true,'1 u1 whitelisted');
  const u3=r.obj.advisors.find(a=>a.uid==='u3');
  ok(u3&&u3.name==='张三'&&u3.role==='senior','1 u3 local supplement name/role');

  // 用例2：非admin → 403，不泄露
  r=await runCase({adminOk:false,profiles:{ok:true,text:'[]'},db:{},_advAllowlist:[]});
  ok(r&&r.code===403,'2 forbidden 403');
  ok(r&&r.obj&&r.obj.ok===0&&r.obj.err==='forbidden','2 no leak');

  // 用例3：云端失败 → 本地兜底 + degraded
  r=await runCase({adminOk:true,profiles:{ok:false,status:500,text:''},
    db:{consultant_accounts:{u9:{uid:'u9',name:'李四',role:'consultant',status:'active'}},advisor_of:{}},
    _advAllowlist:[]});
  ok(r&&r.code===200,'3 HTTP200 degraded');
  ok(r&&r.obj.source==='local'&&r.obj.degraded===true,'3 degraded source local');
  ok(r&&r.obj.count===1&&r.obj.advisors[0].name==='李四','3 local fallback');

  // 用例4：profiles 返回非JSON → 兜底不崩
  r=await runCase({adminOk:true,profiles:{ok:true,text:'NOT_JSON'},db:{consultant_accounts:{},advisor_of:{}},_advAllowlist:[]});
  ok(r&&r.code===200&&r.obj.source==='local'&&r.obj.degraded===true,'4 bad json fallback');

  // 用例5：whitelisted 正确区分非在册顾问
  r=await runCase({adminOk:true,profiles:{ok:true,text:JSON.stringify([
    {id:'u1',consultant_code:'212602',role:'consultant',phone:'1'},
    {id:'u7',consultant_code:'999999',role:'consultant',phone:'2'}])},
    db:{consultant_accounts:{},advisor_of:{}},_advAllowlist:['u1']});
  ok(r&&r.obj.advisors.find(a=>a.uid==='u7').whitelisted===false,'5 non-whitelist false');
  ok(r&&r.obj.advisors.find(a=>a.uid==='u1').whitelisted===true,'5 whitelist true');

  console.log('RESULT PASS='+PASS+' FAIL='+FAIL);
  process.exit(FAIL?1:0);
})().catch(e=>{console.error('THROW',e);process.exit(3)});
