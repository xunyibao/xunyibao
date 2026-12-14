const fs = require('fs'), vm = require('vm'), c = require('crypto');
for (const [tag, p] of [
  ['CLI', 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'],
  ['ADV', 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html'],
]) {
  const b = fs.readFileSync(p), h = b.toString('utf8');
  console.log('=== ' + tag + ' md5=' + c.createHash('md5').update(b).digest('hex').slice(0,8) + ' bytes=' + b.length + ' ===');
  const blocks = [...h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
  let compiled = 0, failed = 0;
  for (const m of blocks) {
    if (m[2].includes('FHES_QUANT') && (m[2].includes('chModelExplain(sid,ctx)') || m[2].includes('consModelExplain(sid,ctx)'))) {
      try { new vm.Script(m[2]); compiled++; } catch (e) { failed++; console.log('  COMPILE FAIL: ' + e.message); }
    }
  }
  console.log('  engine blocks compiled=' + compiled + ' failed=' + failed);
  console.log('  loneLF=' + (h.match(/(?<!\r)\n/g) || []).length + ' (应0)');
  console.log('  QUANT module=' + h.includes('/* === FHES_QUANT') + ' override=' + h.includes('FHES_QUANT 覆盖') + ' close=' + h.includes('})();'));
  console.log('  demo intact=' + h.includes('/* === END CH_DEMO_GATE === */'));
  console.log('  tool quant=' + (h.indexOf('quant:ex.quant') >= 0) + ' chatQuantUi=' + (h.indexOf("text:'量化分") >= 0) + ' panelQuantUi=' + (h.indexOf('量化分（模型内显现') >= 0));
  console.log('  ctxNow=' + (h.indexOf('function ctxNow()') >= 0));
}
