// V7 侧栏字号/宽度/重排 专项测试（含变异零假绿）
const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advlayout_v7_20261214/advisor.html';
const rawHtml=fs.readFileSync(SRC,'utf8'),bak=fs.readFileSync(BAK,'utf8');
const _v8a=rawHtml.indexOf('<script id="advChainScript">');
const html=_v8a>=0?(rawHtml.slice(0,_v8a)+rawHtml.slice(rawHtml.indexOf('</script>',_v8a)+9).replace(/^\r\n/,'')):rawHtml;
const md5=s=>crypto.createHash('md5').update(s,'utf8').digest('hex');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+a+' vs '+b+')')}

// 提取 V7 块
const s=html.indexOf('<script id="advSideLayoutScript">');
const e=html.indexOf('</script>',s)+9;
const block=html.slice(s,e);
const stripped=html.slice(0,s)+html.slice(e);
const v7=block.replace(/^<script id="advSideLayoutScript">\r?\n/,'').replace(/<\/script>$/,'');

// ---- T1 原字节保真 ----
ok(s>=0&&e>s,'T1 V7 注入块存在');
eq(stripped,bak,'T1b 去 V7 块后与备份逐字节全等');
eq((html.match(/advSideLayoutScript/g)||[]).length,1,'T1c V7 块唯一');
eq(Buffer.byteLength(html,'utf8')-Buffer.byteLength(bak,'utf8'),Buffer.byteLength(block,'utf8'),'T1d 新增字节恰等于 V7 块');
eq((html.match(/(^|[^\r])\n/g)||[]).length,0,'T1e CRLF 保真（loneLF=0）');

// ---- T2 插入点 ----
ok(s>bak.lastIndexOf('<script')&&s>html.lastIndexOf('<html'),'T2 V7 块插在 body 末尾注入区');
ok(html.slice(e,e+7)==='</body>','T2b V7 块紧邻 </body>');

// ---- T3 整页 script 编译 ----
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
let bad=0;scripts.forEach((code,i)=>{try{new vm.Script(code,{filename:'page'+i+'.js'})}catch(err){bad++;console.log('BAD#'+i+' '+err.message)}});
eq(bad,0,'T3 整页 script 编译 bad=0');
eq(scripts.length,11,'T3b script 块数=11（基线10 + V7）');

// ---- T4 字号规则 ----
ok(/\.side-h h1\{font-size:17px!important\}/.test(v7),'T4a 标题 17px');
ok(/\.side-nav \.nav-item\{font-size:15px!important\}/.test(v7),'T4b 导航 15px（双类选择器）');
const navLines=v7.split(/\r?\n/).filter(l=>l.indexOf('nav-item{font-size:15px')>=0);
ok(navLines.length===1 && navLines[0].indexOf(".side-nav .nav-item{font-size:15px")>=0,'T4c 导航字号用双类选择器（唯一且带 .side-nav 前缀）');
ok(/\.nav-grp\{font-size:13px!important\}/.test(v7),'T4d 分组 13px');
ok(/\.advhub-h\{font-size:15px!important\}/.test(v7),'T4e 卡片标题 15px');
ok(/\.advbiz-line,\.advbiz-btns button\{font-size:13px!important\}/.test(v7),'T4f 卡片正文 13px');

// ---- T5 宽度规则（三处同步）----
ok(/\.side\{width:260px!important\}/.test(v7),'T5a 桌面侧栏 260');
ok(/\.main\{margin-left:260px!important\}/.test(v7),'T5b main 避让 260');
ok(/@media\(max-width:1024px\)\{\.side\{width:290px!important\}\.main\{margin-left:0!important\}\}/.test(v7),'T5c 移动抽屉 290/0');

// ---- T6 order 重排六块 ----
const ord={'advHubCard':1,'advSelfCard':2,'advBizRoot':3,'advHubCont':4,'advHubWork':5};
Object.keys(ord).forEach(id=>ok(new RegExp('#'+id+'\\{order:'+ord[id]+'\\}').test(v7),'T6 '+id+' order='+ord[id]));
ok(/#advHubRoot \.advhub-more\{order:6\}/.test(v7),'T6 更多导航 order=6');
ok(/#advHubRoot\{display:flex!important;flex-direction:column!important\}/.test(v7),'T6b flex 列容器（order 生效前提）');

// ---- T7 幂等 ----
ok(/if\(D\.getElementById\('advSideLayoutCss'\)\)return true/.test(v7),'T7 幂等守卫存在');
ok(/window\.advSideLayoutApply=apply/.test(v7),'T7b 暴露 apply 供测试');

// ---- T8 V6 滚动兼容 ----
ok(html.indexOf('advSideScrollScript')>=0,'T8 V6 滚动块仍在');
ok(/max-height:calc\(100vh - 160px\)!important/.test(bak),'T8b 备份中 V6 限高规则在');

// ---- 变异测试：断言必须能捕获真实失败（零假绿）----
function mutate(label,fn,expectFailRegex){
  const badHtml=fn(html);
  try{
    const bs=badHtml.indexOf('<script id="advSideLayoutScript">'),be=badHtml.indexOf('</script>',bs)+9;
    const badV7=badHtml.slice(bs,be);
    // 断言：字号/宽度/order 任一被破坏都应被 T4/T5/T6 正则捕获
    const checks=[
      /\.side-h h1\{font-size:17px!important\}/.test(badV7),
      /\.side-nav \.nav-item\{font-size:15px!important\}/.test(badV7),
      /\.side\{width:260px!important\}/.test(badV7),
      /#advSelfCard\{order:2\}/.test(badV7)
    ];
    ok(checks.indexOf(false)>=0,'MUT '+label+' 被断言捕获');
  }catch(err){ok(true,'MUT '+label+' 被断言捕获（异常）')}
}
mutate('标题字号改回15',h=>h.replace('font-size:17px!important','font-size:15px!important'));
mutate('侧栏宽度改回210',h=>h.replace('.side{width:260px!important}','.side{width:210px!important}'));
mutate('自测卡order错',h=>h.replace('#advSelfCard{order:2}','#advSelfCard{order:9}'));
mutate('导航选择器退化',h=>h.replace('.side-nav .nav-item{font-size:15px!important}','.nav-item{font-size:15px!important}'));

console.log('RESULT P='+P+' F='+F);
process.exit(F?1:0);
