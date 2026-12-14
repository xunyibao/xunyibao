// 修复顾问端 IIFE 语法错误（展示分层版引入、四段式继承）
// 坏：escHtml(q.note)+'</div>';})\r\n      +'</div>';})()
// 好：escHtml(q.note)+'</div>';})()
const fs = require('fs'), crypto = require('crypto');
const P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
const BASE = 'b4701ea62e67f540b120e204dc0ebdb2';

const raw = fs.readFileSync(P);
if (md5(raw) !== BASE) throw new Error('BASE md5 mismatch: ' + md5(raw));

const h = raw.toString('utf8');
const bad = "escHtml(q.note)+'</div>';})\r\n      +'</div>';})()";
const good = "escHtml(q.note)+'</div>';})()";
const c = h.split(bad).length - 1;
if (c !== 1) throw new Error('bad fragment count != 1: ' + c);

const out = h.replace(bad, good);
// 校验：修复后 good 片段出现 1 次，坏片段 0 次
if ((out.split(good).length - 1) !== 1) throw new Error('post-fix good count != 1');
if (out.indexOf(bad) >= 0) throw new Error('post-fix bad still present');
// CRLF 保真：loneLF 应为 0
const loneLF = (out.match(/(?<!\r)\n/g) || []).length;
if (loneLF !== 0) throw new Error('loneLF introduced: ' + loneLF);

fs.writeFileSync(P, Buffer.from(out, 'utf8'));
console.log('FIXED -> ' + md5(Buffer.from(out, 'utf8')) + ' bytes=' + Buffer.byteLength(out, 'utf8') + ' loneLF=' + loneLF);
