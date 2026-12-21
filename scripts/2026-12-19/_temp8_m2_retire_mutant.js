'use strict';
/* M2 退役变异测试：证明专项断言非假绿。对两端注入块副本做定点破坏，_temp8_m2_retire_verify.js 必须 FAIL。 */
const fs=require('fs'),cp=require('child_process'),crypto=require('crypto');
const B='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const P={'CLI':R+'/_publish_relay_oldcloud_export/index.html','ADV':R+'/_publish_relay_newcloud/public/index.html'};
const SID={'CLI':'fhesTemp8CliBlock','ADV':'fhesTemp8AdvBlock'};
let pass=0,fail=0;
function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
function md5(f){return crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex')}
const BAK={};
function backup(){for(const s of ['CLI','ADV'])BAK[s]=fs.readFileSync(P[s]);}
function restore(){for(const s of ['CLI','ADV'])fs.writeFileSync(P[s],BAK[s]);}
function mutate(side,oldText,newText){
  const p=P[side];let s=fs.readFileSync(p,'utf8');
  const tag='<script id="'+SID[side]+'">';const i=s.indexOf(tag)+tag.length;const j=s.indexOf('</script>',i);
  const blk=s.slice(i,j);
  if(blk.indexOf(oldText)<0)return false;
  const nb=blk.replace(oldText,newText);
  fs.writeFileSync(p,s.slice(0,i)+nb+s.slice(j),'utf8');
  return true;
}
function runVerify(expectFailText){
  let out='';
  try{out=cp.execSync('node "'+B+'/_temp8_m2_retire_verify.js"',{encoding:'utf8',stdio:['ignore','pipe','pipe']})}
  catch(e){out=(e.stdout||'')+(e.stderr||'')}
  var m=out.match(/结果 PASS=\d+ FAIL=(\d+)/);
  var nFail=m?Number(m[1]):-1;
  var lines=out.split('\n').filter(function(l){return l.trim().indexOf('FAIL ')===0}).slice(0,2).join(' | ');
  return {fail:nFail>0, sample:'FAILcount='+nFail+' ; '+lines};
}
(async()=>{
  backup();
  try{
    // M1：退役桩注掉（本地算分可返回分）→ 本地算分退役断言应失败
    restore();
    let ok=mutate('CLI','score:retiredScore,sessions:sessLoad','score:function(){return {blocked:false,baseline8:77,report:{anomalies:[]}}},sessions:sessLoad');
    if(!ok){rec('M1 退役桩锚点存在',false,'anchor missing')}else{let r=runVerify();rec('M1 退役桩注掉→专项断言FAIL',r.fail,r.sample)}
    // M2：云失败禁评闸注掉（失败也落库本地分）→ 断网禁评断言应失败
    restore();
    ok=mutate('CLI','if(!score){cloudBlockMsg();showCloudBlocked();state=null;return}','if(!score){score={baseline8:55,A:55,G:55,T:55,coverage:1,isReferenceOnly:false,report:{anomalies:[]}}}');
    if(!ok){rec('M2 禁评闸锚点存在',false,'anchor missing')}else{let r=runVerify();rec('M2 禁评闸注掉→断网断言FAIL',r.fail,r.sample)}
    // M3：云评分调用注掉（evaluate 路径消失）→ 云评分调用断言应失败
    restore();
    ok=mutate('ADV','cloudScore({readings:rds,durationSec:dur,mode:"manual"},function(sc){','void(0);if(false)cloudScore({readings:rds,durationSec:dur,mode:"manual"},function(sc){');
    if(!ok){rec('M3 云评分锚点存在',false,'anchor missing')}else{let r=runVerify();rec('M3 云评分注掉→调用断言FAIL',r.fail,r.sample)}
  }finally{restore()}
  console.log('\n==== 变异结果 PASS='+pass+' FAIL='+fail+' ====');
  const fine=fs.readFileSync(P.CLI);
  console.log('restored CLI md5=',md5(P.CLI),'ADV md5=',md5(P.ADV));
  process.exit(fail?1:0);
})().catch(e=>{restore();console.error(e);process.exit(2)});
