const fs=require('fs');
const ITEMS=[
  ['client','E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html','v22ClientGuideBlock'],
  ['adv','E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html','v22AdvGuideBlock']
];
for(const [name,file,id] of ITEMS){
  const s=fs.readFileSync(file,'utf8');
  const re=new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>');
  const m=s.match(re);
  if(!m)throw new Error('NO_BLOCK '+name);
  const out='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v22_'+name+'_block.js';
  fs.writeFileSync(out,m[1],'utf8');
  console.log('EXTRACTED',name,m[1].length,out);
}
