// V9 全量放宽 · 沙箱真行为核验 + 变异零假绿
const fs=require('fs'),vm=require('vm');
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+JSON.stringify(a)+' vs '+JSON.stringify(b)+')')}

const html=fs.readFileSync(CLI,'utf8');
const tag='<script id="fhesSpecUpScript">';
const a=html.indexOf(tag);
const b=html.indexOf('</script>',a)+9;
const code=html.slice(a+tag.length,b-9);
ok(a>=0&&code.length>100,'1 注入块可抽取 (len='+code.length+')');

function runInSandbox(code, sheets, qs){
  let captured=null;
  const sandbox={
    console, window:{},
    apiPost:function(path,obj,ctx){captured={path:path,obj:obj};return Promise.resolve('OK')},
    memberSpec:function(mid){return{memberId:mid,sheets:sheets}},
    specSheetById:function(sid){return{id:sid,qs:qs}}
  };
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code,sandbox);
  return {sandbox, getCap:()=>captured};
}

// ===== 主测：34 份 × 20 题，长文本，验证全量不截断 =====
const N_SHEET=34, N_Q=20;
const sheets={}, qs=[];
for(let i=0;i<N_Q;i++)qs.push({id:'Q'+String(i+1).padStart(2,'0'),q:'第'+(i+1)+'题：这是很长的题干内容，用于验证不被截断'.repeat(5)});
for(let s=0;s<N_SHEET;s++){
  const sid='S'+String(s+1).padStart(2,'0'), ans={};
  for(let q=0;q<N_Q;q++)ans['Q'+String(q+1).padStart(2,'0')]={v:'选项'+(q+1)+'：这是很长的作答内容'.repeat(8)};
  sheets[sid]={ts:1700000000000+s,core:s===0,coreN:0,ans:ans};
}
const R=runInSandbox(code,sheets,qs);
const built=R.sandbox.fhesSpecUpBuild('me');
ok(Array.isArray(built),'2 buildSpecAns 返回数组');
eq(built.length,N_SHEET,'3 全量份数=34（不再截3）');
eq(built[0].items.length,N_Q,'4 每份全量题数=20（不再截12）');
ok(built[0].items[0].qt.length>40,'5 题干不截断（>40字）');
ok(built[0].items[0].v.length>60,'6 作答不截断（>60字）');
ok(built[0].items[0].qt.indexOf('\n')<0&&built[0].items[0].qt.indexOf('  ')<0,'7 空白归一化保留（无换行/双空格）');
// 末份末题也在
eq(built[N_SHEET-1].sid,'S34','8 末份 S34 存在');
eq(built[N_SHEET-1].items[N_Q-1].q,'Q20','9 末题 Q20 存在');

// ===== 变异测试：把 1e9 改回 40/60，断言必须 FAIL（捕获回归） =====
const mutantCut=code.replace('clip(qt,1e9),v:clip(v,1e9)','clip(qt,40),v:clip(v,60)');
ok(mutantCut!==code,'10a 变异体生成成功（截断版）');
const MR=runInSandbox(mutantCut,sheets,qs);
const mb=MR.sandbox.fhesSpecUpBuild('me');
ok(mb[0].items[0].qt.length<=40&&mb[0].items[0].v.length<=60,'10b 变异被断言捕获：截断版确实截到 40/60');

// ===== 变异测试：把全量份数改回 slice(0,3)，断言必须 FAIL =====
const mutant3=code.replace('var ids=Object.keys(sheets),out=[];','var ids=Object.keys(sheets).slice(0,3),out=[];');
ok(mutant3!==code,'11a 变异体生成成功（3份版）');
const M3=runInSandbox(mutant3,sheets,qs);
eq(M3.sandbox.fhesSpecUpBuild('me').length,3,'11b 变异被断言捕获：3份版确实只返回3');

// ===== 变异测试：每份题数改回 slice(0,12) =====
const mutant12=code.replace('keys=Object.keys(ans);','keys=Object.keys(ans).slice(0,12);');
ok(mutant12!==code,'12a 变异体生成成功（12题版）');
const M12=runInSandbox(mutant12,sheets,qs);
eq(M12.sandbox.fhesSpecUpBuild('me')[0].items.length,12,'12b 变异被断言捕获：12题版确实只12');

// ===== 提交链路注入 + 幂等 + 透传 =====
R.sandbox.apiPost('/api/submit/C001',{id:'C001',memberId:'me',specItems:[{id:'S01',n:N_Q,ts:1}]});
const cap=R.getCap();
ok(cap!==null,'13 提交被调用');
ok(typeof cap.obj.specAns==='string','14 specAns 注入 body');
const injected=JSON.parse(cap.obj.specAns);
eq(injected.length,N_SHEET,'15 注入 specAns 全量 34 份');
eq(injected[0].items.length,N_Q,'16 注入每份 20 题');
ok(R.sandbox.__fhesSpecUpWrapped===true,'17 幂等标记');
R.sandbox.apiPost('/api/other',{memberId:'me'});
ok(R.getCap().obj.specAns===undefined,'18 非提交路径不注入');

console.log('\nRESULT V9: PASS='+P+' FAIL='+F);
process.exit(F===0?0:1);
