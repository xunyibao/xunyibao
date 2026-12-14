const fs=require('fs'),crypto=require('crypto');
const FILE=process.argv[2],MARK=process.argv[3],BACKUP=process.argv[4];
if(!FILE||!MARK||!BACKUP)throw new Error('usage: node _v22_guide_strip.js FILE MARK BACKUP');
const s=fs.readFileSync(FILE,'utf8');
const re=new RegExp('\\r?\\n<style id="'+MARK+'Css">[\\s\\S]*?<\\/script>\\r?\\n','g');
const stripped=s.replace(re,'');
const back=fs.readFileSync(BACKUP);
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
const sb=Buffer.from(stripped,'utf8');
console.log('STRIP_EQ',sb.equals(back),md5(sb),md5(back),'removedChars=',s.length-stripped.length,'loneLF=',(stripped.match(/(?<!\r)\n/g)||[]).length);
if(process.argv[5]){fs.writeFileSync(process.argv[5],sb);console.log('WROTE',process.argv[5]);}
