// 取证完整 QUANT 模块代码 + raw 样本结构
const fs=require('fs');
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const h=fs.readFileSync(CLI,'utf8');
const qs=h.indexOf('/* === FHES_QUANT 量化分显现');
const qe=h.indexOf('})();',qs)+5;
console.log('=== FULL QUANT BLOCK ===');
console.log(h.slice(qs,qe));
