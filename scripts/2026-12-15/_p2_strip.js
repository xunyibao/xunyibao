// P2 剥离：从文件移除 P2 块，校验与备份逐字节全等
const fs=require('fs');
const FILE=process.argv[2],BACK=process.argv[3],OUT=process.argv[4];
const START='<!--P2_START-->',END='<!--P2_END-->';
let s=fs.readFileSync(FILE,'utf8');
const a=s.indexOf(START),b=s.indexOf(END)+END.length;
if(a<0||b<END.length)throw new Error('NO_P2_BLOCK');
let from=a,to=b;
// 向前吃掉块前的 \r\n，向后吃掉块后的 \r\n（注入块以 \r\n 开头、\r\n 结尾）
if(from>=2&&s.slice(from-2,from)==='\r\n')from-=2;
if(s.slice(to,to+2)==='\r\n')to+=2;
const stripped=s.slice(0,from)+s.slice(to);
const back=fs.readFileSync(BACK,'utf8');
const eq=stripped===back;
const lone=(stripped.match(/(?<!\r)\n/g)||[]).length;
console.log('STRIP_EQ',eq,'md5=',require('crypto').createHash('md5').update(stripped).digest('hex'),'back=',require('crypto').createHash('md5').update(back).digest('hex'),'loneLF=',lone,'removed=',s.length-stripped.length);
if(OUT)fs.writeFileSync(OUT,stripped,'utf8');
if(!eq)process.exit(1);
