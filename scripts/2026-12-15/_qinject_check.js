const fs=require('fs'),vm=require('vm'),c=require('crypto');
for(const [tag,p,bakp] of [
 ['CLI','E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html','_bak_qinject_20261213_1955/client.html'],
 ['ADV','E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html','_bak_qinject_20261213_1955/advisor.html']
]){
 const b=fs.readFileSync(p),h=b.toString('utf8');
 console.log('=== '+tag+' md5='+c.createHash('md5').update(b).digest('hex').slice(0,8)+' bytes='+b.length+' ===');
 // 编译含 QUANT 的 script 块
 const blocks=[...h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
 let compiled=0,failed=0;
 for(const m of blocks){if(m[2].includes('FHES_QUANT 体系扩展')||m[2].includes('FHES_QUANT 量化分显现')){
   try{new vm.Script(m[2]);compiled++;}catch(e){failed++;console.log('  COMPILE FAIL: '+e.message);}
 }}
 console.log('  engine blocks compiled='+compiled+' failed='+failed);
 console.log('  loneLF='+(h.match(/(?<!\r)\n/g)||[]).length+' (应0)');
 console.log('  扩展块开='+h.includes('/* === FHES_QUANT 体系扩展')+' 闭='+h.includes('/* === END FHES_QUANT 体系扩展 === */'));
 console.log('  原块完整='+h.includes('/* === FHES_QUANT 量化分显现')+' 导出锚点='+((h.match(/window.FHES_QUANT=\{quantOf:quantOf,tier:tier\};/g)||[]).length===1));
 // 不变量：原 QUANT 块逐字对齐备份
 const bak=fs.readFileSync(bakp,'utf8');
 const bs=bak.indexOf('/* === FHES_QUANT 量化分显现'), be=bak.indexOf('\r\n})();',bs)+'\r\n})();'.length;
 const origBlock=bak.slice(bs,be);
 console.log('  原QUANT块逐字未变='+(h.indexOf(origBlock)>=0));
 // 判据/种子/演示块
 console.log('  判据原文='+/rule.state==='active'&&rule.enabled===true&&rule.evidence!=='C'&&!!rule.source/.test(h));
 console.log('  演示块='+(h.indexOf('/* === END CH_DEMO_GATE === */')>0));
}
