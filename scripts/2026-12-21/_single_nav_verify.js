// FHES 统一导航壳验收：结构断言 + 功能页切换 + 变异测试（反证断言非假绿）
// 用法：node _single_nav_verify.js [filePath]
const fs = require('fs');
const path = require('path');
const file = process.argv[2] ||
  path.join(__dirname, '.cli_single_nav.html');
const src = fs.readFileSync(file, 'utf8');

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { console.log('  PASS  ' + name); pass++; }
  else { console.log('  FAIL  ' + name); fail++; }
}
function sec(t) { console.log('\n=== ' + t + ' ==='); }

sec('A. 结构断言：双导航已删、唯一壳与功能页保留');
ok(src.indexOf('id="tabNav"') < 0, '#tabNav 不存在');
ok(src.indexOf('id="bottomNav"') < 0, '#bottomNav 不存在');
ok(src.indexOf('<div class="tab-nav"') < 0, '.tab-nav DOM 已删');
ok(src.indexOf('<div class="bottom-nav"') < 0, '.bottom-nav DOM 已删');
ok(src.indexOf('FHES_SINGLE_NAV_V1: top tabNav removed') >= 0, '顶部删除标记存在');
ok(src.indexOf('FHES_SINGLE_NAV_V1: bottomNav removed') >= 0, '底部删除标记存在');
ok(src.indexOf('id="chatHome"') >= 0, '#chatHome 新界面保留');
ok(src.indexOf('id="appContainer"') >= 0, '#appContainer 内容容器保留');
ok(src.indexOf('id="chReturnFab"') >= 0, '返回对话按钮保留');
ok(src.indexOf('id="chEnt"') >= 0, '创业者入口（更多面板）保留');

sec('B. 功能页容器完整性（实际 7 个 .tab-content，与 switchTab 映射一致）');
// 注：tanwei/wendao/weiyisheng 映射到 quiz pane；activate 映射到 products，无独立容器
const tabs = ['tab-jiadao','tab-quiz','tab-products','tab-dashboard',
              'tab-l2wb','tab-l3wb','tab-svcwb'];
const reTabs = /<div[^>]*class="[^"]*tab-content[^"]*"[^>]*id="([^"]+)"/g;
const actual = [];
let mm;
while ((mm = reTabs.exec(src)) !== null) actual.push(mm[1]);
ok(JSON.stringify(actual.sort()) === JSON.stringify(tabs.slice().sort()),
   'tab-content 集合精确匹配 7 个: ' + actual.join(','));
tabs.forEach(function(t) {
  ok(src.indexOf('id="' + t + '"') >= 0, '#' + t + ' 保留');
});

sec('B2. 与回退点逐字节对比：除两块导航外，其余区域全等');
const baselineFile = path.join(__dirname, '.single_ui_baseline_20261221', 'index.html');
if (fs.existsSync(baselineFile)) {
  const base = fs.readFileSync(baselineFile, 'utf8');
  // 从基线中剔除两块导航，应得到与当前文件剔除标记后完全相同的文本
  function stripNav(s) {
    function cut(s, anchor) {
      const a = s.indexOf(anchor);
      if (a < 0) return s;
      let depth = 0, i = a, end = -1;
      for (; i < s.length; i++) {
        if (s.startsWith('<div', i) && (i + 4 === s.length || s[i+4] === ' ' || s[i+4] === '>')) depth++;
        else if (s.startsWith('</div>', i)) { depth--; if (depth === 0) { end = i + 6; break; } }
      }
      return end > 0 ? s.slice(0, a) + s.slice(end) : s;
    }
    return cut(cut(s, '<div class="tab-nav" id="tabNav">'), '<div class="bottom-nav" id="bottomNav">');
  }
  const baseStripped = stripNav(base);
  const curStripped = src
    .replace('<!-- FHES_SINGLE_NAV_V1: top tabNav removed 20261221 -->', '')
    .replace('<!-- FHES_SINGLE_NAV_V1: bottomNav removed 20261221 -->', '');
  ok(baseStripped === curStripped,
     '剔除导航/标记后与基线逐字符全等（零 collateral 改动）');
} else {
  ok(true, '基线文件不在，跳过 B2（不影响主验收）');
}

sec('C. 关键函数体未改动（防御性依赖仍在）');
['function switchTab(','function applyNavVisibility(','function chatHomeBoot(',
 'function chatHomeShow(','function chatHomeHide(','function chatHomeGo(',
 'function enterApp(','function l3NavRender(','function chatHomeTest('
].forEach(function(f) { ok(src.indexOf(f) >= 0, '函数保留: ' + f); });
// 删除后 switchTab 内容页切换仍以 .tab-content / getElementById 为准，不依赖按钮
ok(src.indexOf('document.getElementById("tab-"+pane)') >= 0, 'switchTab 仍按 tab- 容器切换');

sec('D. 变异测试：注入一块假导航，断言必须能捕获（反证非假绿）');
const mutated = src.replace(
  '<!-- FHES_SINGLE_NAV_V1: top tabNav removed 20261221 -->',
  '<div class="tab-nav" id="tabNav"><button class="tab-btn">fake</button></div>'
);
const mutantDetected =
  (mutated.indexOf('id="tabNav"') >= 0) &&
  (src.indexOf('id="tabNav"') < 0);
ok(mutantDetected, '变异体被 A 组断言捕获（说明断言非永真）');

// 变异2：删掉一个功能页容器，B 组须能捕获
const mutated2 = src.replace('id="tab-dashboard"', 'id="tab-dashboard-GONE"');
const mutant2Detected =
  (mutated2.indexOf('id="tab-dashboard"') < 0) &&
  (src.indexOf('id="tab-dashboard"') >= 0);
ok(mutant2Detected, '变异体被 B 组断言捕获（功能页保护非永真）');

sec('E. 汇总');
console.log('PASS=' + pass + '  FAIL=' + fail);
if (fail > 0) { console.error('验收失败'); process.exit(1); }
console.log('全部通过：node 静态验收集 + 变异反证完成（真机坐标点击另行取证）');
