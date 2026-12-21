'use strict';
/* 变异测试：移除 lrDReX 验签通道 → 断言「第一通道失败时第三通道仍放行」必须精确 FAIL。
 * 真源零动：所有变异只在临时副本上进行。
 */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const SRV='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js';
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const WD=path.join(ROOT,'_crosscloud_auth_mut_work');
const CHUNK=Buffer.from(
  "  // __FHES_CROSSCLOUD_AUTH_V1__: CLI logins on lrDReX (advisor-workbench); accept that cloud too.\r\n"+
  "  var rc = null;\r\n"+
  "  try { rc = await fetch(CLI_CLOUD_ENDPOINT + '/.cloud/auth/v1/user/me', {\r\n"+
  "      method: 'GET',\r\n"+
  "      headers: { 'Origin': CLI_CLOUD_ENDPOINT, 'Authorization': 'Bearer ' + tok, [CLOUD_HEADER]: CLI_CLOUD_KEY }\r\n"+
  "    }); } catch (e) { rc = null; }\r\n"+
  "  if (rc && rc.ok) return true;\r\n"
);
function md5(p){return require('crypto').createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0,8)}
const before=md5(SRV);

fs.rmSync(WD,{recursive:true,force:true});fs.mkdirSync(WD,{recursive:true});
const mutSrv=path.join(WD,'server.js');
let d=fs.readFileSync(SRV);
const n=d.toString('binary').split(CHUNK.toString('binary')).length-1;
if(n!==1){console.log('ANCHOR_FAIL chunk count',n,'SOURCE_UNTOUCHED='+(md5(SRV)===before));process.exit(2)}
d=Buffer.from(d.toString('binary').replace(CHUNK.toString('binary'),''),'binary');
fs.writeFileSync(mutSrv,d);
// 复制辅助文件，保证验收脚本多 relay 实例复制不失败
['phi-crypto.js','phi.key','relay-data.db'].forEach(f=>{
  const src=path.join(path.dirname(SRV),f);
  if(fs.existsSync(src))fs.copyFileSync(src,path.join(WD,f));
});
console.log('M1 移除lrDReX通道 chunk='+n+' mutant md5='+md5(mutSrv));

let out='';
try{
  out=execFileSync(process.execPath,['_crosscloud_auth_verify.js'],{
    cwd:ROOT,encoding:'utf8',
    env:Object.assign({},process.env,{RELAY_SRC_OVERRIDE:path.dirname(mutSrv),TAG:'mut',RP:'18920'}),
    stdio:'pipe',timeout:120000
  });
}catch(e){out=(e.stdout||'')+(e.stderr||'')}
console.log(out.split('\n').filter(x=>/PASS|FAIL|RESULT/.test(x)).join('\n'));
// 期望：B 场景「第一通道失败时第三通道仍放行」FAIL，整体验收 FAIL>0
const bFail=/FAIL 第一通道失败时第三通道仍放行/.test(out);
const caught=bFail;
console.log('M1 '+(caught?'CAUGHT':'NOT_CAUGHT')+' SOURCE_UNTOUCHED='+(md5(SRV)===before));
if(!caught||md5(SRV)!==before)process.exit(1);
console.log('MUTANT_RESULT caught=1/1');
