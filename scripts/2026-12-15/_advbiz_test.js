// V4 顾问端业务总览 · 专项测试（含变异零假绿）
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BAK = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advbiz_v4_20261214/advisor.html';
const rawHtml = fs.readFileSync(SRC, 'utf8'), bak = fs.readFileSync(BAK, 'utf8');
const _v8a = rawHtml.indexOf('<script id="advChainScript">');
const html = _v8a >= 0 ? (rawHtml.slice(0, _v8a) + rawHtml.slice(rawHtml.indexOf('</script>', _v8a) + 9).replace(/^\r\n/, '')) : rawHtml;
const md5 = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);
let P = 0, F = 0;
function ok(c, n) { if (c) { P++; console.log('PASS ' + n); } else { F++; console.log('FAIL ' + n); } }

const tag = '<script id="advBizOverviewScript">';
const bs = html.indexOf(tag), be = html.indexOf('</script>', bs) + 9;
const inj = html.slice(bs + tag.length, be - 9);
let stripped = html.slice(0, bs) + html.slice(be);
// 兼容 V5 追加块（客户自测基础信息与干预）：剥离后再与 V4 备份比
const v5a = stripped.indexOf('<script id="advSelfAssessScript">');
if (v5a >= 0) { const v5b = stripped.indexOf('</script>', v5a) + 9; stripped = stripped.slice(0, v5a) + stripped.slice(v5b); }
const v6a = stripped.indexOf('<script id="advSideScrollScript">');
if (v6a >= 0) { const v6b = stripped.indexOf('</script>', v6a) + 9; stripped = stripped.slice(0, v6a) + stripped.slice(v6b); }
const v7a = stripped.indexOf('<script id="advSideLayoutScript">');
if (v7a >= 0) { const v7b = stripped.indexOf('</script>', v7a) + 9; stripped = stripped.slice(0, v7a) + stripped.slice(v7b); }

// ---- 原字节逐字保留 / 插入点 / CRLF ----
ok(stripped === bak, 'T1 去 V4+V5 块后与备份逐字全等');
ok((html.match(/advBizOverviewScript/g) || []).length === 1, 'T2 V4 注入块唯一');
ok(bs === bak.lastIndexOf('</body>'), 'T3 插入点紧邻真实 </body>(lastIndexOf)');
ok(html.slice(bs - 9, bs) === '</script>', 'T4 前一串为 </script> 锚点');
ok((html.match(/(^|[^\r])\n/g) || []).length === 0, 'T5 CRLF 保真 loneLF=0');
ok(md5(bak) === 'ca7c0fd1', 'T6 回滚备份指纹 ca7c0fd1');

// ---- 整页 script 编译 ----
const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0, bad = 0;
while ((m = re.exec(html))) { i++; try { new vm.Script(m[1]); } catch (e) { bad++; console.log('BAD#' + i + ':' + e.message); } }
ok(i === (bak.match(/<\/script>/g) || []).length + 4, 'T7 script 块数 +4 (V4+V5+V6+V7) (' + i + ')');
ok(bad === 0, 'T8 整页 script 编译 bad=0');

// ---- 挂载与幂等 ----
ok(inj.indexOf('advBizRoot') >= 0, 'M1 五卡容器 advBizRoot');
ok(inj.indexOf('painting=false') >= 0 && inj.indexOf('key===lastKey') >= 0, 'M2 防重入 + 内容相同不写');
ok(inj.indexOf('MutationObserver') < 0, 'M3 无 MutationObserver 死循环');
ok(inj.indexOf("hubRepaint=function") >= 0 && inj.indexOf("buildNav=function") >= 0, 'M4 叠加包装 hubRepaint/buildNav');
ok(inj.indexOf('hubMount') < 0 && inj.indexOf('v2PaintCont') < 0 && inj.indexOf('advRptIsoSet') < 0, 'M5 不跨 IIFE 引用 V1/V2/V3 私有函数');

// ---- 五卡口径 ----
const cards = [
  ['① 报告与进程', 'cqCount(c)', "advBizGo(\\'assess\\',\\'qtest\\')"],
  ['② 预约与活动', 'b.pend', "advBizGo(\\'workqueue\\',\\'booking\\')"],
  ['③ 码全流程', "advBizCode(\\'product\\')", '服务次数码'],
  ['④ 审核与二次确认', 'a.pending_review', '二次确认'],
  ['⑤ 家庭索引与管理', 'f.groups', "advBizGo(\\'clients\\',\\'family\\')"]
];
cards.forEach(function (c, n) {
  ok(inj.indexOf(c[0]) >= 0, 'C' + (n + 1) + 'a 卡片标题 ' + c[0]);
  ok(inj.indexOf(c[1]) >= 0, 'C' + (n + 1) + 'b 真源取数 ' + c[1]);
  ok(inj.indexOf(c[2]) >= 0, 'C' + (n + 1) + 'c 直达入口 ' + c[2]);
});

// ---- 不变量：真源函数只读调用，不改原逻辑 ----
for (const s of ['fhesGroupsOf', 'famAliveMembers', 'consMemberKinds', 'pcTab', 'pcShowRoleHistory', 'profOpen', 'mgGo', 'switchPage', 'audits'])
  ok(inj.indexOf(s) >= 0, 'INV 真源引用 ' + s);
ok(inj.indexOf('submitReview=') < 0 && inj.indexOf('auditStatus=') < 0 && inj.indexOf('pcGenerate=') < 0, 'INV 不改审核/发码真源');
for (const s of ['advHubRptIsoScript', 'advHubV2Script', 'advClientHubScript', 'FHES_QUANT', 'CH_DEMO_GATE', '顾问内部诊断'])
  ok(html.indexOf(s) >= 0, 'INV 保留 ' + s);
ok((html.match(/advHubRptIsoScript/g) || []).length === 1, 'INV V3 块 ×1');
ok((html.match(/advHubV2Script/g) || []).length === 1, 'INV V2 块 ×1');
ok((html.match(/advHubRoot/g) || []).length >= 4, 'INV V1 块 ×3 + V4/V5 挂载引用');

// ---- 变异零假绿：断言必须捕获真实破坏 ----
function checkCount(s) { return s.indexOf("if(b.status==='pending')o.pend++") >= 0 && s.indexOf("if(b.kind==='wendao_salon')o.salon++") >= 0; }
ok(checkCount(inj), 'BASE 计数取自 state.books 真分支');
const mut1 = inj.replace("if(b.status==='pending')o.pend++", "if(false)o.pend++");
ok(!checkCount(mut1), 'MUT1 假计数(写死/删分支)被断言捕获');

function checkGo(s) { return s.indexOf('window.advBizGo=function(p,t)') >= 0 && s.indexOf("typeof mgGo==='function')mgGo(p,t") >= 0; }
ok(checkGo(inj), 'BASE 直达入口走 mgGo 真源');
const mut2 = inj.split('window.advBizGo').join('window.advBizGoMUT');
ok(!checkGo(mut2), 'MUT2 直达入口被改名可检出');

function checkWrap(s) { return s.indexOf('if(origRepaint)hubRepaint=function()') >= 0 && s.indexOf('if(origBuild)buildNav=function()') >= 0; }
ok(checkWrap(inj), 'BASE 包装链存在');
const mut3 = inj.replace('if(origRepaint)hubRepaint=function()', 'if(false)hubRepaint=function()');
ok(!checkWrap(mut3), 'MUT3 去掉 hubRepaint 包装可检出');

function checkCards(s) { return ['① 报告与进程', '② 预约与活动', '③ 码全流程', '④ 审核与二次确认', '⑤ 家庭索引与管理'].every(function (x) { return s.indexOf(x) >= 0; }); }
ok(checkCards(inj), 'BASE 五卡齐全');
const mut4 = inj.replace('⑤ 家庭索引与管理', '⑤ 已删除');
ok(!checkCards(mut4), 'MUT4 缺家庭索引卡可检出');

console.log('==== RESULT: ' + P + ' PASS / ' + F + ' FAIL ====');
process.exit(F ? 1 : 0);
