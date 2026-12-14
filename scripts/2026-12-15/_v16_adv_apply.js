// V16 顾问端工作台视觉改版：把独立块纯追加到 </body> 前
// 用法: node _v16_adv_apply.js <target.html> [block.js]
const fs=require('fs'),crypto=require('crypto');
const target=process.argv[2]||'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const blockPath=process.argv[3]||'_v16_adv_block.js';
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const MARK='<script id="v16AdvVisualBlock">';

let html=fs.readFileSync(target,'utf8');
let block=fs.readFileSync(blockPath,'utf8');

if(html.indexOf(MARK)>=0){console.log('ALREADY_APPLIED md5='+md5(target));process.exit(0);}
const anchor='</body>';
const pos=html.lastIndexOf(anchor);
if(pos<0){console.error('NO_ANCHOR abort');process.exit(1);}

block=block.replace(/\r\n/g,'\n').replace(/\n/g,'\r\n');
block=block.replace(/(\r\n)+$/,'');
block=block+'\r\n';

const before=Buffer.byteLength(fs.readFileSync(target));
const out=html.slice(0,pos)+block+html.slice(pos);
fs.writeFileSync(target,out,'utf8');
const after=Buffer.byteLength(fs.readFileSync(target));

const d=fs.readFileSync(target).toString('binary');
const lf=(d.match(/\n/g)||[]).length,crlf=(d.match(/\r\n/g)||[]).length;
console.log(JSON.stringify({before:before,after:after,delta:after-before,md5:md5(target),loneLF:lf-crlf,blockBytes:Buffer.byteLength(block)},null,2));
