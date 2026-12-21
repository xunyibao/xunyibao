'use strict';
/* 变异测试：分别把 A1(grant)/A2(revoke) 回退到改前形态，写临时副本（真源零动），
 * 以 FILE_OVERRIDE 指向副本跑 _consent_query_fix_verify.js 的 MODE=mutant，
 * 断言 query 缺 ck 被捕获；M 副本须写 CLI 同目录避免题库相对资源跨目录失效。 */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const src=fs.readFileSync(CLI);
const beforeMd5=require('crypto').createHash('md5').update(src).digest('hex');

const MUT=[
  { name:'M1 grant 回退(query无ck)', target:'grant',
    old:Buffer.from("return post('/api/fhes/consent?customer_key='+encodeURIComponent(body.customer_key),body);"),
    neu:Buffer.from("return post('/api/fhes/consent',body);") },
  { name:'M2 revoke 回退(query无ck)', target:'revoke',
    old:Buffer.from("var b=Object.assign({},opt||{},{customer_key:(opt&&opt.customer_key)||uid()}); return post('/api/fhes/consent/revoke?customer_key='+encodeURIComponent(b.customer_key),b);"),
    neu:Buffer.from("return post('/api/fhes/consent/revoke',Object.assign({},opt||{},{customer_key:(opt&&opt.customer_key)||uid()}));") },
];
let caught=0;
MUT.forEach((m,i)=>{
  if(src.toString('utf8').split(m.old.toString('utf8')).length-1!==1){ console.log('M'+i,'ANCHOR_NOT_UNIQUE'); return; }
  const mut=Buffer.from(src); const si=mut.indexOf(m.old); mut.write(m.old.toString('utf8').length>0?'':''); // noop keep type
  const out=Buffer.concat([mut.slice(0,si),m.neu,mut.slice(si+m.old.length)]);
  const dst=path.join(path.dirname(CLI),`_consent_mut_M${i+1}.html`);
  fs.writeFileSync(dst,out);
  console.log('\n=== '+m.name+' -> '+dst+' ===');
  try{
    const r=execFileSync(process.execPath,[ROOT+'/_consent_query_fix_verify.js'],{
      env:Object.assign({},process.env,{FILE_OVERRIDE:dst,MODE:'mutant',MUT_TARGET:m.target,PORT:String(9501+i)}),
      encoding:'utf8',stdio:'pipe'
    });
    console.log(r.split('\n').filter(x=>/PASS|FAIL|RESULT/.test(x)).join('\n'));
    const ok=/PASS M 变异被捕获/.test(r) && /FAIL=0/.test(r);
    if(ok){caught++;console.log('M'+(i+1)+' CAUGHT');}else console.log('M'+(i+1)+' NOT_CAUGHT');
  }catch(e){
    const r=(e.stdout||'')+(e.stderr||'');
    console.log(r.split('\n').filter(x=>/PASS|FAIL|RESULT|FATAL/.test(x)).join('\n'));
    if(/PASS M 变异被捕获/.test(r) && /FAIL=0/.test(r)){caught++;console.log('M'+(i+1)+' CAUGHT');}else console.log('M'+(i+1)+' NOT_CAUGHT');
  }
  fs.unlinkSync(dst);
});
const afterMd5=require('crypto').createHash('md5').update(fs.readFileSync(CLI)).digest('hex');
console.log('\n=== RESULT caught '+caught+'/'+MUT.length+' SOURCE_UNTOUCHED='+(beforeMd5===afterMd5)+' ===');
process.exit(caught===MUT.length && beforeMd5===afterMd5 ? 0 : 1);
