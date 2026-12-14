const fs=require('fs');
const s=fs.readFileSync('E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html','utf8');
function extract(id,out){
  const open='<script id="'+id+'">',close='</script>';
  const a=s.indexOf(open),b=s.indexOf(close,a);
  if(a<0||b<0)throw new Error('NO_BLOCK '+id);
  const body=s.slice(a+open.length,b);
  fs.writeFileSync(out,body,'utf8');
  console.log('EXTRACT',id,'len=',body.length,'loneLF=',(body.match(/(?<!\r)\n/g)||[]).length);
}
extract('p1bSvcCtaBlock','_p1b_svc_block.js');
extract('p1bFiveCatBlock','_p1b_cat_block.js');
