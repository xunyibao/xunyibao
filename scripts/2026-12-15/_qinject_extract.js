// 只读取证：双端 FHES_QUANT 模块 quantOf 完整实现、ex.quant 挂载、指纹
const fs = require('fs'), c = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
function md5(b){return c.createHash('md5').update(b).digest('hex');}
for (const [tag,p] of [['CLI',CLI],['ADV',ADV]]){
  const b=fs.readFileSync(p), h=b.toString('utf8');
  console.log('=== '+tag+' md5='+md5(b)+' bytes='+b.length+' ===');
  const qs=h.indexOf('/* === FHES_QUANT 量化分显现');
  const qe=h.indexOf('})();', qs)+5;
  console.log('QUANT block ['+qs+','+qe+'] len='+(qe-qs));
  const code=h.slice(qs,qe);
  // 关键函数锚点
  for (const k of ['quantOf','function tier','function mk','items','basis','source:','childIdx','chainAtt','CHAIN6','fiveLayer','QW_TO_SPEC']){
    console.log('  '+k+' count='+(code.split(k).length-1));
  }
  console.log('--- quantOf body (first 2600B) ---');
  const qi=code.indexOf('quantOf');
  console.log(code.slice(qi, qi+2600).replace(/\r?\n/g,' '));
  console.log('--- ex.quant 挂载点 ---');
  let i=-1,n=0;
  while((i=h.indexOf('ex.quant',i+1))>=0 && n<6){n++;console.log('  @'+i+': '+h.slice(i-90,i+70).replace(/\r?\n/g,' '));}
  console.log('');
}
