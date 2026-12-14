// V6 顾问端侧栏滚动修复 · 追加覆盖块（原字节逐字保留）
const fs = require('fs');
const vm = require('vm');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

const inject = String.raw`
/* ===== FHES 顾问端 侧栏滚动修复 V6.0 ===== */
(function(){
  var D=document;
  var CSS='#advHubRoot{max-height:calc(100vh - 160px)!important;overflow-y:auto!important;overscroll-behavior:contain!important}';
  function apply(){
    try{
      if(D.getElementById('advSideScrollCss'))return true;
      var st=D.createElement('style');st.id='advSideScrollCss';st.textContent=CSS;
      (D.head||D.documentElement).appendChild(st);
      return true;
    }catch(e){return false}
  }
  window.advSideScrollApply=apply;
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',apply);else apply();
})();
/* === END FHES 顾问端 侧栏滚动修复 V6.0 === */
`;

try { new vm.Script(inject, { filename: 'v6.js' }); }
catch (e) { console.log('SYNTAX_FAIL ' + e.message); process.exit(1); }

let html = fs.readFileSync(SRC, 'utf8');
if (html.indexOf('advSideScrollScript') >= 0) { console.log('ALREADY_INJECTED'); process.exit(2); }
const idx = html.lastIndexOf('</body>');
if (idx <= html.lastIndexOf('<html') || idx < 0) { console.log('NO_REAL_BODY'); process.exit(3); }
if (html.slice(idx - 9, idx) !== '</script>') { console.log('BODY_ANCHOR_UNEXPECTED: ' + JSON.stringify(html.slice(idx - 12, idx + 8))); process.exit(3); }
const block = '<script id="advSideScrollScript">\r\n' + inject.replace(/\n/g, '\r\n') + '</script>';
html = html.slice(0, idx) + block + html.slice(idx);
fs.writeFileSync(SRC, html, 'utf8');

const now = fs.readFileSync(SRC, 'utf8');
const loneLF = (now.match(/(^|[^\r])\n/g) || []).length;
const s = now.indexOf('<script id="advSideScrollScript">');
const e = now.indexOf('</script>', s) + 9;
const strippedV6 = now.slice(0, s) + now.slice(e);
const before = fs.readFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advside_v6_20261214/advisor.html', 'utf8');
console.log('WROTE size=' + Buffer.byteLength(now, 'utf8') + ' loneLF=' + loneLF + ' blockHits=' + (now.split('advSideScrollScript').length - 1));
console.log('STRIPPED_EQUALS_BAK=' + (strippedV6 === before));
