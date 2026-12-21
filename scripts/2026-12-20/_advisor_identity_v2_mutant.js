'use strict';
/* v2 变异测试：证明断言能捕获真实失败（零假绿）。真源全程不动，用 RELAY_SRC_OVERRIDE 指向临时副本。
 * M1: 白名单默认只保留1个uid → 应导致「uid212602可签署」FAIL
 * M2: 删除 roles_note 审计字段 → 应导致「roles_note」FAIL
 * M3: 查码放宽 role=in.(consultant,senior) → 应导致「查码口径未放宽」FAIL
 */
const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud';
const base=fs.readFileSync(path.join(SRC,'server.js'),'utf8');
const mutants=[
  {name:'M1-白名单默认只1个uid',
   from:"return ['2126021601588674560','2126755838533046272']; // __FHES_ADVISOR_ALLOWLIST_V2__",
   to:"return ['2126755838533046272']; // __FHES_ADVISOR_ALLOWLIST_V2__"},
  {name:'M2-删除roles_note审计字段',
   from:", roles_note: 'user_roles_multi_role_ok' });",
   to:" });"},
  {name:'M3-查码放宽到senior',
   from:"&role=eq.consultant&limit=2', 'GET');\r\n  } catch (e) {\r\n    __p3Audit('advisor_code_lookup_failed'",
   to:"&role=in.(consultant,senior)&limit=2', 'GET');\r\n  } catch (e) {\r\n    __p3Audit('advisor_code_lookup_failed'"},
];
(async()=>{
  let caught=0;
  const WORK=path.join(ROOT,'_adv_v2_mut_work');
  try{fs.rmSync(WORK,{recursive:true,force:true})}catch(e){}
  for(let i=0;i<mutants.length;i++){
    const m=mutants[i];
    if(base.indexOf(m.from)<0){console.log(m.name,'ANCHOR_MISSING skip');continue}
    const mutated=base.replace(m.from,m.to);
    const d=path.join(WORK,'m'+i);fs.mkdirSync(d,{recursive:true});
    ['phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{const sp=path.join(SRC,f);if(fs.existsSync(sp))fs.copyFileSync(sp,path.join(d,f))});
    fs.mkdirSync(path.join(d,'public'),{recursive:true});
    fs.writeFileSync(path.join(d,'server.js'),mutated,'utf8');
    const r=await new Promise(res=>{
      const env=Object.assign({},process.env,{RELAY_SRC_OVERRIDE:d});
      const p2=spawn(process.execPath,['_advisor_identity_v2_verify.js'],{cwd:ROOT,env,stdio:['ignore','pipe','pipe']});
      let out='';p2.stdout.on('data',x=>out+=x);p2.stderr.on('data',x=>out+=x);
      p2.on('close',code=>res({code,out}));
    });
    const line=(r.out.match(/PASS=\d+ FAIL=\d+/)||[])[0]||'NO_RESULT';
    const failN=Number((line.match(/FAIL=(\d+)/)||[])[1]||0);
    const got=r.code!==0&&failN>0;
    if(got)caught++;
    const failedNames=(r.out.match(/^FAIL .*/gm)||[]).slice(0,3).join(' | ');
    console.log('\n'+m.name);
    console.log('  '+line+' => '+(got?'CAUGHT ✓':'NOT CAUGHT ✗'));
    if(failedNames)console.log('  '+failedNames);
  }
  const now=fs.readFileSync(path.join(SRC,'server.js'),'utf8');
  console.log('\n===== MUTANT RESULT: '+caught+'/'+mutants.length+' caught =====');
  console.log('SOURCE_UNTOUCHED='+(now===base));
  process.exit(caught===mutants.length&&now===base?0:1);
})().catch(e=>{console.log('FATAL',e.stack||e.message);process.exit(2)});
