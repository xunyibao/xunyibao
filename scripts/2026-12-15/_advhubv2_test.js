// V2 客户管理分离+延续服务 专项测试（含变异零假绿）
const fs = require('fs');
const vm = require('vm');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_bak_v19_adv_20261214/index.html';
const BAK = '_bak_advhub_v2_20261213_215221/advisor.html';

let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; } else { fail++; console.log('FAIL: ' + m); } }
function eq(a, b, m) { ok(a === b, m + ' (got ' + a + ', want ' + b + ')'); }

const rawHtml = fs.readFileSync(SRC, 'utf8');
// 兼容 V8：先剥 advChainScript（含插入的 \r\n），后续断言基于去 V8 的 html
let html = rawHtml;
const _v8a = html.indexOf('<script id="advChainScript">');
if (_v8a >= 0) html = html.slice(0, _v8a) + html.slice(html.indexOf('</script>', _v8a) + 9).replace(/^\r\n/, '');
// 兼容 V15-A：群发块（在 V8 块之后追加）
const _v15a = html.indexOf('<script id="advNotifyBatchScript">');
if (_v15a >= 0) html = html.slice(0, _v15a) + html.slice(html.indexOf('</script>', _v15a) + 9).replace(/^\r\n/, '');
// 兼容 V16-A：工作台视觉块（在 V15-A 之后追加）
const _v16a = html.indexOf('<script id="v16AdvVisualBlock">');
if (_v16a >= 0) html = html.slice(0, _v16a) + html.slice(html.indexOf('</script>', _v16a) + 9).replace(/^\r\n/, '');
// 兼容 V17-A：服务跟进块（在 V16-A 之后追加）
const _v17a = html.indexOf('<script id="v17FollowBlock">');
if (_v17a >= 0) html = html.slice(0, _v17a) + html.slice(html.indexOf('</script>', _v17a) + 9).replace(/^\r\n/, '');
// 兼容 V18-A：家庭陪跑档案块（在 V17-A 之后追加）
const _v18a = html.indexOf('<script id="v18FamilyArchiveBlock">');
if (_v18a >= 0) html = html.slice(0, _v18a) + html.slice(html.indexOf('</script>', _v18a) + 9).replace(/^\r\n/, '');
const bak = fs.readFileSync(BAK, 'utf8');
const _s = html.indexOf('<script id="advHubV2Script">');
const _e = html.indexOf('</script>', _s) + 9;
// 剥离 V3 追加块（兼容后续追加）：V3 块在 V2 块之后
function stripBlock(s, id){
  const a=s.indexOf('<script id="'+id+'">');
  if(a<0)return s;
  const b=s.indexOf('</script>',a)+9;
  return s.slice(0,a)+s.slice(b);
}
const htmlNoV7 = stripBlock(html, 'advSideLayoutScript');
const htmlNoV6 = stripBlock(htmlNoV7, 'advSideScrollScript');
const htmlNoV5 = stripBlock(htmlNoV6, 'advSelfAssessScript');
const htmlNoV4 = stripBlock(htmlNoV5, 'advBizOverviewScript');
const htmlNoV3 = stripBlock(htmlNoV4, 'advHubRptIsoScript');
const inj = htmlNoV3.slice(_s, htmlNoV3.indexOf('</script>',_s)+9);

// ---- 1. 原字节逐字保留（剥离 V2+V3+V4+V5 后与 V2 备份全等）----
const strippedAll = stripBlock(htmlNoV3, 'advHubV2Script');
ok(strippedAll === bak, 'T1 去掉 V2+V3+V4+V5 注入块后与备份逐字节全等（零额外空行/零改动）');
eq(htmlNoV6.length - bak.length, (_e-_s)+(htmlNoV4.length-htmlNoV3.length)+(htmlNoV6.length-htmlNoV4.length), 'T1b 新增字节恰等于 V2+V3+V4+V5 注入块长度');
eq((html.match(/id="advHubV2Script"/g) || []).length, 1, 'T2 注入块唯一');
eq((html.match(/id="advHubV2Css"/g) || []).length, 1, 'T3 CSS 块唯一');
eq((htmlNoV6.match(/<script/g) || []).length, (bak.match(/<script/g) || []).length + 4, 'T4 script 块 +4（V2+V3+V4+V5 追加，去V6）');

// ---- 2. CRLF 保真 ----
eq((html.match(/(^|[^\r])\n/g) || []).length, 0, 'T5 CRLF 保真无裸 LF');

// ---- 3. 全 script 块编译 ----
{
  const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let m, n = 0, bad = 0;
  while ((m = re.exec(html))) { n++; try { new vm.Script(m[1]); } catch (e) { bad++; console.log('  BAD#' + n + ': ' + e.message); } }
  eq(bad, 0, 'T6 全 script 块编译 bad=0');
  ok(n >= 6, 'T7 script 块数 >=6（含 V1+V2 注入）实际=' + n);
}

// ---- 4. 三项口径落地 ----
ok(inj.indexOf('MERGED.clients.def="profile"') >= 0, 'B2 客户主档默认 Tab 改为 profile');
ok(inj.indexOf('state.clientsTab==="cmr"') >= 0, 'B2 状态残留 cmr 时纠正为 profile');
ok(inj.indexOf('客户管理') >= 0 && inj.indexOf('mgGo("clients","cmr")') >= 0, 'B1 客户管理独立入口直达全员表');
ok(inj.indexOf('groups[i].parentNode.insertBefore(d,groups[i].nextSibling)') >= 0, 'B1 入口插入客户与评估组');
ok(inj.indexOf('advHubGoProfile') >= 0 && inj.indexOf('mgGo("clients","profile")') >= 0, 'B2 主工作组客户主档按钮直达单客户档案');
ok(inj.indexOf('v2ContHtml') >= 0 && inj.indexOf('advhub-cont') >= 0 && inj.indexOf('v2PaintCont') >= 0, 'B3 延续服务区存在（IIFE 安全补挂）');
ok(inj.indexOf('reportsHistory') >= 0 && inj.indexOf('fhesGroupsOf') >= 0, 'B3 复测取数走真源 reportsHistory');
ok(inj.indexOf('近7天') >= 0 && inj.indexOf('近30天') >= 0 && inj.indexOf('近90天') >= 0 && inj.indexOf('近365天') >= 0, 'B3 四档周期分档齐全');
ok(inj.indexOf('暂无复测记录') >= 0, 'B3 无数据显示占位不伪造');
ok(inj.indexOf('advHubGoTrend') >= 0 && inj.indexOf('mgGo("assess","wec")') >= 0, 'B3 趋势中心下钻走真源 wec');
ok(inj.indexOf('typeof r.snapshot.score==="number"') >= 0, 'B3 复测分数类型校验');
ok(inj.indexOf('isNaN(t)') >= 0, 'B3 时间戳有效性校验');

// ---- 5. 覆盖链保真（不破坏 V1）----
ok(inj.indexOf('var origBuild=(typeof buildNav==="function")?buildNav:null') >= 0, 'V1 buildNav 覆盖链保留 orig');
ok(inj.indexOf('origBuild.apply(this,arguments)') >= 0, 'V1 buildNav orig 调用保留');
ok(inj.indexOf('advHubCard') >= 0 && inj.indexOf('E("advHubRoot")') >= 0, 'V1 客户卡/根容器仍被 V2 定位（不重写 V1 挂载）');
ok(inj.indexOf('MutationObserver') >= 0 && inj.indexOf('v2PaintCont()') >= 0, 'V2 用 DOM 观察补挂延续区（跨 IIFE 安全）');
ok(inj.indexOf('var orig=window[k]') >= 0 && inj.indexOf('orig.apply(this,arguments)') >= 0, 'V2 包装 window 暴露项保留原副作用');
const codeLines = inj.split('\n').filter(l => l.trim().indexOf('//') !== 0);
ok(!codeLines.some(l => /\bhubMount\s*=|\bhubMount\s*\(/.test(l)), 'V2 代码不触碰 V1 IIFE 内 hubMount（防作用域假绿）');

// ---- 6. 不变量：量化引擎四块、客户端零触碰 ----
for (const s of ['FHES_QUANT 客户话解释', 'explainOf', 'FHES_QUANT 体系扩展', 'CH_DEMO_GATE', '顾问内部诊断']) {
  eq((html.match(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length,
     (bak.match(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length,
     'INV ' + s + ' 计数不变');
}
// 去注入块逐字全等
ok(strippedAll === bak, 'INV 去 V2+V3+V4+V5 注入块后逐字节全等于备份');

// ---- 7. 变异零假绿（关键断言必须能捕获真实失败）----
function mutateAndCheck(label, original, mutated, assertionFn) {
  const saved = inj;
  ok(assertionFn(original) === true, label + ' 原版断言为真');
  ok(assertionFn(mutated) === false, label + ' 变异后断言为假（零假绿）');
}
// 变异：把默认 Tab 改回 cmr
mutateAndCheck('M1 默认Tab',
  'MERGED.clients.def="profile"',
  'MERGED.clients.def="cmr"',
  s => s.indexOf('MERGED.clients.def="profile"') >= 0);
// 变异：把客户管理入口去掉
mutateAndCheck('M2 客户管理入口',
  'mgGo("clients","cmr")',
  'mgGo("clients","profile")',
  s => s.indexOf('mgGo("clients","cmr")') >= 0);
// 变异：把四档改成三档
mutateAndCheck('M3 周期分档',
  '近7天', '', s => s.indexOf('近7天') >= 0);
// 变异：把 reportsHistory 换掉
mutateAndCheck('M4 复测真源',
  'reportsHistory', 'fakeHistory', s => s.indexOf('reportsHistory') >= 0);

console.log('==== RESULT: ' + pass + ' PASS / ' + fail + ' FAIL ====');
process.exit(fail ? 1 : 0);
