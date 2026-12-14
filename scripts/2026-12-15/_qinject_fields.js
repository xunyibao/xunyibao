// 取证 raw 真实字段：决定交叉分/三组指数读真值还是降级
const fs=require('fs');
for(const [tag,p] of [['CLI','E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'],['ADV','E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html']]){
 const h=fs.readFileSync(p,'utf8');
 console.log('=== '+tag+' ===');
 for(const k of ['fiveLayer','gateScore','tenLifeState','tenLife','chainAtt','chainAttention','chain6','sixRoot','liugen','cloudLiugen','indices','groupIdx','CH_MVP_RAW_KEY','ctx.raw','.raw=']){
   console.log('  '+k+' = '+(h.split(k).length-1));
 }
 // ctx.raw 构造点 / 工具入参
 for(const k of ['get_model_explanation','CH_TOOL','toolArgs','raw:']){
   let i=-1,n=0; while((i=h.indexOf(k,i+1))>=0&&n<3){n++;console.log('  ['+k+'] @'+i+': '+h.slice(i-70,i+110).replace(/\r?\n/g,' '));}
 }
}
