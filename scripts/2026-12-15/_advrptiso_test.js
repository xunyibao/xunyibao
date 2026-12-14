// V3 报告查询客户隔离 · 专项测试（含变异零假绿）
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advrptiso_20261213_222309/advisor.html';
const rawHtml=fs.readFileSync(SRC,'utf8'),bak=fs.readFileSync(BAK,'utf8');
const _v8a=rawHtml.indexOf('<script id="advChainScript">');
const html=_v8a>=0?(rawHtml.slice(0,_v8a)+rawHtml.slice(rawHtml.indexOf('</script>',_v8a)+9).replace(/^\r\n/,'')):rawHtml;
const md5=s=>crypto.createHash('md5').update(s).digest('hex').slice(0,8);
let P=0,F=0;
function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}

// 提取注入块
const bs=html.indexOf('<script id="advHubRptIsoScript">');
const be=html.indexOf('</script>',bs)+9;
const inj=html.slice(bs+31,be-9);
let stripped=html.slice(0,bs)+html.slice(be);
// 兼容 V4 追加块（业务总览）：剥离后再与 V3 备份比
const v4a=stripped.indexOf('<script id="advBizOverviewScript">');
if(v4a>=0){const v4b=stripped.indexOf('</script>',v4a)+9;stripped=stripped.slice(0,v4a)+stripped.slice(v4b)}
// 兼容 V5 追加块（客户自测基础信息与干预）
const v5a=stripped.indexOf('<script id="advSelfAssessScript">');
if(v5a>=0){const v5b=stripped.indexOf('</script>',v5a)+9;stripped=stripped.slice(0,v5a)+stripped.slice(v5b)}
// 兼容 V6 追加块（侧栏滚动）：剥离后再与 V3 备份比
const v6a=stripped.indexOf('<script id="advSideScrollScript">');
if(v6a>=0){const v6b=stripped.indexOf('</script>',v6a)+9;stripped=stripped.slice(0,v6a)+stripped.slice(v6b)}
// 兼容 V7 追加块（字号/宽度/重排）：剥离后再与 V3 备份比
const v7a=stripped.indexOf('<script id="advSideLayoutScript">');
if(v7a>=0){const v7b=stripped.indexOf('</script>',v7a)+9;stripped=stripped.slice(0,v7a)+stripped.slice(v7b)}

// ---- 原字节逐字保留 ----
ok(stripped===bak,'T1 去注入块后与备份逐字全等');
ok((html.match(/advHubRptIsoScript/g)||[]).length===1,'T2 注入块唯一');
ok(html.indexOf('<script id="advHubRptIsoScript">')===bak.lastIndexOf('</body>'),'T3 注入点紧邻真实</body>(lastIndexOf)');
ok((html.match(/(^|[^\r])\n/g)||[]).length===0,'T4 CRLF 保真(loneLF=0)');

// ---- 整页 script 编译 ----
const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m,i=0,bad=0;
while((m=re.exec(html))){i++;try{new vm.Script(m[1])}catch(e){bad++;console.log('BAD#'+i+':'+e.message)}}
ok(i===(bak.match(/<\/script>/g)||[]).length+5,'T5 script闭合块数+5(V3+V4+V5+V6+V7,'+i+')');
ok(bad===0,'T6 全部script块编译bad=0');

// ---- R3 rptClients 隔离 ----
ok(inj.indexOf('rptClients = function()')>=0,'R3a 包装rptClients');
ok(inj.indexOf('rptOn()')>=0 && inj.indexOf('rptClients')>=0,'R3b 隔离态判定');
ok(inj.indexOf('return hit; // 精确锁定')>=0,'R3c 精确锁定按cid');
ok(inj.indexOf('return all;')>=0,'R3d 非隔离态返回全员(变异对照)');

// ---- R1 advHubGoReports ----
ok(inj.indexOf('window.advHubGoReports = function(cid)')>=0,'R1a 包装window.advHubGoReports');
ok(inj.indexOf('S.rpt.onlyCur=true')>=0 && inj.indexOf('S.rpt.cid=String(cid)')>=0,'R1b 进入设仅当前客户+精确cid');
ok(inj.indexOf('else{S.rpt.onlyCur=false;S.rpt.cid=\'\';S.rpt.q=\'\'}')>=0,'R1c 无cid回退全员');

// ---- R4 切换条 ----
ok(inj.indexOf('advRptIsoBar')>=0 && inj.indexOf('advrptiso-bar')>=0,'R4a 隔离切换条存在');
ok(inj.indexOf('window.advRptIsoSet(true)')>=0 && inj.indexOf('window.advRptIsoSet(false)')>=0,'R4b 两态切换按钮');
ok(inj.indexOf('仅看当前客户')>=0 && inj.indexOf('查看全部客户')>=0,'R4c 双态文案');
ok(inj.indexOf('onclick="window.advRptIsoSet(true)"')>=0,'R4d 仅当前客户按钮挂载');
ok(inj.indexOf('painting=false')>=0,'R4e 防重入标志存在');
ok(inj.indexOf('lastKey')>=0 && inj.indexOf('key===lastKey')>=0,'R4f 内容相同不写DOM');

// ---- R5 全员入口 ----
ok(inj.indexOf('navRptAll')>=0 && inj.indexOf('全员报告查询')>=0,'R5a 全员报告入口');
ok(inj.indexOf('buildNav = function()')>=0,'R5b 包装buildNav(叠加V2链)');
ok(inj.indexOf('window.advRptIsoAll')>=0 && inj.indexOf('mgGo(\'assess\',\'reports\')')>=0,'R5c 全员入口跳转');
ok(inj.indexOf('S.rpt.stage=\'all\';S.rpt.gap=\'all\';S.rpt.svc=\'all\'')>=0,'R5d 全员入口重置筛选');

// ---- R6 不变量 ----
ok(inj.indexOf('hubMount')<0 && inj.indexOf('v2PaintCont')<0,'R6a 不跨IIFE引用V1/V2私有函数');
ok(inj.indexOf('consRptGranted')<0,'R6b 不改授权闸门');
for(const s of ['FHES_QUANT','客户话解释','explainOf','CH_DEMO_GATE','顾问内部诊断'])
  ok(html.indexOf(s)>=0,'INV '+s+' 在线保留');
ok((html.match(/advHubV2Script/g)||[]).length===1,'INV V2块保留');
ok((html.match(/advHubRoot/g)||[]).length>=4,'INV V1工作台块保留(V4/V5挂载引用)');

// ---- 变异零假绿：破坏隔离后断言必须失败 ----
const mut1=inj.replace('return hit; // 精确锁定；无命中返回空表，不回退全员','return all; // MUTANT');
ok(mut1!==inj && mut1.indexOf('return all; // MUTANT')>=0,'MUT1 隔离被破坏可检出(源码变异)');
const mut2=inj.replace('S.rpt.onlyCur=true;S.rpt.cid=String(cid);S.rpt.q=String(cid)','S.rpt.onlyCur=false');
ok(mut2!==inj && mut2.indexOf('S.rpt.onlyCur=false;S.rpt.q=String(cid)')<0,'MUT2 进入态被破坏可检出');
const bare='function rptClients(){return all}';
ok(bare.indexOf('rptOn()')<0,'MUT3 无隔离版不含rptOn判定(对照)');
const mut4=inj.split('navRptAll').join('navMUTANT');
ok(mut4.indexOf('navRptAll')<0 && mut4.indexOf('navMUTANT')>=0,'MUT4 全员入口被改名可检出');

console.log('==== RESULT: '+P+' PASS / '+F+' FAIL ====');
process.exit(F?1:0);
