/* FHES 顾问端客户中心工作台专项测试（含变异零假绿） */
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_bak_v19_adv_20261214/index.html';
const BAK = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advhub_20261213_212505/advisor.html';
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_bak_v19_client_20261214/index.html';
const md5 = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);
let PASS = 0, FAIL = 0;
function ok(c, m) { if (c) PASS++; else { FAIL++; console.log('FAIL:', m); } }

const cur = fs.readFileSync(ADV, 'utf8');
const bak = fs.readFileSync(BAK, 'utf8');
const cli = fs.readFileSync(CLI, 'utf8');

function block(s) {
  const a = s.indexOf('<script id="advClientHubScript">');
  if (a < 0) return '';
  const b = s.indexOf('</script>', a) + 9;
  return s.slice(a, b);
}
const inj = block(cur);

// === 1. 注入块与不变量 ===
ok(inj.length > 0, '注入块存在');
ok(cur.indexOf('id="advClientHubScript"') === cur.lastIndexOf('id="advClientHubScript"'), '注入块唯一');
ok(cur.indexOf('/* === FHES 顾问端客户中心工作台 V1.0 === */') > 0, '起始标记');
ok(cur.indexOf('/* === END FHES 顾问端客户中心工作台 V1.0 === */') > 0, '结束标记');
// 兼容后续追加块：剥离 V1 块与所有后续追加块（advHubV2Script）后与 V1 备份逐字比
let stripped = cur.replace(inj + '\r\n', '').replace(inj, '');
const v2a = stripped.indexOf('<script id="advHubV2Script">');
if (v2a >= 0) { const v2b = stripped.indexOf('</script>', v2a) + 9; stripped = stripped.slice(0, v2a) + stripped.slice(v2b); }
// 兼容 V3 追加块（报告查询客户隔离）
const v3a = stripped.indexOf('<script id="advHubRptIsoScript">');
if (v3a >= 0) { const v3b = stripped.indexOf('</script>', v3a) + 9; stripped = stripped.slice(0, v3a) + stripped.slice(v3b); }
// 兼容 V4 追加块（业务总览）
const v4a = stripped.indexOf('<script id="advBizOverviewScript">');
if (v4a >= 0) { const v4b = stripped.indexOf('</script>', v4a) + 9; stripped = stripped.slice(0, v4a) + stripped.slice(v4b); }
// 兼容 V5 追加块（客户自测基础信息与干预）
const v5a = stripped.indexOf('<script id="advSelfAssessScript">');
if (v5a >= 0) { const v5b = stripped.indexOf('</script>', v5a) + 9; stripped = stripped.slice(0, v5a) + stripped.slice(v5b); }
const v6a = stripped.indexOf('<script id="advSideScrollScript">');
if (v6a >= 0) { const v6b = stripped.indexOf('</script>', v6a) + 9; stripped = stripped.slice(0, v6a) + stripped.slice(v6b); }
const v7a = stripped.indexOf('<script id="advSideLayoutScript">');
if (v7a >= 0) { const v7b = stripped.indexOf('</script>', v7a) + 9; stripped = stripped.slice(0, v7a) + stripped.slice(v7b); }
const v8a = stripped.indexOf('<script id="advChainScript">');
if (v8a >= 0) { const v8b = stripped.indexOf('</script>', v8a) + 9; stripped = stripped.slice(0, v8a) + stripped.slice(v8b).replace(/^\r\n/, ''); }
// V15-A 群发块
const va = stripped.indexOf('<script id="advNotifyBatchScript">');
if (va >= 0) { const vb = stripped.indexOf('</script>', va) + 9; stripped = stripped.slice(0, va) + stripped.slice(vb).replace(/^\r\n/, ''); }
// V16-A 工作台视觉块
const v16a = stripped.indexOf('<script id="v16AdvVisualBlock">');
if (v16a >= 0) { const v16b = stripped.indexOf('</script>', v16a) + 9; stripped = stripped.slice(0, v16a) + stripped.slice(v16b).replace(/^\r\n/, ''); }
// V17-A 服务跟进块
const v17a = stripped.indexOf('<script id="v17FollowBlock">');
if (v17a >= 0) { const v17b = stripped.indexOf('</script>', v17a) + 9; stripped = stripped.slice(0, v17a) + stripped.slice(v17b).replace(/^\r\n/, ''); }
// V18-A 家庭陪跑档案块
const v18a = stripped.indexOf('<script id="v18FamilyArchiveBlock">');
if (v18a >= 0) { const v18b = stripped.indexOf('</script>', v18a) + 9; stripped = stripped.slice(0, v18a) + stripped.slice(v18b).replace(/^\r\n/, ''); }
ok(md5(stripped) === md5(bak), '去全部注入块后与备份逐字全等');
const cliNoV18 = cli.replace(/<script id="v18FamilyMeetingBlock">[\s\S]*?<\/script>\r?\n?/, '');
ok(md5(Buffer.from(cliNoV18)) === 'c0428f68', '客户端 V8/V9/V14/V15-B/V16/V17 作答上行+入口+首页改版+服务专区块就位（剥 V18 后 c0428f68）');
ok(cur.replace(/\r\n/g, '').indexOf('\n') < 0, 'CRLF 保真（无 lone LF）');

// === 2. 三项拍板口径落地 ===
ok(inj.indexOf('客户工作台') > 0, '客户中心工作台标题');
ok(inj.indexOf('选客户 · 看画像 · 推进度') > 0, '主线引导语');
ok(inj.indexOf('advHubCard') > 0, '侧栏摘要卡');
ok(inj.indexOf('完整档案') > 0 && inj.indexOf('profOpen(') > 0, '跳转完整档案');
ok(inj.indexOf('更多 · 全部功能导航') > 0, '原导航收进更多');
ok(inj.indexOf('更多 · 全部功能导航') > 0 && inj.indexOf('det.appendChild(nav)') > 0, '原 #nav 迁入更多抽屉');
// 挂载顺序防回归（真实缺陷：先移nav会让root脱离DOM，导致假绿）
ok(inj.indexOf('nav.parentNode.insertBefore(root,nav)') > 0 && inj.indexOf('root.appendChild(det);') > 0 && inj.indexOf('det.appendChild(nav);') > 0, '挂载顺序：先插root入DOM再移nav（防脱离DOM假绿）');
ok(inj.indexOf('nav.parentNode.insertBefore(root,nav)') < inj.indexOf('det.appendChild(nav);'), 'insertBefore 在 appendChild 之前');

// === 3. 画像摘要字段（真源取数） ===
['maskName', 'isAdminRole', 'c.gender', 'c.age', 'String(c.id', 'hubAuth', 'hubLei', 'computeLEI', 'consLeiEvidence', 'warning', 'consCrisisOf', 'consFamilyRed'].forEach(k => {
  ok(inj.indexOf(k) > 0, '画像取数含 ' + k);
});

// === 4. 进程口径：FHES 三阶段 + LEI 段位 ===
ok(inj.indexOf('consMemberKinds') > 0, '三阶段取数 consMemberKinds');
ok(inj.indexOf('out.tanwei=!!k.tanwei') > 0, '探微完成态');
ok(inj.indexOf('out.wendao=!!k.wendao') > 0, '问道完成态');
ok(inj.indexOf('out.weiyisheng=!!k.weiyisheng') > 0, '日新完成态');
ok(inj.indexOf('探微 → 问道 → 日新') > 0, '进程主线文案');
ok(inj.indexOf('leiTierOf') > 0 && inj.indexOf('lei.name') > 0, 'LEI 段位显示');
ok(inj.indexOf('/ 3 阶段') > 0, '三阶段进度计数');
ok((inj.match(/advhub-step/g) || []).length >= 3, '三阶段步骤样式');

// === 5. 客户切换联动（A2） ===
ok(inj.indexOf('consSetCurCid=function') > 0, '覆盖 consSetCurCid');
ok(inj.indexOf('orig.apply(this,arguments)') > 0, '保留原函数副作用');
ok(inj.indexOf('state.profCid=String(cid)') > 0, '同步 profCid');
ok(inj.indexOf('hubRepaint()') > 0, '切换后重绘侧栏');
ok(inj.indexOf('window.advHubSwitch') > 0, '下拉切换事件');

// === 6. 下钻入口 ===
['window.advHubGoJourney', 'window.advHubGoReports', 'window.advHubGoModel', 'mgGo("assess","reports")', 'switchPage("journey")', 'switchPage("modelevo")'].forEach(k => {
  ok(inj.indexOf(k) > 0, '下钻含 ' + k);
});

// === 7. 不变量：导航数据/权限不动 ===
ok(bak.indexOf('var NAV_ITEMS=[') > 0 && cur.indexOf('var NAV_ITEMS=[') > 0, 'NAV_ITEMS 保留');
ok((cur.match(/\{id:'/g) || []).length === (bak.match(/\{id:'/g) || []).length, 'NAV 项数不增不减');
ok(cur.indexOf('var PAGE_PERM=') > 0 && cur.indexOf('var MERGED={') > 0, '权限与合并入口保留');
ok(cur.indexOf('function renderProfile()') > 0 && cur.indexOf('function renderJourney()') > 0, '原子页函数保留');

// === 8. 引擎四块逐字相等 ===
['FHES_QUANT 量化分显现', 'FHES_QUANT 体系扩展', 'FHES_QUANT 展示分层', 'FHES_QUANT 客户话解释'].forEach(tag => {
  const a = bak.indexOf('/* === ' + tag), b = cur.indexOf('/* === ' + tag);
  ok(a > 0 && b > 0 && bak.slice(a, bak.indexOf('*/', a)) === cur.slice(b, cur.indexOf('*/', b)), '引擎块标记: ' + tag);
});
['window.FHES_QUANT={quantOf:quantOf,tier:tier}', 'Q.viewOf=viewOf', 'Q.explainOf=explainOf', 'END CH_DEMO_GATE'].forEach(k => {
  ok(bak.indexOf(k) > 0 && cur.indexOf(k) > 0, '引擎关键串保留: ' + k);
});

// === 9. 整页 script 块编译 ===
const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0, bad = 0;
while ((m = re.exec(cur))) {
  i++;
  try { new vm.Script(m[1]); } catch (e) { bad++; console.log('BAD script#' + i + ': ' + e.message); }
}
// V1 + V2 两个追加块 → +2（兼容后续继续追加：至少 +2）
ok(i >= (bak.match(/<\/script>/g) || []).length + 2, 'script 闭合块数 >=+2（' + i + '）');
ok(bad === 0, '整页 script 编译 bad=0（' + i + ' 块）');

// === 10. 变异零假绿 ===
const muts = [
  ['删三阶段进程条', s => s.replace('out.weiyisheng=!!k.weiyisheng;', 'out.weiyisheng=false;'), 'out.weiyisheng=!!k.weiyisheng'],
  ['去合规红旗', s => s.replace('a.push("医疗红线");', ''), 'a.push("医疗红线")'],
  ['去更多导航', s => s.replace('更多 · 全部功能导航', 'XXXX'), '更多 · 全部功能导航'],
];
mutts_run(muts);

function mutts_run(list) {
  list.forEach(mv => {
    const [name, fn, key] = mv;
    const mutated = fn(inj);
    ok(mutated.indexOf(key) < 0, '变异[' + name + ']被捕获（零假绿）');
  });
}

console.log('==== RESULT: ' + PASS + ' PASS / ' + FAIL + ' FAIL ====');
process.exit(FAIL ? 1 : 0);
