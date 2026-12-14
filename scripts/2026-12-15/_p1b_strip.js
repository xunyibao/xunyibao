// P1b 剥离：整段注释锚区间（含首尾 CRLF）切除，验证回到基线逐字节全等
const fs=require('fs'),crypto=require('crypto');
const [,,file,backup,out]=process.argv;
const START='<!--P1B_START-->',END='<!--P1B_END-->';
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
const s=fs.readFileSync(file);
const sIdx=Buffer.from('\r\n'+START+'\r\n');
const eIdx=Buffer.from(END+'\r\n');
const a=s.indexOf(sIdx);
const b=s.indexOf(eIdx);
if(a<0||b<0){console.log('NO_BLOCK a=',a,'b=',b);process.exit(2)}
const stripped=Buffer.concat([s.slice(0,a),s.slice(b+eIdx.length)]);
const back=fs.readFileSync(backup);
console.log('STRIP_EQ',stripped.equals(back),'stripped=',md5(stripped),'backup=',md5(back),
  'removedBytes=',s.length-stripped.length,
  'loneLF_stripped=',(stripped.toString('utf8').match(/(?<!\r)\n/g)||[]).length);
if(out)fs.writeFileSync(out,stripped);
