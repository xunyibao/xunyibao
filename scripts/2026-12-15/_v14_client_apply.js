const fs = require('fs'), crypto = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BAK = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v14_client_20261214/index.html';
const md5 = b => crypto.createHash('md5').update(Buffer.from(b, 'utf8')).digest('hex');

// V14: 去掉 V13 ①环 shown>=20 截断，逐题作答全量渲染（与顾问端①环一致）
const OLD = '        if(shown>=20)return;\r\n';

const s = fs.readFileSync(CLI, 'utf8');
const cnt = s.split(OLD).length - 1;
if (cnt !== 1) throw new Error('anchor count=' + cnt + ' (expect 1)');
const out = s.split(OLD).join('');
fs.writeFileSync(CLI, out, 'utf8');
console.log('CLIENT md5=' + md5(out) + ' bytes=' + Buffer.byteLength(out, 'utf8'));

// 反向还原 === 备份，证明仅此一处删除、其余逐字保真
const bak = fs.readFileSync(BAK, 'utf8');
const back = out.replace('        shown++;\r\n', '        if(shown>=20)return;\r\n        shown++;\r\n');
console.log('BACK_EQ_BAK=' + (back === bak));
if (back !== bak) { console.log('FAIL reverse restore'); process.exit(1); }
console.log('RESULT OK');
