// V9 全量放宽：改客户端 fhesSpecUpScript 内 buildSpecAns 的三层截取为全量。
// 只改 3 处锚点，其余字节逐字保留；改前核验 md5/锚点唯一，改后验证差异仅为这 3 处。
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v9full_client_20261214/index.html';
const md5=b=>crypto.createHash('md5').update(Buffer.from(b,'utf8')).digest('hex');

let html=fs.readFileSync(FILE,'utf8');
const bak=fs.readFileSync(BAK,'utf8');
if(html!==bak){console.log('SOURCE_MISMATCH_ABORT md5='+md5(html));process.exit(3)}
if(md5(html)!=='c5084dcd3dd3b2a113a087978f8d2b21'){console.log('MD5_ANCHOR_ABORT '+md5(html));process.exit(4)}

// 三处精确替换（V8 块内 buildSpecAns）
const reps=[
  // 1) 份数：slice(0,3) -> 全部
  ["var ids=Object.keys(sheets).slice(0,3),out=[];",
   "var ids=Object.keys(sheets),out=[];"],
  // 2) 题数：slice(0,12) -> 全部
  ["var ans=rec.ans||{},items=[],keys=Object.keys(ans).slice(0,12);",
   "var ans=rec.ans||{},items=[],keys=Object.keys(ans);"],
  // 3) 文本：clip 截断 -> 仅空白归一化不截长
  ["qt:clip(qt,40),v:clip(v,60)",
   "qt:clip(qt,0),v:clip(v,0)"]
];

let next=html;
for(const [from,to] of reps){
  const cnt=next.split(from).length-1;
  if(cnt!==1){console.log('ANCHOR_NOT_UNIQUE cnt='+cnt+' :: '+from);process.exit(5)}
  next=next.split(from).join(to);
}

// 验证：差异仅限这 3 处（把 new 反向还原应 === bak）
let back=next;
for(const [from,to] of reps){
  const cnt=back.split(to).length-1;
  if(cnt!==1){console.log('REVERSE_ANCHOR_NOT_UNIQUE cnt='+cnt+' :: '+to);process.exit(6)}
  back=back.split(to).join(from);
}
if(back!==bak){console.log('ROUNDTRIP_NOT_EQUAL_ABORT');process.exit(7)}

fs.writeFileSync(FILE,next,'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('ROUNDTRIP_EQUALS_BAK=true (仅 3 处锚点变更)');
console.log('old_md5=c5084dcd3dd3b2a113a087978f8d2b21');
console.log('new_md5='+md5(out));
console.log('new_bytes='+Buffer.byteLength(out,'utf8'));
console.log('loneLF='+(out.match(/(^|[^\r])\n/g)||[]).length);
console.log('fhesSpecUpScript_uniq='+((out.match(/<script id="fhesSpecUpScript">/g)||[]).length));
