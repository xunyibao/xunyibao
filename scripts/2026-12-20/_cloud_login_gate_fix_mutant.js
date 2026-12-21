'use strict';
/* 变异测试：让 _cloud_login_gate_fix_verify.js 在 MODE=mutant 下对真源做回退变异，
   验证「注入 session 仍误判」断言能捕获真实失败；真源全程零改。 */
const fs=require('fs'),{spawnSync}=require('child_process');
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const md5f=p=>require('crypto').createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0,8);
const srcBefore=md5f(SRC);
const r=spawnSync(process.execPath,['_cloud_login_gate_fix_verify.js'],{
  cwd:process.cwd(),encoding:'utf8',timeout:150000,
  env:Object.assign({},process.env,{FILE_OVERRIDE:SRC,MODE:'mutant',PORT:'9530'})
});
const out=(r.stdout||'')+(r.stderr||'');
console.log(out.split('\n').filter(x=>/PASS|FAIL|RESULT|FATAL/.test(x)).join('\n'));
const caught=/PASS M变异被捕获\(注入session仍误判\)/.test(out)&&/RESULT PASS=\d+ FAIL=0/.test(out);
console.log('SOURCE_UNTOUCHED',md5f(SRC)===srcBefore);
console.log(caught?'M1 CAUGHT':'M1 NOT_CAUGHT');
