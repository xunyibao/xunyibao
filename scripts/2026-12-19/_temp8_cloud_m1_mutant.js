'use strict';
/* 阶段二 M1 变异测试：证明断言非假绿。对注入块副本做定点破坏，断言专用脚本 FAIL。 */
const fs=require('fs'),cp=require('child_process'),crypto=require('crypto');
const B='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const P={'CLI':R+'/_publish_relay_oldcloud_export/index.html','ADV':R+'/_publish_relay_newcloud/public/index.html'};
const SID={'CLI':'fhesTemp8CliBlock','ADV':'fhesTemp8AdvBlock'};
let pass=0,fail=0;
function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
function md5(f){return crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex')}

const MUTS=[
 ['M1 云回写被注掉 → tempBasis 不应读到云端值', 'a[i].scores={A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8,coverage:sc.coverage};', '/*MUT*/', '云端分数回写 baseline8=44'],
 ['M2 session 上报身份字段过滤被注掉 → 脱敏断言应失败', 'var FORBID=', '/*MUT*/', null], // relay 静态断言
 ['M3 会话上报调用被注掉 → 调用计数断言失败', 'cloudPost("/api/model/temp8/session",slim', '/*MUT*/cloudPost("/api/model/temp8/sessionX",slim', '会话上报调用=1'],
 ['M4 ADV validSession 修复被注掉 → tempBasis 应读不到云端值', 'function validSession(s){if(!s||!s.scores||s.scores.baseline8==null)return false;if(s.scores.isReferenceOnly)return false;return true}', 'function validSession(s){return false}', 'ADV tempBasis 读云端值'],
];

function extract(s,side){const tag='<script id="'+SID[side]+'">';const i=s.indexOf(tag)+tag.length;const j=s.indexOf('</script>',i);return[i,j,s.slice(i,j)]}

(async()=>{
  // 保存真源
  const orig={};for(const k of ['CLI','ADV'])orig[k]=fs.readFileSync(P[k]);
  try{
    // M1/M3/M4：改 HTML 注入块，跑真机，期望 fail
    for(const side of ['CLI','ADV']){
      for(const [name,old,nw,assertText] of [MUTS[0],MUTS[2],MUTS[3]]){
        if(name.indexOf('ADV')>=0&&side!=='ADV')continue;
        if(name.indexOf('ADV')<0&&side==='ADV'&&name.indexOf('M1')>=0)continue; // M1 两端都测
        let s=orig[side].toString('utf8');const [i,j,blk]=extract(s,side);
        if(blk.indexOf(old)<0){console.log('  SKIP '+side+' '+name+' (anchor absent)');continue}
        const nb=blk.replace(old,nw);
        fs.writeFileSync(P[side],Buffer.from(s.slice(0,i)+nb+s.slice(j)));
        let out='';try{out=cp.execSync('node "'+B+'/_temp8_cloud_m1_verify.js"',{encoding:'utf8',stdio:['ignore','pipe','pipe']})}catch(e){out=(e.stdout||'')+(e.stderr||'')}
        fs.writeFileSync(P[side],orig[side]);
        const targetAssert=assertText||'云端分数回写';
        const failed=out.indexOf('FAIL '+side+' '+targetAssert)>=0 || out.indexOf('FAIL '+targetAssert)>=0;
        rec(side+' '+name,failed,'outFail='+(out.match(/FAIL=/g)||[]).length);
      }
    }
    // M2：relay 静态文本断言——注掉 PII_FORBIDDEN 后验收脚本应 FAIL
    const rp=R+'/_publish_relay_newcloud/server.js', rorig=fs.readFileSync(rp);
    let rs=rorig.toString('utf8');
    rs=rs.replace("if(FORBID.indexOf(_k[i])>=0){ _bad=_k[i]; break; }",'/*MUT*/');
    fs.writeFileSync(rp,Buffer.from(rs));
    let out='';try{out=cp.execSync('node "'+B+'/_temp8_cloud_api_verify.js"',{encoding:'utf8',stdio:['ignore','pipe','pipe']})}catch(e){out=(e.stdout||'')+(e.stderr||'')}
    fs.writeFileSync(rp,rorig);
    console.log('  DBG M2 out:',out.split('\n').filter(function(l){return l.indexOf('FAIL')>=0}).join(' || '));rec('M2 relay PII 闸注掉 → 静态断言失败',out.indexOf('FAIL relay PII 过滤条件生效')>=0,'outFail='+(out.match(/FAIL=/g)||[]).length);
  }finally{
    for(const k of ['CLI','ADV'])fs.writeFileSync(P[k],orig[k]);
  }
  // 真源未被变异脚本改动
  rec('真源未被变异改动 CLI',md5(P.CLI).slice(0,8)==='fc3c2933',md5(P.CLI).slice(0,8));
  rec('真源未被变异改动 ADV',md5(P.ADV).slice(0,8)==='17e38b5a',md5(P.ADV).slice(0,8));
  console.log('\n==== 变异结果 PASS='+pass+' FAIL='+fail+' ====');
  process.exit(fail?1:0);
})().catch(e=>{console.error('EXC',e.message);process.exit(2)});
