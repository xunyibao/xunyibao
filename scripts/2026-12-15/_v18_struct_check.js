// v18 结构校验：整页 script 编译 bad=0、loneLF=0、块唯一、剥离后逐字等于备份
const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
function stripBlock(html,id){
  const mark='<script id="'+id+'">';
  const s=html.indexOf(mark);
  if(s<0)return {html,stripped:false};
  const e=html.indexOf('</script>',s);
  if(e<0)return {html,stripped:false};
  // 吞掉块尾的 \r\n
  let end=e+'</script>'.length;
  if(html.charAt(end)==='\r'&&html.charAt(end+1)==='\n')end+=2;
  else if(html.charAt(end)==='\n')end+=1;
  return {html:html.slice(0,s)+html.slice(end),stripped:true};
}
function check(side){
  const base='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/';
  const live=side==='CLI'?base+'_bak_v19_client_20261214/index.html':base+'_bak_v19_adv_20261214/index.html';
  const bak=side==='CLI'?base+'_bak_v18_client_20261214/index.html':base+'_bak_v18_adv_20261214/index.html';
  const id=side==='CLI'?'v18FamilyMeetingBlock':'v18FamilyArchiveBlock';
  const html=fs.readFileSync(live,'utf8');
  const raw=fs.readFileSync(live);
  const lf=(raw.toString('binary').match(/\n/g)||[]).length,crlf=(raw.toString('binary').match(/\r\n/g)||[]).length;
  const mark=html.indexOf('<script id="'+id+'">');
  const varName=side==='CLI'?'__v18FamilyMeeting':'__v18FamilyArchive';
  // 整页 script 编译
  const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim());
  let bad=0;
  scripts.forEach((code,i)=>{try{new vm.Script(code)}catch(e){bad++;console.log('  BAD',i,e.message.slice(0,100))}});
  const s=stripBlock(html,id);
  const strippedMd5=md5(Buffer.from(s.html,'utf8'));
  const bakMd5=md5(fs.readFileSync(bak));
  const out={side,liveMd5:md5(raw),bytes:raw.length,loneLF:lf-crlf,markCount:(html.match(new RegExp('<script id="'+id+'">','g'))||[]).length,
    scripts:scripts.length,bad,strippedOk:s.stripped,strippedEqualsBak:strippedMd5===bakMd5,strippedMd5,bakMd5,varFlag:html.indexOf(varName)>=0};
  console.log(JSON.stringify(out,null,2));
  return out.bad===0&&out.loneLF===0&&out.markCount===1&&out.strippedEqualsBak&&out.varFlag;
}
const ok=[check('CLI'),check('ADV')].every(Boolean);
console.log(ok?'STRUCT_OK':'STRUCT_FAIL');
process.exit(ok?0:1);
