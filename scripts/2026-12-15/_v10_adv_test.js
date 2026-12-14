// V10 顾问端③环异常命中全量 · 沙箱真行为核验 + 变异零假绿
const fs=require('fs'),vm=require('vm');
const ADV='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+JSON.stringify(a)+' vs '+JSON.stringify(b)+')')}

const html=fs.readFileSync(ADV,'utf8');
const tag='<script id="advChainScript">';
const a=html.indexOf(tag), b=html.indexOf('</script>',a)+9;
const code=html.slice(a+tag.length,b-9);
ok(a>=0&&code.length>100,'1 advChainScript 块可抽取 (len='+code.length+')');

// 静态锚点
eq((html.match(/abn\.slice\(0,12\)/g)||[]).length,0,'2 真源无 abn.slice(0,12)');
ok(html.indexOf('abn.forEach(function(a)')>=0,'3 全量 abn.forEach 在');

// 从块中抽取 ring3 函数做真渲染（在沙箱里定义依赖）
function makeSandbox(){
  const sb={
    console, window:{},
    document:{getElementById:function(){return null},createElement:function(){return{}}},
    apiGet:function(){return Promise.resolve({})},
    state:{clients:[],detailTab:'overview'},
    parseJ:function(v){if(Array.isArray(v))return v;if(typeof v!=='string'||!v)return [];try{var o=JSON.parse(v);return Array.isArray(o)?o:[]}catch(e){return[]}},
    hsc:function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})},
    tierBadge:function(){return ''},
  };
  sb.window=sb;
  return sb;
}

// 提取 ring3 函数体（从 function ring3 到下一个 function ring4）
function extractRing3(src){
  const s=src.indexOf('function ring3(');
  const e=src.indexOf('function ring4(',s);
  return src.slice(s,e);
}
const ring3src=extractRing3(code);
ok(ring3src.indexOf('function ring3(')===0,'4 ring3 函数可抽取');

// 构造 34 项异常
const abn=[];for(let i=1;i<=34;i++)abn.push({id:'S'+String(i).padStart(2,'0'),name:'异常信号'+i,score:(i%5)+1});

function render(src,abnList){
  const sb=makeSandbox();
  sb.__abn=abnList;
  // 注入 c.cloudAbnormal 供 ring3 内 parseJ(c.cloudAbnormal||...)
  vm.createContext(sb);
  vm.runInContext(src+'\n;window.__ring3out=ring3({cloudAbnormal:'+JSON.stringify(abnList)+'});',sb);
  return sb.window.__ring3out;
}

const out=render(ring3src,abn);
// 数渲染行数：<tr><td>异常信号N
const rows=(out.match(/异常信号\d+/g)||[]).length;
eq(rows,34,'5 34项异常全量渲染（不再只12）');
ok(out.indexOf('异常信号34')>=0,'6 末项 S34 在渲染中');
ok(out.indexOf('异常信号12')>=0,'7 第12项仍在（未被截）');

// 变异：改回 slice(0,12)，断言应捕获
const mutant=ring3src.replace('abn.forEach(function(a)','abn.slice(0,12).forEach(function(a)');
ok(mutant!==ring3src,'8 MUT 变异体生成成功（截断版）');
const mout=render(mutant,abn);
const mrows=(mout.match(/异常信号\d+/g)||[]).length;
eq(mrows,12,'9 MUT 被断言捕获：截断版确实只12条');

console.log('\nRESULT V10 ADV: PASS='+P+' FAIL='+F);
process.exit(F===0?0:1);
