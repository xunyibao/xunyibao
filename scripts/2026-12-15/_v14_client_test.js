// V14 客户端①环逐题作答全量 · 沙箱真渲染 + 变异零假绿
const fs=require('fs'),vm=require('vm');
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+JSON.stringify(a)+' vs '+JSON.stringify(b)+')')}

const html=fs.readFileSync(CLI,'utf8');
const tag='<script id="fhesClientChainScript">';
const a=html.indexOf(tag), b=html.indexOf('</script>',a)+9;
const code=html.slice(a+tag.length,b-9);
ok(a>=0&&code.length>100,'1 fhesClientChainScript 块可抽取 (len='+code.length+')');

// 静态锚点
eq((html.match(/if\(shown>=20\)return;/g)||[]).length,0,'2 真源无 shown>=20 截断');
ok(code.indexOf('shown++;')>=0,'3 shown 计数保留（空态判断用）');

// 抽取 ring1 函数（到 function ring2）
function extract(src,name,next){const s=src.indexOf('function '+name+'(');const e=src.indexOf('function '+next+'(',s);return src.slice(s,e)}
const ring1src=extract(code,'ring1','ring2');
ok(ring1src.indexOf('function ring1(')===0,'4 ring1 函数可抽取');

// 构造一份 25 题的问卷、全部作答
const qs=[];for(let i=1;i<=25;i++)qs.push({id:'q'+i,q:'题干'+i+'?'});
const ans={};qs.forEach(function(q){ans[q.id]='作答'+q.id});
const sheet={ts:Date.now(),ans:ans,core:false};

function render(src){
  const sb={
    console, window:{}, mid:function(){return 'me'},
    hsc:function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})},
    dfmt:function(){return '2026-12-14'},
    specOf:function(){return {sheets:{S01:sheet}}},
    specSheetById:function(){return {name:'睡眠体感不佳',qs:qs}},
  };
  sb.window=sb;
  vm.createContext(sb);
  vm.runInContext(src+'\n;window.__out=ring1("me");',sb);
  return sb.window.__out;
}

const out=render(ring1src);
eq((out.match(/题干\d+\?/g)||[]).length,25,'5 25题题干全量渲染（不再只20）');
eq((out.match(/作答q\d+/g)||[]).length,25,'6 25题作答全量渲染');
ok(out.indexOf('题干25?')>=0,'7 末题（第25题）在渲染中');
ok(out.indexOf('作答q25')>=0,'8 末题作答在渲染中');

// 变异：改回 shown>=20 截断，断言应捕获
const mutant=ring1src.replace('        if(v==null||v==="")return;\r\n','        if(v==null||v==="")return;\r\n        if(shown>=20)return;\r\n');
ok(mutant!==ring1src,'9 MUT 变异体生成成功（截断版）');
const mout=render(mutant);
eq((mout.match(/题干\d+\?/g)||[]).length,20,'10 MUT 被断言捕获：截断版只20题');

console.log('\nRESULT V14 CLIENT: PASS='+P+' FAIL='+F);
process.exit(F===0?0:1);
