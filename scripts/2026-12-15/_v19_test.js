// V19 专项测试：CLI pickV19Layer + ADV pick 混合判定，四态 + 变异零假绿
const fs=require('fs'),vm=require('vm');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
let pass=0,fail=0;
function ok(cond,msg){if(cond){pass++;console.log('  PASS '+msg)}else{fail++;console.log('  FAIL '+msg)}}

// 从两端真源提取判定函数源码（保证测的是线上的真代码，不是重写）
const cliSrc=fs.readFileSync('E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html','utf8');
const advSrc=fs.readFileSync('E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html','utf8');
function extract(s,startKw,endKw){const i=s.indexOf(startKw),j=s.indexOf(endKw,i);if(i<0||j<0)throw Error('extract fail '+startKw);return s.slice(i,j)}
const cliPick=extract(cliSrc,'function v19NormStages','function algoCurProfile');
// ADV 块内的 pick：从 <script id="v19LayerCardBlock"> 提取
const advBlock=fs.readFileSync(ROOT+'/_v19_adv_block.js','utf8');
const advPickBody=extract(advBlock,'function normStages','function cur()');
const advNorm=advBlock.slice(advBlock.indexOf('function normStages'),advBlock.indexOf('function pick(c)'));

function loadCli(){const ctx={};vm.createContext(ctx);vm.runInContext(cliPick,ctx);return ctx.pickV19Layer}
function loadAdv(){const ctx={};vm.createContext(ctx);vm.runInContext(advNorm+String.fromCharCode(10)+advPickBody,ctx);return ctx.pick}

console.log('== CLI 判定四态 ==');
const cliPickFn=loadCli();
ok(cliPickFn({age:62,lifeStage:['career'],stillWorking:true}).model==='B','CLI 60+仍创业(age62+career+work) → B 破局（主理人核心例）');
ok(cliPickFn({age:65,lifeStage:['retire'],stillWorking:false}).model==='C','CLI 65退休 → C 融通');
ok(cliPickFn({age:22,lifeStage:['study']}).model==='A','CLI 22求学 → A 筑基');
ok(cliPickFn({age:45,lifeStage:['transition']}).model==='B','CLI 45转型 → B 破局');
ok(cliPickFn({lifeBand:'senior',lifeStage:'career',stillWorking:true}).model==='B','CLI lifeBand字符串+字符串人生期 → B（归一化正确）');
ok(cliPickFn({age:70,lifeStage:['care']}).model==='B','CLI 70赡养 → B 破局');
ok(cliPickFn({}).model==='A','CLI 空档案 → A 默认不崩');
ok(/不按普通退休/.test(cliPickFn({age:62,lifeStage:['career'],stillWorking:true}).reason),'CLI reason 明确「不按普通退休」');

console.log('== ADV 判定四态 ==');
const advPickFn=loadAdv();
ok(advPickFn({age:62,lifeStage:['career'],stillWorking:true}).model==='B','ADV 60+仍创业 → B 破局');
ok(advPickFn({age:65,lifeStage:['retire'],stillWorking:false}).model==='C','ADV 65退休 → C 融通');
ok(advPickFn({age:22,lifeStage:['study']}).model==='A','ADV 22求学 → A 筑基');
ok(advPickFn({age:45,lifeStage:['transition']}).model==='B','ADV 45转型 → B 破局');
ok(advPickFn({}).model==='A','ADV 空档案 → A 默认不崩');

console.log('== CLI 加权接线：weightedTotal 调用点按分层选 model ==');
ok(/pickV19Layer\(/.test(cliSrc.slice(cliSrc.indexOf('function weightedTotal'),cliSrc.indexOf('function weightedTotal')+400)),'CLI weightedTotal 内嵌 pickV19Layer 调用');
ok(/model=_pv\.model/.test(cliSrc),'CLI 分层结果写入 model 参数');
console.log('== CLI 字段登记 ==');
ok(/class="mfLS"/.test(cliSrc)&&/id="mfStillWorking"/.test(cliSrc)&&/id="mfFamilyPhase"/.test(cliSrc),'CLI 成员表单含三控件');
ok(/m\.lifeStage=_ls/.test(cliSrc)&&/m\.stillWorking=/.test(cliSrc),'CLI saveMember 写回分层字段');
console.log('== ADV 字段登记 ==');
ok(/class="cfLS"/.test(advSrc)&&/id="cfStillWorking"/.test(advSrc)&&/id="cfFamilyPhase"/.test(advSrc),'ADV 客户表单含三控件');
ok(/lifeStage:\(function\(\)\{var _e=document\.querySelectorAll\('\.cfLS'\)/.test(advSrc)&&/stillWorking:!!\(document\.getElementById\('cfStillWorking'\)/.test(advSrc),'ADV saveClient 写回分层字段');
ok(advSrc.indexOf('id="v19LayerCardBlock"')>0,'ADV 分层展示块已追加');
console.log('== 合规边界 ==');
ok(!/诊断|治疗|疗效|治愈/.test(cliPick),'CLI 判定函数无医疗定性词');
ok(!/诊断|治疗|疗效|治愈/.test(advPickBody),'ADV 判定函数无医疗定性词');

console.log('== 变异测试（零假绿验证：改坏断言必须失败）==');
// 变异1：若 senior+career 被误判为 C，'→B' 断言应失败
const mut1=cliPick.replace('if(work||has("career"))return{model:"B"','if(false)return{model:"B"');
const c1=(function(){const ctx={};vm.createContext(ctx);try{vm.runInContext(mut1,ctx)}catch(e){}return ctx.pickV19Layer})();
ok(!(c1&&c1({age:62,lifeStage:['career'],stillWorking:true}).model==='B'),'变异1：去掉senior+career分支后 B 断言失败（零假绿）');
// 变异2：若默认改成 C，空档案 A 断言应失败
const mut2=cliPick.replace('return{model:"A",gate:"chuji",reason:"未登记人生期，默认筑基期"}','return{model:"C",gate:"rongtong",reason:"mutated"}');
const c2=(function(){const ctx={};vm.createContext(ctx);try{vm.runInContext(mut2,ctx)}catch(e){}return ctx.pickV19Layer})();
ok(!(c2&&c2({}).model==='A'),'变异2：默认改 C 后 A 断言失败（零假绿）');
// 变异3：ADV senior 分支改坏
const mut3=advPickBody.replace('if(work||has(\'career\'))return{model:\'B\'','if(false)return{model:\'B\'');
const c3=(function(){const ctx={};vm.createContext(ctx);try{vm.runInContext(advNorm+String.fromCharCode(10)+mut3,ctx)}catch(e){}return ctx.pick})();
ok(!(c3&&c3({age:62,lifeStage:['career'],stillWorking:true}).model==='B'),'变异3：ADV 去掉senior+career后 B 断言失败（零假绿）');

console.log('\\nRESULT: '+pass+' PASS / '+fail+' FAIL');
process.exit(fail?1:0);
