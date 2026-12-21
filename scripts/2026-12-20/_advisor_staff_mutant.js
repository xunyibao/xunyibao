'use strict';
/* 变异测试：证明工号授权验收断言非假绿
 * 对 server.js 注入 4 种变异，逐一验证 _advisor_staff_verify 的关键断言会被破坏。
 * 用 REPLACE_SRC 环境变量指向变异后的 server.js 副本，复用同一验收脚本判定。
 */
const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js';
const WORK=path.join(ROOT,'_advisor_staff_mutant_work');
const base=fs.readFileSync(SRC,'utf8');
const mutants=[
  {name:'M1-注掉工号解析(直接返回原值)',
   from:'if (s === \'self\' || s === \'me\' || !/^[A-Z0-9]{6}$/.test(s)) return { to: s };',
   to:'return { to: s };'},
  {name:'M2-注掉白名单校验',
   from:'if (ADVISOR_UID_ALLOWLIST && ADVISOR_UID_ALLOWLIST.indexOf(String(uid)) < 0) {',
   to:'if (false) {'},
  {name:'M3-落库用原工号而非UID(POST处to不替换)',
   from:'          var v = __p3ConsentBody(body, false);\r\n          if (v.err) { send(res, 400, { ok: 0, err: v.err }); resolve(); return; }\r\n          var to = v.to;\r\n          if (to === \'self\' || to === \'me\') to = String(ck);\r\n          var _rr = await __p3ResolveAdvisorCode(to, ck);\r\n          if (_rr.err) { send(res, _rr.status || 400, { ok: 0, err: _rr.err }); resolve(); return; }\r\n          to = _rr.to;',
   to:'          var v = __p3ConsentBody(body, false);\r\n          if (v.err) { send(res, 400, { ok: 0, err: v.err }); resolve(); return; }\r\n          var to = v.to;\r\n          if (to === \'self\' || to === \'me\') to = String(ck);\r\n          var _rr = await __p3ResolveAdvisorCode(to, ck);\r\n          if (_rr.err) { send(res, _rr.status || 400, { ok: 0, err: _rr.err }); resolve(); return; }\r\n          void _rr;'},
  {name:'M4-坏码不拒绝(空数组放行用code自身当UID)',
   from:'if (rows.length === 0) { __p3Audit(\'advisor_code_invalid\', ck, ck, { code_hash: __p3Hash(s) }); return { err: \'invalid_advisor_code\', status: 400 }; }',
   to:'if (rows.length === 0) return { to: s };'},
];
function safeRm(d){try{fs.rmSync(d,{recursive:true,force:true})}catch(e){}}
(async()=>{
  safeRm(WORK);fs.mkdirSync(WORK,{recursive:true});
  let caught=0;
  for(let i=0;i<mutants.length;i++){
    const m=mutants[i];
    const cnt=base.split(m.from).length-1;
    if(cnt!==1){console.log(m.name,'ANCHOR_COUNT='+cnt+' (skip)');continue}
    const mutated=base.replace(m.from,m.to);
    const d=path.join(WORK,'m'+i);fs.mkdirSync(d,{recursive:true});
    ['phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const sp=path.join(path.dirname(SRC),f);if(fs.existsSync(sp))fs.copyFileSync(sp,path.join(d,f))});
    fs.mkdirSync(path.join(d,'public'),{recursive:true});
    fs.writeFileSync(path.join(d,'server.js'),mutated,'utf8');
    console.log('\n===== '+m.name+' =====');
    const r=await new Promise(res=>{
      const env=Object.assign({},process.env,{RELAY_SRC_OVERRIDE:d});
      const p2=spawn(process.execPath,['_advisor_staff_verify.js'],{cwd:ROOT,env,stdio:['ignore','pipe','pipe']});
      let out='';p2.stdout.on('data',x=>out+=x);p2.stderr.on('data',x=>out+=x);
      p2.on('close',code=>res({code,out}));
    });
    const failLine=(r.out.match(/^PASS=\d+ FAIL=\d+/m)||[])[0]||'NO_RESULT';
    const failN=Number((failLine.match(/FAIL=(\d+)/)||[])[1]||0);
    const wasCaught=r.code!==0&&failN>0;
    if(wasCaught)caught++;
    console.log('VERIFY_EXIT='+r.code+' '+failLine+' => '+(wasCaught?'CAUGHT ✓':'NOT CAUGHT ✗'));
  }
  console.log('\n===== MUTANT RESULT =====');
  console.log('CAUGHT='+caught+'/'+mutants.length);
  // 确认真源已还原
  const now=fs.readFileSync(SRC,'utf8');
  console.log('SOURCE_UNTOUCHED='+(now===base));
  process.exit(caught===mutants.length&&now===base?0:1);
})().catch(e=>{console.log('FATAL',e.stack||e);fs.writeFileSync(SRC,base,'utf8');process.exit(2)});
