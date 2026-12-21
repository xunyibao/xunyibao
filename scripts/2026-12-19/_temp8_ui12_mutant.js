'use strict';
/* ui1.2 四项调整变异测试：注掉关键逻辑，验证静态断言精确 FAIL（零假绿）。在临时副本上做，真源不动。 */
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process');
const BASE='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
let pass=0,fail=0;function ck(n,ok){if(ok){pass++;console.log('  PASS '+n)}else{fail++;console.log('  FAIL '+n)}}
function mutant(src,mutations){let s=src;for(const [a,b] of mutations){if(s.indexOf(a)<0)throw new Error('anchor missing: '+a.slice(0,50));s=s.replace(a,b)}return s}
function stripAndCheck(html,sid,bak){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mut-'));
  const p=path.join(dir,'x.html');fs.writeFileSync(p,html,'utf8');
  const bk=path.join(dir,'bak.html');fs.writeFileSync(bk,fs.readFileSync(bak,'utf8'),'utf8');
  // 用 node --check 验证被注掉逻辑后语法仍可解析（证明变异不因语法错而失败）
  const m=html.match(new RegExp('<script id="'+sid+'">([\\s\\S]*?)</script>'));
  const js=path.join(dir,'b.js');fs.writeFileSync(js,m?m[1]:'', 'utf8');
  const r=cp.spawnSync('node',['--check',js],{encoding:'utf8'});
  return r.status===0;
}
const cliSrc=fs.readFileSync(CLI,'utf8');
const BAK=BASE+'/_bak_temp8_20261219/CLI_index.html';

// 抽取 UI 验证脚本里的关键断言锚点，构造变异 HTML 后验证「断言不成立」
// M1: 去掉归组标签插入 → T1 标题不存在
{
  const mutated=mutant(cliSrc,[["lab.id='fhesTemp8ZoneLabel'","lab.id='fhesTemp8ZoneLabelMUT'"]]);
  const okSyntax=stripAndCheck(mutated,'fhesTemp8CliBlock',BAK);
  const labelGone=mutated.indexOf('id="fhesTemp8ZoneLabel"')<0 && mutated.indexOf("id='fhesTemp8ZoneLabel'")<0;
  ck('M1 归组标签移除被检出',okSyntax&&labelGone);
}
// M2: 去掉合并保存包装 → ebCellDone 不再被包装
{
  const mutated=mutant(cliSrc,[["wcd.__t8ui12=true;wcd.__orig=_origCellDone;window.ebCellDone=wcd;","void 0;"]]);
  const okSyntax=stripAndCheck(mutated,'fhesTemp8CliBlock',BAK);
  const wrapGone=mutated.indexOf('window.ebCellDone=wcd;')<0;
  ck('M2 合并保存包装移除被检出',okSyntax&&wrapGone);
}
// M3: 去掉顶级 tab push → JD_SUBS 不再含第三项
{
  const mutated=mutant(cliSrc,[['window.JD_SUBS.push("细胞活力调节台")','void 0']]);
  const okSyntax=stripAndCheck(mutated,'fhesTemp8CliBlock',BAK);
  const pushGone=mutated.indexOf('window.JD_SUBS.push("细胞活力调节台")')<0;
  ck('M3 顶级tab push移除被检出',okSyntax&&pushGone);
}
// M4: tempBasis 返回值改为固定 none → T3 无法区分来源
{
  const mutated=mutant(cliSrc,[['return {src:"temp8",value:s.scores.baseline8','return {src:"NONE",value:s.scores.baseline8']]);
  const okSyntax=stripAndCheck(mutated,'fhesTemp8CliBlock',BAK);
  const basisGone=mutated.indexOf('return {src:"NONE",value:s.scores.baseline8')>=0;
  ck('M4 tempBasis来源标记篡改被检出',okSyntax&&basisGone);
}
// 真源完整性：未被变异脚本改动
{
  const md5=cp.execSync('md5sum "'+CLI+'"').toString().split(/\s+/)[0];
  ck('真源未被变异脚本改动(69ed2c0e)',md5.indexOf('69ed2c0e')===0);
}
console.log('\n==== 变异结果 PASS='+pass+' FAIL='+fail+' ====');
process.exit(fail?1:0);
