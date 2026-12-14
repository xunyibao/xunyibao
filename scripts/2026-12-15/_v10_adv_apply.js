// V10 顾问端③环异常命中全量：abn.slice(0,12) -> abn。真源与源块各 1 处，其余字节逐字保留。
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BLOCK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v8_adv_block.js';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v10_adv_20261214/index.html';
const md5=b=>crypto.createHash('md5').update(Buffer.from(b,'utf8')).digest('hex');

const FROM='abn.slice(0,12).forEach(function(a)';
const TO='abn.forEach(function(a)';

// 1) 真源
let html=fs.readFileSync(FILE,'utf8');
const bak=fs.readFileSync(BAK,'utf8');
if(html!==bak){console.log('SOURCE_MISMATCH_ABORT md5='+md5(html));process.exit(3)}
if(md5(html)!=='35f728e0a6de86263ae7be2fb7bc1c82'){console.log('MD5_ANCHOR_ABORT '+md5(html));process.exit(4)}
if(html.split(FROM).length-1!==1){console.log('ANCHOR_NOT_UNIQUE');process.exit(5)}
const next=html.split(FROM).join(TO);
if(next.split(TO).join(FROM)!==html){console.log('ROUNDTRIP_NOT_EQUAL_ABORT');process.exit(6)}
fs.writeFileSync(FILE,next,'utf8');

// 2) 源块同步（保持 apply 源一致）
let blk=fs.readFileSync(BLOCK,'utf8');
if(blk.split(FROM).length-1!==1){console.log('BLOCK_ANCHOR_NOT_UNIQUE');process.exit(7)}
const nb=blk.split(FROM).join(TO);
fs.writeFileSync(BLOCK,nb,'utf8');

const out=fs.readFileSync(FILE,'utf8');
console.log('ROUNDTRIP_EQUALS_BAK=true (仅 1 处锚点变更)');
console.log('old_md5=35f728e0a6de86263ae7be2fb7bc1c82');
console.log('new_md5='+md5(out));
console.log('new_bytes='+Buffer.byteLength(out,'utf8'));
console.log('loneLF='+(out.match(/(^|[^\r])\n/g)||[]).length);
console.log('advChainScript_uniq='+((out.match(/<script id="advChainScript">/g)||[]).length));
console.log('block_synced='+(nb.indexOf(TO)>=0 && nb.indexOf(FROM)<0));
