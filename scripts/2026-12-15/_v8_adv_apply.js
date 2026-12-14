// V8 顾问端服务逻辑链追加块：从 _v8_adv_block.js 读入 JS，包成 script 注入。原字节逐字保留。
const fs=require('fs');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v8_adv_20261214/advisor.html';
const BLOCK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v8_adv_block.js';
const ID='advChainScript';
let html=fs.readFileSync(FILE,'utf8');
const bak=fs.readFileSync(BAK,'utf8');

if(html.indexOf('<script id="'+ID+'">')>=0){console.log('ALREADY_APPLIED');process.exit(0)}
if(html!==bak){console.log('SOURCE_MISMATCH_ABORT');process.exit(3)}

// 读入 JS 块，归一化为 CRLF（保持整页 CRLF 风格）
let js=fs.readFileSync(BLOCK,'utf8').replace(/\r\n/g,'\n').replace(/\n/g,'\r\n');
const block='<script id="'+ID+'">\r\n'+js+'</script>';

const idx=html.lastIndexOf('</body>');
if(idx<0){console.log('NO_BODY');process.exit(4)}
const next=html.slice(0,idx)+block+'\r\n'+html.slice(idx);

// 精确验证：剥离 block+\r\n 后必须等于备份
const a=next.indexOf('<script id="'+ID+'">');
const b=next.indexOf('</script>',a)+9;
const stripped=next.slice(0,a)+next.slice(b+2);
if(stripped!==bak){console.log('STRIPPED_NOT_EQUAL_ABORT diff='+(stripped.length-bak.length));process.exit(5)}

fs.writeFileSync(FILE,next,'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('STRIPPED_EQUALS_BAK=true');
console.log('WROTE bytes='+Buffer.byteLength(out,'utf8'));
console.log('loneLF='+(out.match(/(^|[^\r])\n/g)||[]).length);
console.log('blockUnique='+((out.match(new RegExp('<script id="'+ID+'">','g'))||[]).length));
console.log('md5='+require('crypto').createHash('md5').update(Buffer.from(out,'utf8')).digest('hex'));
