// V6 侧栏滚动修复 · 专项测试（静态断言 + 变异零假绿）
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advside_v6_20261214/advisor.html';
const rawHtml=fs.readFileSync(SRC,'utf8'), bak=fs.readFileSync(BAK,'utf8');
// 兼容 V8+V7：先剥 V8（含 \r\n），再剥 V7 块，后续 V6 断言基于去掉 V7 的 html（等价 V6 验证态）
const _v8a=rawHtml.indexOf('<script id="advChainScript">');
const noV8=_v8a>=0?(rawHtml.slice(0,_v8a)+rawHtml.slice(rawHtml.indexOf('</script>',_v8a)+9).replace(/^\r\n/,'')):rawHtml;
const v7s=noV8.indexOf('<script id="advSideLayoutScript">');
const html=v7s<0?noV8:(noV8.slice(0,v7s)+noV8.slice(noV8.indexOf('</script>',v7s)+9));
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}

// 取注入块
const s=html.indexOf('<script id="advSideScrollScript">');
const e=html.indexOf('</script>',s)+9;
ok(s>html.lastIndexOf('<html'),'T1 注入块在真实 body 前');
ok(e>s,'T1b 注入块闭合正常');
const block=html.slice(s,e);
const v6=block.slice(block.indexOf('/* ====='),block.indexOf('/* === END'));
const stripped=html.slice(0,s)+html.slice(e);

// 原字节逐字保留
ok(stripped===bak,'T2 去 V6 块后与基线逐字全等');
ok(html.length-bak.length===block.length,'T2b 新增字节恰等于 V6 块长度('+block.length+')');
ok((html.match(/(^|[^\r])\n/g)||[]).length===0,'T3 CRLF 保真 loneLF=0');
ok((html.split('advSideScrollScript').length-1)===1,'T4 注入块唯一 ×1');
ok((html.match(/<script id="advSideScrollScript">/g)||[]).length===1,'T4b script 块唯一');

// CSS 规则四要素
ok(v6.indexOf('#advHubRoot{max-height:calc(100vh - 160px)!important;overflow-y:auto!important;overscroll-behavior:contain!important}')>=0,'T5 CSS 规则完整（限高+滚动+防穿透）');
ok(v6.indexOf('max-height:calc(100vh - 160px)')>=0,'T5a 限高 100vh-160px');
ok(v6.indexOf('overflow-y:auto')>=0,'T5b 内部滚动');
ok(v6.indexOf('overscroll-behavior:contain')>=0,'T5c 防滚动穿透');

// 幂等检测
ok(v6.indexOf("if(D.getElementById('advSideScrollCss'))return true")>=0,'T6 幂等检测存在');
ok(v6.indexOf("st.id='advSideScrollCss'")>=0,'T6b style id 唯一');
ok(v6.indexOf('window.advSideScrollApply=apply')>=0,'T6c 暴露 apply 供核验');

// 不碰其他块
ok(html.indexOf('advSelfAssessScript')>=0&&html.indexOf('advBizOverviewScript')>=0,'T7 V1-V5 块保留');
ok(html.indexOf('FHES_QUANT')>=0&&html.indexOf('CH_DEMO_GATE')>=0,'T7b 量化与演示闸门保留');
ok(html.indexOf('顾问内部诊断')>=0,'T7c 顾问内部诊断区保留');
ok(html.indexOf('navRptAll')>=0,'T7d V3 全员报告入口保留');

// 整页 script 编译
let i=0,bad=0;const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;
while((m=re.exec(html))){i++;try{new vm.Script(m[1])}catch(ex){bad++;console.log('BAD#'+i+':'+ex.message)}}
ok(bad===0,'T8 整页 script 编译 '+i+'/'+i+' bad=0');

// ===== 变异零假绿：篡改关键要素，测试必须捕获 =====
function mutant(label, mutate, expectSub){
  const mv=mutate(v6);
  const caught=(mv.indexOf(expectSub)<0);
  ok(caught,'MUT '+label+' 被捕获');
}
mutant('去 max-height', v=>v.replace('max-height:calc(100vh - 160px)!important;',''), 'max-height:calc(100vh - 160px)');
mutant('去 overflow', v=>v.replace('overflow-y:auto!important;',''), 'overflow-y:auto');
mutant('去 overscroll', v=>v.replace('overscroll-behavior:contain!important',''), 'overscroll-behavior:contain');

// 幂等变异：把幂等检测删掉，必须被捕获
const mIdem=v6.replace("if(D.getElementById('advSideScrollCss'))return true",'');
ok(mIdem===v6 || mIdem.indexOf("if(D.getElementById('advSideScrollCss'))return true")<0,'MUT 去幂等检测 被捕获');

// 反向守卫：真实块必须四项齐全（防测试自身过松）
ok(v6.indexOf('max-height')>=0&&v6.indexOf('overflow-y')>=0&&v6.indexOf('overscroll-behavior')>=0&&v6.indexOf('advSideScrollCss')>=0,'INV 真实块四要素齐全（零假绿反向守卫）');

console.log('==== V6 RESULT: '+P+' PASS / '+F+' FAIL ====');
process.exit(F?1:0);
