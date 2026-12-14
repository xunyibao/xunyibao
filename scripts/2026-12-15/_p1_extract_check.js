// 从注入后的真源提取 P1 两个 script 块到独立文件，供 node --check 校验浏览器端语法
const fs=require('fs');
const PAIRS=[
 ['E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html','p1SkuCtaBlock','_p1_client_block.js'],
 ['E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html','p1SkuAdviceBlock','_p1_adv_block.js']
];
PAIRS.forEach(function(p){
  const [file,id,out]=p;
  const s=fs.readFileSync(file,'utf8');
  const start='<script id="'+id+'">',end='</script>';
  const a=s.indexOf(start),b=s.indexOf(end,a+start.length);
  if(a<0||b<0)throw new Error('NO_BLOCK '+id);
  const js=s.slice(a+start.length,b);
  fs.writeFileSync(out,js,'utf8');
  console.log('EXTRACTED',id,'->',out,js.length,'chars');
});
