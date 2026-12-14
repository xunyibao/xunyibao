// P1 剥离校验：按 id 精确剥离两个追加块，验证与备份逐字节全等
// 用法: node _p1_strip.js <被剥离文件> <styleId> <scriptId> <备份文件> [输出基线文件]
const fs=require('fs'),crypto=require('crypto');
const [file,cssId,scriptId,backup,outFile]=process.argv.slice(2);
if(!file||!cssId||!scriptId||!backup){console.error('USAGE node _p1_strip.js <file> <cssId> <scriptId> <backup> [out]');process.exit(2)}
const md5=b=>crypto.createHash('md5').update(Buffer.isBuffer(b)?b:Buffer.from(b)).digest('hex');
let s=fs.readFileSync(file,'utf8');
const cssStart='<style id="'+cssId+'">',cssEnd='</style>';
const scriptStart='<script id="'+scriptId+'">',scriptEnd='</script>';
// 块结构：NL + css + NL + script + NL；整段从 css 前导 CRLF 到 script 后 CRLF
const a=s.indexOf(cssStart);
if(a<0)throw new Error('NO_CSS '+cssId);
const scriptA=s.indexOf(scriptStart,a);
const scriptEndIdx=s.indexOf(scriptEnd,scriptA)+scriptEnd.length;
if(scriptA<0||scriptEndIdx<scriptEnd.length)throw new Error('NO_SCRIPT '+scriptId);
// 起点：cssStart 前的 CRLF（2 字节）；终点：scriptEnd 后的 CRLF（2 字节）
let start=a, end=scriptEndIdx;
if(start>=2&&s.slice(start-2,start)==='\r\n')start-=2;
if(s.slice(end,end+2)==='\r\n')end+=2;
s=s.slice(0,start)+s.slice(end);
const back=fs.readFileSync(backup);
const sb=Buffer.from(s,'utf8');
const eq=sb.equals(back);
console.log('STRIP_EQ',eq?'TRUE':'FALSE',md5(sb),md5(back),'removed=',(scriptEndIdx+2)-(a-2),'loneLF=',(s.match(/(?<!\r)\n/g)||[]).length);
if(outFile){fs.writeFileSync(outFile,s,'utf8');console.log('BASELINE_WRITTEN',outFile)}
process.exit(eq?0:1);
