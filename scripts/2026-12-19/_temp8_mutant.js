'use strict';
/* 变异测试：证明验收断言能精确捕获真实缺陷（零假绿）
 * 在内存中变异 _temp8_core.js 源码，用 vm 重新加载，验证：
 *  M1 权重改错 → baseline8 真值断言 FAIL
 *  M2 脚趾组 GROUP_KEY 映射改错（用组名直拼）→ A 降分断言 FAIL
 *  M3 覆盖率闸移除 → 全缺不再 null 断言 FAIL
 *  M4 梯度逆向扣分系数改错 → G 真值 FAIL
 */
const fs=require('fs'),vm=require('vm');
const SRC=fs.readFileSync('_temp8_core.js','utf8');
function load(src){
  const sandbox={module:{exports:{}},console};
  vm.createContext(sandbox);vm.runInContext(src,sandbox);
  // core 挂到 sandbox.__FHES_TEMP8_CORE__（globalThis in vm = sandbox）
  return sandbox.__FHES_TEMP8_CORE__||sandbox.module.exports;
}
function mk(C,base,grad,lr,dur,rounds){rounds=rounds||30;var r={};C.POS.forEach(function(p){var v=base+grad[p.order]+(p.side==='R'?(lr&&lr[p.group]||0):0);v=Math.round(v*100)/100;var a=[];for(var i=0;i<rounds;i++)a.push(v);r[p.key]=a});return{readings:r,durationSec:dur==null?1800:dur}}
let pass=0,fail=0;
function expect(name,cond){if(cond){pass++;console.log('  PASS '+name)}else{fail++;console.log('  FAIL '+name)}}

// 基线
const CORE=load(SRC);
expect('基线 perfect=100',CORE.score(mk(CORE,36.45,[0,0.2,0.4,0.6],{},1800)).baseline8===100);
expect('基线 allNull=null',CORE.score({readings:{},durationSec:1800}).baseline8===null);

// M1 权重 0.4/0.3/0.3 → 0.5/0.25/0.25
let m1=load(SRC.replace('W = { A: 0.40, G: 0.30, T: 0.30 }','W = { A: 0.50, G: 0.25, T: 0.25 }'));
// 用 A=100,G=60,T=60 场景，正确=76，变异后=100*.5+60*.25+60*.25=80
const mixSess=mk(CORE,35.75,[0,0,0,0],{},1800);
expect('M1 权重变异被检出(76≠80)',CORE.score(mixSess).baseline8===76 && m1.score(mixSess).baseline8===80);

// M2 脚趾 GROUP_KEY 映射破坏（toe→"toe" 直拼，缺失脚趾组）
let m2src=SRC.replace('toe: "big_toe"','toe: "toe"');
let m2=load(m2src);
const asymS=mk(CORE,36.45,[0,0.2,0.4,0.6],{knee:2.1},1800);
// 正确 A=80（4组含脚趾），缺失脚趾组则 (100*2+20)/3=73
expect('M2 脚趾映射缺陷被检出(80≠73)',CORE.score(asymS).A===80 && m2.score(asymS).A===73);

// M3 参考值闸移除 REF_SEC 1680→0
let m3=load(SRC.replace('REF_SEC: 1680','REF_SEC: 0'));
const refS=mk(CORE,36.45,[0,0.2,0.4,0.6],{},1600);
expect('M3 参考值闸缺陷被检出(true≠false)',CORE.score(refS).isReferenceOnly===true && m3.score(refS).isReferenceOnly===false);

// M4 梯度逆向系数 40→10
let m4=load(SRC.replace('60 + d * 40','60 + d * 10'));
// 逆向差 -0.3：正确 60-12=48，变异 60-3=57
const revS=mk(CORE,36.75,[0,-0.3,-0.6,-0.9],{},1800);
expect('M4 梯度系数缺陷被检出(48≠57)',CORE.score(revS).G===48 && m4.score(revS).G===57);

console.log('\n===== 变异测试 PASS='+pass+' FAIL='+fail+' =====');
process.exit(fail?1:0);
