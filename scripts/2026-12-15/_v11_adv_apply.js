const fs = require('fs'), crypto = require('crypto');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const SRC = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v8_adv_block.js';
const BAK = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v11_adv_20261214/index.html';
const md5 = b => crypto.createHash('md5').update(Buffer.from(b, 'utf8')).digest('hex');

// ②环三轴证据概览：X 三源信号、Z 十维读数去掉前 4/5 截取，全量列出
const OX = "xMine.slice(0,4).map(function(v){return v.n+':'+v.sv})";
const NX = "xMine.map(function(v){return v.n+':'+v.sv})";
const OZ = "zMine.slice(0,5).map(function(r){return r.dim+' '+r.score})";
const NZ = "zMine.map(function(r){return r.dim+' '+r.score})";

function apply(file, label) {
  const s = fs.readFileSync(file, 'utf8');
  const cnt = (s.split(OX).length - 1) + (s.split(OZ).length - 1);
  if (s.split(OX).length - 1 !== 1 || s.split(OZ).length - 1 !== 1) {
    throw new Error(label + ' anchor count not exactly 1: OX=' + (s.split(OX).length - 1) + ' OZ=' + (s.split(OZ).length - 1));
  }
  const out = s.split(OX).join(NX).split(OZ).join(NZ);
  fs.writeFileSync(file, out, 'utf8');
  console.log(label + ' md5=' + md5(out) + ' bytes=' + Buffer.byteLength(out, 'utf8'));
}
apply(ADV, 'ADV ');
apply(SRC, 'SRC ');

// 反向还原 === 备份，证明仅此两处变更、其余字节逐字保真
const bak = fs.readFileSync(BAK, 'utf8');
const cur = fs.readFileSync(ADV, 'utf8');
const back = cur.split(NX).join(OX).split(NZ).join(OZ);
console.log('BACK_EQ_BAK=' + (back === bak));
if (back !== bak) { console.log('FAIL reverse restore'); process.exit(1); }
console.log('RESULT OK');
