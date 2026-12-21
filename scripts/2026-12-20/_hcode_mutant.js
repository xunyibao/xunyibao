'use strict';
/* 变异测试：注掉 H- 码停发改动，验证前端断言能捕获真实失败（非零假绿）。
 * M1: 把发码表单调用注回 → "发码表单未渲染" 必须 FAIL
 * M2: 把示例码按钮注回 → "示例码按钮未渲染" 必须 FAIL */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const BASE=fs.readFileSync(ROOT+'/.hcode_work/index.html','utf8'); // 已注入版
const FORM_CALL="+'<div style=\"margin-top:14px;padding-top:14px;border-top:1px solid var(--bd)\"><div style=\"font-size:13px;color:#475569;line-height:1.7\">旧 H- 码发码功能已停用。请前往 <b>发码中心 → 角色权益</b> 生成 16 位角色权益码（客户端可兑换）。</div></div>'";
const FORM_ORIG="+'<div style=\"margin-top:14px;padding-top:14px;border-top:1px solid var(--bd)\">'+roleCodesFormHtml()+'</div>'";
const SEED_BTN="<button class=\"btn btn-sm btn-pri\" onclick=\"roleCodeSeedDemo()\">一键导入示例码</button>";
const SEED_PLACE="<span style=\"font-size:12px;color:var(--mut)\">历史 H- 码只读，不再新增示例码。</span>";

function runMutant(id, mutated, expectFailLine){
  const dir=path.join(ROOT,'.hcode_mut_'+id);
  fs.mkdirSync(dir,{recursive:true});
  const f=path.join(dir,'index.html');
  fs.writeFileSync(f,mutated);
  try{
    const out=execFileSync('node',[ROOT+'/_hcode_frontend_verify.js'],{
      env:{...process.env,ADV_SRC:f},encoding:'utf8',stdio:['ignore','pipe','pipe']
    });
    console.log('MUTANT',id,'NOT CAUGHT (all passed) — 假绿风险');
    return false;
  }catch(e){
    const out=(e.stdout||'')+(e.stderr||'');
    const caught=out.indexOf('FAIL '+expectFailLine)>=0;
    console.log('MUTANT',id,caught?'CAUGHT':'NOT CAUGHT',expectFailLine);
    if(!caught) console.log('  out:',out.split('\n').filter(x=>x.startsWith('FAIL')||x.startsWith('PASS')).join(' | ').slice(0,300));
    return caught;
  }
}
let ok=0,tot=0;
tot++;if(runMutant('M1',BASE.replace(FORM_CALL,FORM_ORIG),'发码表单未渲染'))ok++;
tot++;if(runMutant('M2',BASE.replace(SEED_PLACE,SEED_BTN),'示例码按钮未渲染'))ok++;
console.log('MUTANTS '+ok+'/'+tot+' caught');
process.exit(ok===tot?0:1);
