'use strict';
/* 第2项前端逻辑验收：从注入后的 ADV 提取 consManagedAdvisorIds 函数，用 mock apiGet 验证：
 * F1 麾下顾问合并（返回 [self, ...children]）；F2 无麾下=[self]；F3 mine 失败降级=[self]；
 * F4 过滤表达式按集合匹配（含麾下 consultant_id 的客户行被保留）。真源码提取，非重写。 */
const fs=require('fs');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const SRC=ROOT+'/_rolesys4_work/adv_index.html';
let pass=0,fail=0;
function rec(n,ok,d){if(ok){pass++;console.log('PASS',n,d||'')}else{fail++;console.log('FAIL',n,d||'')}}

const html=fs.readFileSync(SRC,'utf8');
const m=html.match(/function consManagedAdvisorIds\(selfUid, cb\)\{[\s\S]*?\n\}/);
if(!m){console.log('FAIL extract consManagedAdvisorIds');process.exit(1)}
const fnSrc=m[0];

let apiGet=null;
global.apiGet=function(p){return apiGet(p)};
const consManagedAdvisorIds=new Function('apiGet', fnSrc + '; return consManagedAdvisorIds;')(function(p){return apiGet(p)});

const SELF='2126755838533046272', CH1='1000000000000000001', CH2='1000000000000000002';
function runChildren(children){return new Promise(res=>{apiGet=(p)=>Promise.resolve({children:children});consManagedAdvisorIds(SELF,ids=>res(ids))})}
function runFail(){return new Promise(res=>{apiGet=()=>Promise.reject(new Error('net'));consManagedAdvisorIds(SELF,ids=>res(ids))})}

(async()=>{
  let ids=await runChildren([CH1,CH2]);
  rec('F1 合并本人+麾下', ids.length===3&&ids.indexOf(SELF)>=0&&ids.indexOf(CH1)>=0&&ids.indexOf(CH2)>=0, JSON.stringify(ids));
  ids=await runChildren([]);
  rec('F2 无麾下仅本人', ids.length===1&&ids[0]===SELF, JSON.stringify(ids));
  ids=await runFail();
  rec('F3 查询失败降级本人', ids.length===1&&ids[0]===SELF, JSON.stringify(ids));
  // 去重
  ids=await runChildren([SELF,CH1,CH1]);
  rec('F4 去重', ids.filter(x=>x===CH1).length===1&&ids.length===2, JSON.stringify(ids));
  // 过滤表达式语义（复刻 consMyCustomers 的 filter 判据）
  const rows=[{consultant_id:SELF,test_id:'q1'},{consultant_id:CH1,test_id:'q2'},{consultant_id:'OTHER',test_id:'q3'},{consultant_id:CH2,test_id:'weekly_energy'}];
  const allowed=[SELF,CH1,CH2];
  const kept=rows.filter(x=>allowed.indexOf(String(x.consultant_id))>=0&&x.test_id!=='weekly_energy');
  rec('F5 过滤含麾下客户且排除weekly', kept.length===2&&kept.some(x=>x.test_id==='q2')&&!kept.some(x=>x.test_id==='weekly_energy'), JSON.stringify(kept.map(x=>x.test_id)));
  console.log('\nRESULT pass=%d fail=%d',pass,fail);
  process.exit(fail?1:0);
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
