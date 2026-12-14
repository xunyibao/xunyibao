// v18 纯追加到末尾 </body> 前（CRLF 保真、幂等、可剥离）
// 用法: node _v18_apply.js <target.html> <block.js> <scriptId>
const fs=require('fs'),crypto=require('crypto');
const target=process.argv[2],blockPath=process.argv[3],id=process.argv[4];
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const MARK='<script id="'+id+'">';
let html=fs.readFileSync(target,'utf8');
let block=fs.readFileSync(blockPath,'utf8');
if(html.indexOf(MARK)>=0){console.log('ALREADY_APPLIED md5='+md5(target));process.exit(0);}
const anchor='</body>',pos=html.lastIndexOf(anchor);
if(pos<0){console.error('NO_ANCHOR abort');process.exit(1);}
block=block.replace(/\r\n/g,'\n').replace(/\n/g,'\r\n').replace(/(\r\n)+$/,'')+'\r\n';
const before=Buffer.byteLength(fs.readFileSync(target));
fs.writeFileSync(target,html.slice(0,pos)+block+html.slice(pos),'utf8');
const after=Buffer.byteLength(fs.readFileSync(target));
const d=fs.readFileSync(target);
const lf=(d.toString('binary').match(/\n/g)||[]).length,crlf=(d.toString('binary').match(/\r\n/g)||[]).length;
console.log(JSON.stringify({before,after,delta:after-before,md5:md5(target),loneLF:lf-crlf,blockBytes:Buffer.byteLength(block)},null,2));
