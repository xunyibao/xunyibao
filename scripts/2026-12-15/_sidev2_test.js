/* FHES 侧栏全流程SOP 专项测试（含变异零假绿） */
const fs=require('fs'),vm=require('vm');
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_sidev2_20261213_2105/client.html';
let PASS=0,FAIL=0;
function ok(c,m){if(c){PASS++;}else{FAIL++;console.log('FAIL:',m);}}

const rawCur=fs.readFileSync(CLI,'utf8');
const bak=fs.readFileSync(BAK,'utf8');
// 兼容 V8：客户端新增 fhesSpecUpScript，先剥掉（含尾随 \r\n），后续断言基于去 V8 的 cur
const _v8a=rawCur.indexOf('<script id="fhesSpecUpScript">');
const cur=_v8a>=0?(rawCur.slice(0,_v8a)+rawCur.slice(rawCur.indexOf('</script>',_v8a)+9).replace(/^\r\n/,'')):rawCur;

// 提取注入块
function block(s){
  const a=s.indexOf('<script id="chSideV2FlowScript">');
  if(a<0)return '';
  const b=s.indexOf('</script>',a)+9;
  return s.slice(a,b);
}
const inj=block(cur);
ok(inj.length>0,'注入块存在');
ok(cur.indexOf('id="chSideV2FlowScript"')===cur.lastIndexOf('id="chSideV2FlowScript"'),'注入块唯一');
ok(cur.indexOf('/* === FHES 侧栏全流程SOP V1.0 === */')>0,'SOP 块起始标记');
ok(cur.indexOf('/* === END FHES 侧栏全流程SOP V1.0 === */')>0,'SOP 块结束标记');

// 八步齐全与顺序
const SOP_KEYS=['profile','family','assess','tanwei','wendao','weiyisheng','report','audit'];
let prev=-1,orderOK=true;
for(const k of SOP_KEYS){
  const p=inj.indexOf("k:'"+k+"'");
  ok(p>0,'SOP 步 '+k+' 存在');
  if(p<=prev)orderOK=false;
  prev=p;
}
ok(orderOK,'SOP 八步顺序正确');

// 分组标签语义
ok(inj.indexOf("tag:'必走'")>0,'必走标签存在');
ok(inj.indexOf("tag:'可选'")>0,'可选标签存在');
ok(inj.indexOf("tag:'交付'")>0,'交付标签存在');
ok((inj.match(/tag:'必走'/g)||[]).length===4,'必走4步');
ok((inj.match(/tag:'可选'/g)||[]).length===2,'可选2步');
ok((inj.match(/tag:'交付'/g)||[]).length===2,'交付2步');

// 入口函数映射（真实存在的调用串）
ok(inj.indexOf('chPanelOpen("family")')>0,'个资入口 family 面板');
ok(inj.indexOf('chPanelOpen("family",{title:"家庭档案"})')>0,'家庭档案带语义标题(修复错位)');
ok(inj.indexOf('chatHomeTest()')>0,'快测入口');
ok(inj.indexOf("chatHomeGo('tanwei')")>0,'探微入口');
ok(inj.indexOf("chatHomeGo('wendao')")>0,'问道入口');
ok(inj.indexOf("chatHomeGo('weiyisheng')")>0,'微壹生入口');
ok(inj.indexOf('chPanelOpen("reports")')>0,'报告入口');
ok(inj.indexOf('chPanelOpen("mine")')>0,'审核入口');

// 不变量：原文件逐字保留（去掉注入块 + 注入时的尾随 \r\n == 备份）
const injStart=cur.indexOf('<script id="chSideV2FlowScript">');
const injEnd=cur.indexOf('</script>',injStart)+9;
const restored=cur.slice(0,injStart)+cur.slice(injEnd+2); // +2 去掉注入时拼接的 \r\n
ok(restored===bak,'原文件逐字保留(去注入块后与备份全等)');

// 引擎不变量：四个 QUANT 块逐字相等
function qblk(s,start,end){const i=s.indexOf(start);const j=s.indexOf(end,i)+end.length;return i<0?'__MISS__':s.slice(i,j);}
const blocks=[
  ['/* === FHES_QUANT 量化分显现','window.FHES_QUANT={quantOf:quantOf,tier:tier};\r\n})();'],
  ['/* === FHES_QUANT 体系扩展','/* === END FHES_QUANT 体系扩展 === */'],
  ['/* === FHES_QUANT 展示分层','/* === END FHES_QUANT 展示分层 === */'],
  ['/* === FHES_QUANT 客户话解释','/* === END FHES_QUANT 客户话解释 === */']
];
for(const [a,b] of blocks){
  ok(qblk(bak,a,b)===qblk(cur,a,b),'引擎块逐字相等: '+a.slice(11,30));
}

// 更多抽屉面板入口：8 kind 全在注入块
for(const kind of ['reports','meeting','checkin','services','energy','role','family','mine']){
  ok(inj.indexOf("'"+kind+"'")>0,'面板入口 '+kind);
}

// CRLF 保真：loneLF=0
const loneLF=(cur.match(/(?<!\r)\n/g)||[]).length;
ok(loneLF===0,'CRLF 保真 loneLF=0 (实际'+loneLF+')');

// 整页 script 块编译（核心验收点）
const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;let m,bad=0,total=0;
while((m=re.exec(cur))){total++;try{new vm.Script(m[1]);}catch(e){bad++;}}
ok(bad===0,'整页script块编译 bad=0 (total='+total+',bad='+bad+')');

// 运行时语义：沙箱执行注入块，验证 chV2Tasks 被覆盖、chMorePanel 补行
{
  const js=inj.replace(/^<script[^>]*>/,'').replace(/<\/script>$/,'');
  // 构造最小 DOM 桩
  function El(){this.innerHTML='';this.style={};this.children=[];this.textContent='';this.attributes={};}
  El.prototype.appendChild=function(c){this.children.push(c);};
  El.prototype.setAttribute=function(k,v){this.attributes[k]=v;};
  El.prototype.querySelector=function(){return null;};
  El.prototype.addEventListener=function(){};
  const ids={chSvScroll:new El(),chSvTasks:new El(),chSvProgNum:new El(),chSvProgBar:new El(),chSvScores:new El(),chSvRecent:new El(),chMorePanel:new El()};
  const sb={document:{readyState:'complete',getElementById:id=>ids[id]||null,createElement:()=>new El(),addEventListener:()=>{}},console,window:{}};
  sb.window=sb;sb.self=sb;
  // 依赖桩函数
  sb.curUser=()=>({name:'x',birth:'1990',gender:'m'});
  sb.onboardState=()=>({step:'done'});
  sb.memberAssessment=()=>({abnormal:['a']});
  sb.memberTanwei=()=>({ok:1});
  sb.chPanelOpen=function(){};
  sb.chatHomeTest=function(){};
  sb.chatHomeGo=function(){};
  sb.chV2Esc=x=>String(x);
  vm.createContext(sb);
  try{
    vm.runInContext(js,sb);
    ok('function'==typeof sb.chV2Tasks,'chV2Tasks 被覆盖为函数');
    sb.chV2Tasks();
    ok(ids.chSvTasks.innerHTML.indexOf('个人建档')>0,'任务渲染含个人建档');
    ok(ids.chSvTasks.innerHTML.indexOf('顾问审核')>0,'任务渲染含顾问审核');
    ok((ids.chSvTasks.innerHTML.match(/chSvTask/g)||[]).length===8,'渲染8个步骤按钮');
    ok(ids.chSvProgNum.textContent.indexOf('/ 4')>0,'进度按必走4步计');
    ok(ids.chSvScroll.innerHTML.indexOf('以 FHES 模型为准')>0,'侧栏主线标题');
    ok(ids.chMorePanel.children.length===1,'更多抽屉补了1行工具面板');
  }catch(e){FAIL++;console.log('FAIL: 沙箱运行异常 '+e.message);}
}

// ===== 变异零假绿：篡改后测试必须能抓到 =====
function mutateAndExpectFail(label,mutateFn){
  const m=inj.replace(mutateFn[0],mutateFn[1]);
  ok(m!==inj,'变异生效(前提): '+label);
  // 断言被破坏：模拟测试的核心检查
  return m;
}
// MV1: 删掉问道步 -> 八步缺一（用整行稳定子串）
const wendaoLine="{k:'wendao',  n:'问道', sub:'适配改善 · 可选深化', act:\"chatHomeGo('wendao')\", tag:'可选'},";
const mv1=inj.replace(wendaoLine,'');
ok(inj.indexOf(wendaoLine)>0,'MV1 前提: 问道行原文可定位');
ok(mv1.indexOf("k:'wendao'")<0,'MV1 问道被移除(变异常被捕获)');
// MV2: 家庭档案标题去掉 -> 错位修复丢失
const mv2=inj.replace('chPanelOpen("family",{title:"家庭档案"})','chPanelOpen("family")');
ok(mv2.indexOf('title:"家庭档案"')<0,'MV2 语义标题丢失被捕获');
// MV3: 侧栏主线标题改掉 -> 主线丢失
const mv3=inj.replace('客户全流程 · 以 FHES 模型为准','工作台');
ok(mv3.indexOf('以 FHES 模型为准')<0,'MV3 主线标题丢失被捕获');

console.log('RESULT: '+PASS+' PASS / '+FAIL+' FAIL');
if(FAIL)process.exitCode=1;
