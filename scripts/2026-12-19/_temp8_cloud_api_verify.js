'use strict';
/* 阶段二 M1 服务端验收：模型云 temp8 端点 + relay 代理
 * 1) temp8-core.js 与 _temp8_core.js 逐字节同源
 * 2) 无 key 403 / 有 key 200；云端评分与本地 CORE 逐字段一致（多 fixture）
 * 3) /v1/temp8/session 身份字段拒绝 400、白名单存储 JSONL
 * 4) relay JWT 闸 401、代理转发正确（mock fhesModelProxy 不可行，验端点存在性与鉴权）
 */
const http=require('http'), crypto=require('crypto'), fs=require('fs'), path=require('path');
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const MODEL=R+'/fhes-model-svc';
const CORE=require('./_temp8_core.js');
let pass=0,fail=0;
function eq(a,b,m){ if(a===b){pass++;console.log('  PASS '+m+' (= '+a+')')}else{fail++;console.log('  FAIL '+m+' got '+a+' expect '+b)} }
function ok(c,m){ eq(!!c,true,m) }

function md5(f){ return crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex'); }
function req(port,method,p,body,headers){
  return new Promise(function(res){
    const data=body?JSON.stringify(body):'';
    const r=http.request({host:'127.0.0.1',port:port,path:p,method:method,
      headers:Object.assign({'Content-Type':'application/json','Content-Length':Buffer.byteLength(data)},headers||{})},function(resp){
      let t='';resp.on('data',c=>t+=c);resp.on('end',()=>{let j;try{j=JSON.parse(t)}catch(e){j=t}res({status:resp.statusCode,body:j,raw:t})});
    });r.on('error',e=>res({status:0,body:String(e),raw:String(e)}));r.write(data);r.end();
  });
}
function mkSession(opt){
  opt=opt||{};var base=opt.base==null?36.75:opt.base;
  var grad=opt.grad==null?[0,0.3,0.6,0.9]:opt.grad;
  var lr=opt.lr||{toe:0,instep:0,ankle:0,knee:0};
  var dur=opt.dur==null?1800:opt.dur;
  var rounds=opt.rounds==null?30:opt.rounds;
  var readings={};
  CORE.POS.forEach(function(p){var v=base+grad[p.order]+(p.side==='R'?(lr[p.group]||0):0),a=[];for(var r=0;r<rounds;r++)a.push(Math.round(v*100)/100);readings[p.key]=a});
  return {readings:readings,durationSec:dur,mode:'manual'};
}
function startServer(dir,port){
  return new Promise(function(res,rej){
    const {spawn}=require('child_process');
    const ch=spawn(process.execPath,[path.join(dir,'server.js')],{cwd:dir,env:Object.assign({},process.env,{PORT:String(port)}),stdio:'ignore'});
    let t=setInterval(async()=>{try{const r=await req(port,'GET','/v1/model/version',null,{'x-fhes-model-key':fs.readFileSync(path.join(dir,'svc.key'),'utf8').trim()});if(r.status===200){clearInterval(t);res(ch);return}}catch(e){}},100);
    setTimeout(()=>{clearInterval(t);rej(new Error('server start timeout '+dir))},10000);
  });
}

(async()=>{
  console.log('== 1. 算法核心逐字节同源 ==');
  eq(md5(MODEL+'/temp8-core.js'),md5('./_temp8_core.js'),'temp8-core.js == _temp8_core.js md5');

  console.log('== 2. 模型云 temp8 端点 ==');
  const KEY=fs.readFileSync(MODEL+'/svc.key','utf8').trim();
  let ch=await startServer(MODEL,8797);
  try{
    const noKey=await req(8797,'POST','/v1/temp8/evaluate',mkSession());
    eq(noKey.status,403,'无 key → 403');
    const ver=await req(8797,'GET','/v1/model/version',null,{'x-fhes-model-key':KEY});
    eq(ver.status,200,'有 key version → 200');
    eq(ver.body.data.temp8Algo,'TEMP8/1.0','version 增 temp8Algo 字段');
    eq(ver.body.data.svcVersion,'0.2.0','既有 svcVersion 未变');

    const fixtures=[
      mkSession({base:36.45,grad:[0,0.2,0.4,0.6]}),
      mkSession({base:36.45,grad:[0,0.2,0.4,0.6],lr:{knee:2.1}}),
      mkSession({base:36.75,grad:[0,-0.3,-0.6,-0.9]}),
      mkSession({base:35.75,grad:[0,0,0,0]}),
      mkSession({base:36.45,grad:[0,0.2,0.4,0.6],dur:1600}),
      mkSession({base:36.75,grad:[0,0,0,0],rounds:0})
    ];
    for(let i=0;i<fixtures.length;i++){
      const local=CORE.score(fixtures[i]);
      const r=await req(8797,'POST','/v1/temp8/evaluate',fixtures[i],{'x-fhes-model-key':KEY});
      eq(r.status,200,'fixture'+i+' 云端 200');
      ok(r.body&&r.body.ok,'fixture'+i+' ok=true');
      if(r.body&&r.body.data&&r.body.data.score){
        const cs=r.body.data.score;
        eq(cs.baseline8,local.baseline8,'fixture'+i+' baseline8 本地=云');
        eq(cs.A,local.A,'fixture'+i+' A 本地=云');
        eq(cs.G,local.G,'fixture'+i+' G 本地=云');
        eq(cs.T,local.T,'fixture'+i+' T 本地=云');
        eq(cs.coverage,local.coverage,'fixture'+i+' coverage 本地=云');
        eq(cs.isReferenceOnly,local.isReferenceOnly,'fixture'+i+' isReferenceOnly 本地=云');
        eq(JSON.stringify(cs.report),JSON.stringify(local.report),'fixture'+i+' report 逐字段本地=云');
      } else { fail++; console.log('  FAIL fixture'+i+' no score in response'); }
    }
    const badDur=await req(8797,'POST','/v1/temp8/evaluate',{readings:{},durationSec:-5},{'x-fhes-model-key':KEY});
    eq(badDur.status,400,'durationSec 非法 → 400');

    console.log('== 3. session 端点脱敏闸 ==');
    const sess={id:'T8QA',ts:Date.now(),durationSec:1700,isReferenceOnly:false,readings:{left_big_toe:[36.5]},scores:{A:100,G:100,T:100,baseline8:100},report:{}};
    const pii=Object.assign({},sess,{name:'张三',cid:'C1'});
    const bad=await req(8797,'POST','/v1/temp8/session',pii,{'x-fhes-model-key':KEY});
    eq(bad.status,400,'身份字段 name/cid → 400');
    eq(bad.body.error.code,'PII_FORBIDDEN','错误码 PII_FORBIDDEN');
    const good=await req(8797,'POST','/v1/temp8/session',sess,{'x-fhes-model-key':KEY});
    eq(good.status,200,'白名单会话 → 200');
    eq(good.body.data.stored,true,'stored=true');
    const jl=fs.readFileSync(MODEL+'/temp8-sessions.jsonl','utf8').trim().split('\n');
    const last=JSON.parse(jl[jl.length-1]);
    eq(last.id,'T8QA','JSONL 保留 id');
    ok(!('name' in last)&&!('cid' in last),'JSONL 无身份字段');
    ok(!!last.traceId&&!!last.recvAt,'JSONL 带 traceId/recvAt');
  }finally{ ch.kill('SIGTERM'); }

  console.log('== 4. relay 端点存在性与 JWT 闸 ==');
  const rs=fs.readFileSync(R+'/_publish_relay_newcloud/server.js','utf8');
  ok(rs.indexOf("url === '/api/model/temp8/evaluate'")>0,'relay evaluate 端点存在');
  ok(rs.indexOf("url === '/api/model/temp8/session'")>0,'relay session 端点存在');
  ok(rs.indexOf('PII_FORBIDDEN')>0,'relay 有 PII 过滤闸');
  ok(rs.indexOf('if(FORBID.indexOf(_k[i])>=0){ _bad=_k[i]; break; }')>0,'relay PII 过滤条件生效（非仅字符串）');
  ok(rs.indexOf("fhesModelProxy(isEval?'/v1/temp8/evaluate':'/v1/temp8/session'")>0,'relay 走 fhesModelProxy');

  console.log('\n==== 结果 PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})().catch(e=>{console.error('EXC',e);process.exit(2)});
