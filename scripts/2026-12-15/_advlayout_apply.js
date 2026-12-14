// V7 顾问端侧栏字号放大 + 加宽260 + 六块重排 · 追加覆盖块（原字节逐字保留）
const fs = require('fs');
const vm = require('vm');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

const inject = String.raw`
/* ===== FHES 顾问端 侧栏字号/宽度/重排 V7.0 ===== */
(function(){
  var D=document;
  var CSS=''
    +'/* V7.1 字号明显放大 */'
    +'.side-h h1{font-size:17px!important}'
    +'.side-h .slogan,.side-h p{font-size:12px!important}'
    +'.nav-grp{font-size:13px!important}'
    +'.side-nav .nav-item{font-size:15px!important}'
    +'.nav-badge{font-size:11px!important}'
    +'.side-f{font-size:12px!important}'
    +'.advhub-h{font-size:15px!important}'
    +'.advhub-kv,.advhub-hint,.advhub-empty,.advhub-id span,.advhub-lei,.advhub-prog-h,.advhub-pnum,.advhub-step,.advhub-more summary,.advhub-go button,.advhub-work button{font-size:13px!important}'
    +'.advhub-id b{font-size:19px!important}'
    +'.advhub-lei b{font-size:20px!important}'
    +'.advbiz-h,.advbiz-t{font-size:15px!important}'
    +'.advbiz-line,.advbiz-btns button{font-size:13px!important}'
    +'.advself-t,.advself-h{font-size:14px!important}'
    +'.advself-line,.advself-lbl,.advself-btn{font-size:12px!important}'
    +'/* V7.2 侧栏加宽260，main 与移动抽屉同步 */'
    +'.side{width:260px!important}'
    +'.main{margin-left:260px!important}'
    +'@media(max-width:1024px){.side{width:290px!important}.main{margin-left:0!important}}'
    +'/* V7.3 六块按服务主线重排（flex order，仅改视觉顺序，不动 DOM/内容） */'
    +'#advHubRoot{display:flex!important;flex-direction:column!important}'
    +'#advHubCard{order:1}'
    +'#advSelfCard{order:2}'
    +'#advBizRoot{order:3}'
    +'#advHubCont{order:4}'
    +'#advHubWork{order:5}'
    +'#advHubRoot .advhub-more{order:6}';
  function apply(){
    try{
      if(D.getElementById('advSideLayoutCss'))return true;
      var st=D.createElement('style');st.id='advSideLayoutCss';st.textContent=CSS;
      (D.head||D.documentElement).appendChild(st);
      return true;
    }catch(e){return false}
  }
  window.advSideLayoutApply=apply;
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',apply);else apply();
})();
/* === END FHES 顾问端 侧栏字号/宽度/重排 V7.0 === */
`;

try { new vm.Script(inject, { filename: 'v7.js' }); }
catch (e) { console.log('SYNTAX_FAIL ' + e.message); process.exit(1); }

let html = fs.readFileSync(SRC, 'utf8');
if (html.indexOf('advSideLayoutScript') >= 0) { console.log('ALREADY_INJECTED'); process.exit(2); }
const idx = html.lastIndexOf('</body>');
if (idx <= html.lastIndexOf('<html') || idx < 0) { console.log('NO_REAL_BODY'); process.exit(3); }
if (html.slice(idx - 9, idx) !== '</script>') { console.log('BODY_ANCHOR_UNEXPECTED: ' + JSON.stringify(html.slice(idx - 12, idx + 8))); process.exit(3); }
const block = '<script id="advSideLayoutScript">\r\n' + inject.replace(/\n/g, '\r\n') + '</script>';
html = html.slice(0, idx) + block + html.slice(idx);
fs.writeFileSync(SRC, html, 'utf8');

const now = fs.readFileSync(SRC, 'utf8');
const loneLF = (now.match(/(^|[^\r])\n/g) || []).length;
const s = now.indexOf('<script id="advSideLayoutScript">');
const e = now.indexOf('</script>', s) + 9;
const strippedV7 = now.slice(0, s) + now.slice(e);
const before = fs.readFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advlayout_v7_20261214/advisor.html', 'utf8');
console.log('WROTE size=' + Buffer.byteLength(now, 'utf8') + ' loneLF=' + loneLF + ' blockHits=' + (now.split('advSideLayoutScript').length - 1));
console.log('STRIPPED_EQUALS_BAK=' + (strippedV7 === before));
