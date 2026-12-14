// V11 顾问端②环三轴证据全量 · 沙箱真行为核验 + 变异零假绿
const fs=require('fs'),vm=require('vm');
const ADV='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+JSON.stringify(a)+' vs '+JSON.stringify(b)+')')}

const html=fs.readFileSync(ADV,'utf8');
const tag='<script id="advChainScript">';
const a=html.indexOf(tag), b=html.indexOf('</script>',a)+9;
const code=html.slice(a+tag.length,b-9);
ok(a>=0&&code.length>100,'1 advChainScript 块可抽取 (len='+code.length+')');

// 静态锚点：X/Z 不再截断
eq((html.match(/xMine\.slice\(0,4\)/g)||[]).length,0,'2 真源无 xMine.slice(0,4)');
eq((html.match(/zMine\.slice\(0,5\)/g)||[]).length,0,'3 真源无 zMine.slice(0,5)');
ok(code.indexOf("xMine.map(function(v){return v.n+':'+v.sv})")>=0,'4 全量 xMine.map 在');
ok(code.indexOf("zMine.map(function(r){return r.dim+' '+r.score})")>=0,'5 全量 zMine.map 在');
ok(code.indexOf("yMine.map(function(v){return v.n+' '+v.v})")>=0,'6 Y 六根全量 map 在(未变)');

function extractRing2(src){
  const s=src.indexOf('function ring2(');
  const e=src.indexOf('function ring3(',s);
  return src.slice(s,e);
}
const ring2src=extractRing2(code);
ok(ring2src.indexOf('function ring2(')===0,'7 ring2 函数可抽取');

// 构造 8 项 X 三源信号 / 6 根 Y / 10 维 Z
const X=[],Y=[],Z=[];
for(let i=1;i<=8;i++)X.push({n:'信号'+i,sv:i});
for(let i=1;i<=6;i++)Y.push({n:'根'+i,v:i});
for(let i=1;i<=10;i++)Z.push({dim:'维'+i,score:i*10});

function render(src){
  const sb={
    console, window:{},
    hsc:function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})},
    tierBadge:function(){return ''},
    quantOfClient:function(){return null},
    axisEvidence:function(){return {x:X,y:Y,z:Z}},
  };
  sb.window=sb;
  vm.createContext(sb);
  vm.runInContext(src+'\n;window.__ring2out=ring2({});',sb);
  return sb.window.__ring2out;
}

const out=render(ring2src);
eq((out.match(/信号\d+/g)||[]).length,8,'8 X 8项三源信号全量渲染（不再只4）');
eq((out.match(/维\d+/g)||[]).length,10,'9 Z 10维全量渲染（不再只5）');
eq((out.match(/根\d+/g)||[]).length,6,'10 Y 六根全量渲染（未变）');
ok(out.indexOf('信号8')>=0,'11 末项 X 信号8 在渲染中');
ok(out.indexOf('维10')>=0,'12 末项 Z 维10 在渲染中');
ok(out.indexOf('8 项三源信号')>=0,'13 X 覆盖计数=8');
ok(out.indexOf('10/10 维')>=0,'14 Z 覆盖计数=10/10');

// 变异：改回 slice(0,4)/slice(0,5)，断言应捕获
const OX="xMine.map(function(v){return v.n+':'+v.sv})";
const NX="xMine.slice(0,4).map(function(v){return v.n+':'+v.sv})";
const OZ="zMine.map(function(r){return r.dim+' '+r.score})";
const NZ="zMine.slice(0,5).map(function(r){return r.dim+' '+r.score})";
const mutant=ring2src.split(OX).join(NX).split(OZ).join(NZ);
ok(mutant!==ring2src,'15 MUT 变异体生成成功（截断版）');
const mout=render(mutant);
eq((mout.match(/信号\d+/g)||[]).length,4,'16 MUT 被断言捕获：X 截断版只4项');
eq((mout.match(/维\d+/g)||[]).length,5,'17 MUT 被断言捕获：Z 截断版只5维');

console.log('\nRESULT V11 ADV: PASS='+P+' FAIL='+F);
process.exit(F===0?0:1);
