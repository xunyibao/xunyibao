const fs=require('fs'),crypto=require('crypto'),path=require('path');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const TGT=ROOT+'/_publish_relay_newcloud/public/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v15_adv_20261214/index.html';
const BLK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v15_adv_block.js';
const ID='advNotifyBatchScript';
const md5=b=>crypto.createHash('md5').update(Buffer.from(b,'utf8')).digest('hex').slice(0,8);
let html=fs.readFileSync(TGT,'utf8');
const bak=fs.readFileSync(BAK,'utf8');
if(md5(html)!==md5(bak)){console.error('ABORT: 真源 != 备份基线');process.exit(1)}
if(html.indexOf('<script id="'+ID+'">')>=0){console.error('ABORT: 块已存在');process.exit(1)}
let block=fs.readFileSync(BLK,'utf8');
if(!block.endsWith('\n'))block+='\n';
// CRLF 归一：与真源保持一致
const crlf=(html.match(/\r\n/g)||[]).length>(html.match(/(^|[^\r])\n/g)||[]).length;
if(crlf)block=block.replace(/\r?\n/g,'\r\n');
const pos=html.lastIndexOf('</body>');
if(pos<0){console.error('ABORT: 无 </body>');process.exit(1)}
const out=html.slice(0,pos)+block+html.slice(pos);
fs.writeFileSync(TGT,out,'utf8');
const stripped=out.replace(block,'');
console.log('ADV md5: '+md5(bak)+' -> '+md5(out));
console.log('bytes: '+Buffer.byteLength(bak)+' -> '+Buffer.byteLength(out)+' (+'+(Buffer.byteLength(out)-Buffer.byteLength(bak))+')');
console.log('STRIPPED_EQUALS_BAK='+(stripped===bak));
console.log('crlf='+crlf);
if(stripped!==bak){console.error('ABORT: 剥离不等');process.exit(1)}
