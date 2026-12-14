/*
 * 客户端 C 级 8 项演示通道 — 动码（2026-12-13）
 * 在 chatModelScript 的 IIFE 内、window.chatModelExplain 导出前注入独立块。
 * CRLF 保真；不改原种子、不改原判据、不改顾问端、不部署。
 */
const fs = require('fs'), c = require('crypto');
const TARGET = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BASE_MD5 = 'a343dde8a9f386c0b67111eb91eb65d2';
const md5 = b => c.createHash('md5').update(b).digest('hex');
const R = '\r\n';

let buf = fs.readFileSync(TARGET);
if (md5(buf) !== BASE_MD5) { console.error('ABORT: 真源 md5 != 基线，停手对账'); process.exit(1); }
let html = buf.toString('utf8');
if (html.includes('CH_DEMO_GATE')) { console.error('ABORT: 已存在 CH_DEMO_GATE，拒绝重复注入'); process.exit(1); }

const anchor = 'window.chatModelExplain=chModelExplain;';
const idx = html.indexOf(anchor);
if (idx < 0) { console.error('ABORT: 未找到导出锚点'); process.exit(1); }
// 确认锚点在 chatModelScript 块内
const cmStart = html.indexOf('<script id="chatModelScript">');
const cmEnd = html.indexOf('</script>', cmStart);
if (!(idx > cmStart && idx < cmEnd)) { console.error('ABORT: 锚点不在 chatModelScript 块内'); process.exit(1); }

const block = [
'/* === CH_DEMO_GATE 演示通道（独立注入块 · 后定义覆盖 · 2026-12-13） === '+R,
'   仅白名单占位项在开关 on 时放行；真实 C 级/非白名单仍走原红线。'+R,
'   一键中和：CH_DEMO_GATE.set(false)。不改原种子、不改原判据、不伪造 evidence。 */'+R,
'var CH_DEMO_GATE={' +R,
'  on:true,' +R,
"  tag:'【演示·非生效规则】'," +R,
'  ids:{S07:1,S14:1,S15:1,S21:1,S24:1,S25:1,S29:1,S30:1},' +R,
'  content:{' +R,
"    S07:{path:['气','形'],breakKey:'形气先后',layer:['皮肤状态']}," +R,
"    S14:{path:['气','作息'],breakKey:'气弱偏嗜',layer:['饮食状态']}," +R,
"    S15:{path:['神','压力'],breakKey:'神弱趋瘾',layer:['行为倾向']}," +R,
"    S21:{path:['气','作息'],breakKey:'气弱在先',layer:['口腔状态']}," +R,
"    S24:{path:['气','代谢'],breakKey:'气弱代谢',layer:['体重状态']}," +R,
"    S25:{path:['气','形'],breakKey:'气形在先',layer:['毛发状态']}," +R,
"    S29:{path:['神','压力'],breakKey:'神弱依赖',layer:['行为倾向']}," +R,
"    S30:{path:['空','信息环境'],breakKey:'空维过载',layer:['信息状态']}" +R,
'  },' +R,
'  set:function(v){this.on=!!v;return this.on;}' +R,
'};' +R,
'window.CH_DEMO_GATE=CH_DEMO_GATE;' +R,
'var _chBaseExplain=chModelExplain;' +R,
'chModelExplain=function(sid,ctx){' +R,
'  var ex=_chBaseExplain(sid,ctx);' +R,
"  if(!CH_DEMO_GATE.on||!CH_DEMO_GATE.ids[String(sid)]||!ex||ex.compliance!=='not_eligible')return ex;" +R,
'  var dc=CH_DEMO_GATE.content[String(sid)]||{};' +R,
"  var path=(dc.path||[]).join('、')||'相关生活状态';" +R,
"  var brk=dc.breakKey||'逾常';" +R,
"  var lay=(dc.layer||[]).join('、')||'生活状态';" +R,
"  var txt='该异常从诱因与断点来看，与'+path+'相关，断点在'+brk+'，显化于'+lay+'；'+CH_ME_DISCLAIM;" +R,
"  var view=(ctx&&ctx.view_mode==='client')?'client':'consultant';" +R,
'  var g=chModelSanitize(txt,view);' +R,
'  if(!g.ok)return ex;' +R,
"  var rules=(typeof chModelLiveRules==='function')?chModelLiveRules():CH_MODEL_RULES_SEED;" +R,
'  var rule=null;' +R,
'  for(var i=0;i<rules.length;i++){if(String(rules[i].c)===String(sid)){rule=rules[i];break;}}' +R,
'  ex.ok=true;ex.compliance=\'demo\';ex.demo=true;ex.evidence=\'C\';ex.caseIds=[];' +R,
'  ex.ruleId=String(sid);ex.version=rule?(rule.version||0):0;' +R,
'  ex.text=g.text.replace(CH_ME_DISCLAIM,CH_DEMO_GATE.tag+CH_ME_DISCLAIM);' +R,
'  return ex;' +R,
'};' +R,
'/* === END CH_DEMO_GATE === */' +R,
R
].join('');

const out = html.slice(0, idx) + block + html.slice(idx);
const nb = Buffer.from(out, 'utf8');
// CRLF 保真核验：注入前后 loneLF 数应相等（注入块全用 CRLF）
const loneLF = s => (s.match(/(?<!\r)\n/g) || []).length;
if (loneLF(out) !== loneLF(html)) { console.error('ABORT: 行尾被破坏（loneLF 变化）'); process.exit(1); }
fs.writeFileSync(TARGET, nb);
console.log('APPLIED');
console.log('before md5=' + BASE_MD5 + ' bytes=' + buf.length);
console.log('after  md5=' + md5(nb) + ' bytes=' + nb.length);
console.log('delta  bytes=' + (nb.length - buf.length));
