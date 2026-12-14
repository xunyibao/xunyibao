// P1b+P2 ADV 剥离：从文件移除块，校验与备份逐字节全等
const fs=require('fs');
const FILE=process.argv[2],BACK=process.argv[3],OUT=process.argv[4];
const START='<!--P1BP2ADV_START-->',END='<!--P1BP2ADV_END-->';
let s=fs.readFileSync(FILE,'utf8');
const a=s.indexOf(START),b=s.indexOf(END)+END.length;
if(a<0||b<END.length)throw new Error('NO_ADV_BLOCK');
let from=a,to=b;
if(from>=2&&s.slice(from-2,from)==='\r\n')from-=2;
if(s.slice(to,to+2)==='\r\n')to+=2;
const stripped=s.slice(0,from)+s.slice(to);
const back=fs.readFileSync(BACK,'utf8');
const eq=stripped===back;
const lone=(stripped.match(/(?<!\r)\n/g)||[]).length;
const md5=x=>require('crypto').createHash('md5').update(x).digest('hex');
console.log('STRIP_EQ',eq,'md5=',md5(stripped),'back=',md5(back),'loneLF=',lone,'removed=',s.length-stripped.length);
if(OUT)fs.writeFileSync(OUT,stripped,'utf8');
if(!eq)process.exit(1);
