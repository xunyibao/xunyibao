// V8 客户端作答上行 · 沙箱真行为核验（抽取注入块执行，mock 依赖）
const fs=require('fs'),vm=require('vm');
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+JSON.stringify(a)+' vs '+JSON.stringify(b)+')')}

const html=fs.readFileSync(CLI,'utf8');
const a=html.indexOf('<script id="fhesSpecUpScript">');
const b=html.indexOf('</script>',a)+9;
const code=html.slice(a+('<script id="fhesSpecUpScript">').length,b-9);
ok(a>=0&&code.length>100,'1 注入块可抽取 (len='+code.length+')');

// mock 全局：题库 3 份，各 20 题；spec.sheets 各 15 题作答（含长文本/空白）
const qs=[];for(let i=0;i<20;i++)qs.push({id:'S'+String(i+1).padStart(2,'0'),q:'第'+(i+1)+'题：您的身体感受如何？请详细描述近两周的具体状况与变化'});
const sheets={
  H:{ts:1700000000000,core:true,coreN:8,ans:{}},
  L:{ts:1700000001000,core:false,coreN:0,ans:{}},
  M:{ts:1700000002000,core:false,coreN:0,ans:{}},
  N:{ts:1700000003000,core:false,coreN:0,ans:{}}
};
for(const k of Object.keys(sheets)){for(let i=0;i<15;i++)sheets[k].ans['S'+String(i+1).padStart(2,'0')]={v:'选项'+(i+1)+'：'+'很长很长的作答内容'.repeat(12)};}

let captured=null;
const sandbox={
  console,
  window:{},
  apiPost:function(path,obj,ctx){captured={path:path,obj:obj};return Promise.resolve('OK')},
  memberSpec:function(mid){return{memberId:mid,sheets:sheets}},
  specSheetById:function(sid){return{id:sid,qs:qs}}
};
sandbox.window=sandbox; // 让 window.X===global X
vm.createContext(sandbox);
vm.runInContext(code,sandbox);
ok(typeof sandbox.fhesSpecUpBuild==='function','2 buildSpecAns 暴露');
ok(sandbox.__fhesSpecUpWrapped===true,'3 包裹幂等标记');

// 直接构建
const built=sandbox.fhesSpecUpBuild('me');
ok(Array.isArray(built),'4 buildSpecAns 返回数组');
eq(built.length,4,'5 全量 4 份（不再限3）');
eq(built[0].items.length,15,'6 每份全量 15 题（不再限12）');
// 题干/作答不截断（V9 全量）
ok(built[0].items[0].qt.indexOf('第1题')===0,'7 题干取自题库不截断');
ok(built[0].items[0].v.length>60,'8 作答不截断（>60字）');
// 选项值映射（a.v）
ok(built[0].items[0].v.indexOf('选项1')===0,'9 取 a.v 正确');
eq(built[0].sid,'H','10 份 id 正确');
eq(built[0].core,true,'11 core 标记保留');

// 通过包裹的 apiPost 触达
captured=null;
sandbox.apiPost('/api/submit/C001',{id:'C001',memberId:'me',specItems:[{id:'H',n:15,ts:1}]});
ok(captured!==null,'12 提交被调用');
ok(typeof captured.obj.specAns==='string','13 specAns 已注入提交 body');
const injected=JSON.parse(captured.obj.specAns);
eq(injected.length,4,'14 注入的 specAns 份数正确（全量4份）');
// 非提交路径不注入
captured=null;
sandbox.apiPost('/api/other',{memberId:'me',specItems:[]});
ok(captured.obj.specAns===undefined,'15 非 /api/submit 不注入');
// 无 specItems 不注入
captured=null;
sandbox.apiPost('/api/submit/C002',{id:'C002',memberId:'me'});
ok(captured.obj.specAns===undefined,'16 无 specItems 不注入');
// 原函数引用保留 + 返回值透传（Promise）
ok(sandbox.__fhesApiPostOrig!==sandbox.apiPost,'17 原始 apiPost 引用与包裹后不同');
const ret=sandbox.apiPost('/api/submit/C003',{id:'C003',memberId:'me',specItems:[]});
ok(ret&&typeof ret.then==='function','17b 返回值仍为 Promise（透传）');

// 变异零假绿：把全量改回截断，断言应捕获（限长版确实被截）
const mut=code.replace('keys=Object.keys(ans);','keys=Object.keys(ans).slice(0,12);');
ok(mut!==code,'18 MUT 全量可被破坏（改回截断）');
const sb2={console,window:{},apiPost:function(){return Promise.resolve()},memberSpec:function(){return{memberId:'me',sheets:sheets}},specSheetById:function(){return{qs:qs}}};sb2.window=sb2;
vm.createContext(sb2);vm.runInContext(mut,sb2);
const mb=sb2.fhesSpecUpBuild('me');
ok(mb[0].items.length===12,'19 MUT 破坏后确实被截到12（零假绿）');

console.log('==== V8 CLIENT HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
process.exit(F?1:0);
