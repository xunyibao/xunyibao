// V5 客户自测基础信息与干预 · 专项测试（静态取证 + 变异零假绿）
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const SRC='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advself_v5_20261214/advisor.html';
const rawHtml=fs.readFileSync(SRC,'utf8'),bak=fs.readFileSync(BAK,'utf8');
const _v8a=rawHtml.indexOf('<script id="advChainScript">');
const html=_v8a>=0?(rawHtml.slice(0,_v8a)+rawHtml.slice(rawHtml.indexOf('</script>',_v8a)+9).replace(/^\r\n/,'')):rawHtml;
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+a+' vs '+b+')')}
function strip(id){const s=html.indexOf('<script id="'+id+'">');if(s<0)return null;const e=html.indexOf('</script>',s)+9;return html.slice(0,s)+html.slice(e)}
function block(id){const s=html.indexOf('<script id="'+id+'">');const e=html.indexOf('</script>',s)+9;return html.slice(s,e)}

// T1 原字节逐字保真（兼容 V6：先剥 V6 块再比 V5 基线）
const stripFrom=(src,id)=>{const s=src.indexOf('<script id="'+id+'">');if(s<0)return src;const e=src.indexOf('</script>',s)+9;return src.slice(0,s)+src.slice(e)};
const htmlNoV7=stripFrom(html,'advSideLayoutScript');
const htmlNoV6=stripFrom(htmlNoV7,'advSideScrollScript');
const v5=block('advSelfAssessScript');
ok(!!v5,'T1 V5 注入块存在');
eq(stripFrom(htmlNoV6,'advSelfAssessScript'),bak,'T1b 去 V5+V6+V7 块后与备份逐字节全等');
eq((html.match(/advSelfAssessScript/g)||[]).length,1,'T1c V5 块唯一');
eq(Buffer.byteLength(htmlNoV6,'utf8')-Buffer.byteLength(bak,'utf8'),Buffer.byteLength(v5,'utf8'),'T1d 新增字节恰等于 V5 块');
eq((html.match(/(^|[^\r])\n/g)||[]).length,0,'T1e CRLF 保真 loneLF=0');

// T2 真源取数口径（只读云端字段，缺失不回退 mock）
ok(/function saDone\(c\)\{[\s\S]*?if\(!c\|\|!c\.cloudSynced\)return false/.test(v5),'T2a saDone 先判 cloudSynced');
ok(/arr\(c\.cloudResults\)[\s\S]*?arr\(c\.cloudTri\)[\s\S]*?arr\(c\.cloudAbnormal\)[\s\S]*?cloudSpec/.test(v5),'T2b saDone 只读四个云端字段');
ok(v5.indexOf('getDerived')<0&&v5.indexOf('derived(')<0,'T2c V5 不引用 getDerived/derived（不回退 mock）');
ok(/function sevOfTri\(st\)\{return st==='tri_confirm'\?4/.test(v5),'T2d 三源严重度映射口径正确');
ok(/function sevOfScore\(sc\)\{sc=Number\(sc\)\|\|0;return sc>=5\?4/.test(v5),'T2e 前置自评严重度映射口径正确');

// T3 展示结构（逐项+异常汇总+逐题调阅提示+非结论）
for(const s of ['34 项逐项状态','异常项','重度','中度','轻度','逐题原始作答留存在客户端','非结论','数据源：云端真源'])
  ok(v5.indexOf(s)>=0,'T3 展示要素 '+s);
ok(v5.indexOf('advSelfCard')>=0&&v5.indexOf('advSelfPane')>=0,'T3b 工作台卡+档案专区双落点');

// T4 干预接现有接口（不新造流程）
for(const s of ['getOpinion','saveState','saveOpinionNow','stShowSvcForm','stFillAmount','renderDetailTab'])
  ok(v5.indexOf(s)>=0,'T4 接现有接口 '+s);
ok(v5.indexOf('【34项自测基础信息·开始】')>=0&&v5.indexOf('【34项自测基础信息·结束】')>=0,'T4b 草稿标记块成对');
ok(/adv\.indexOf\(MKS\)<0/.test(v5),'T4c 草稿追加不覆盖已有意见');
ok(v5.indexOf('consCrisisOf')>=0&&v5.indexOf('consFamilyRed')>=0,'T4d 红线判定沿用真源');
ok(v5.indexOf('红线命中：仅可关怀/转介')>=0,'T4e 红线提示在线');

// T5 幂等包装（防重入，无 MutationObserver）
ok(v5.indexOf('MutationObserver')<0,'T5a 不用 MutationObserver');
ok(/if\(origRepaint\)hubRepaint=function/.test(v5)&&/if\(origBuild\)buildNav=function/.test(v5)&&/if\(origDetail\)renderDetailTab=function/.test(v5),'T5b 三处叠加包装');
ok(/key!==lastCard\|\|!box\.innerHTML/.test(v5)&&/old\.innerHTML===key\)return/.test(v5),'T5c 内容未变不写 DOM');

// T6 整页 script 编译
let i=0,bad=0;const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;
while((m=re.exec(html))){i++;try{new vm.Script(m[1])}catch(e){bad++;console.log('BAD#'+i+':'+e.message)}}
ok(bad===0,'T6 整页 script 编译 '+i+'/'+i+' bad=0');

// ===== 变异零假绿：篡改后断言必须失败 =====
function mutate(name,repl,shouldCatch){
  const alt=v5.replace(repl[0],repl[1]);
  let caught=false;
  if(shouldCatch==='nodata')caught=!/if\(!c\|\|!c\.cloudSynced\)return false/.test(alt);
  if(shouldCatch==='mock')caught=/getDerived|derived\(/.test(alt);
  if(shouldCatch==='wrap')caught=!/if\(origDetail\)renderDetailTab=function/.test(alt);
  if(shouldCatch==='sev')caught=!/tri_confirm'\?4/.test(alt);
  ok(caught,'MUT '+name+' 被断言捕获（零假绿）');
}
mutate('缺失改回退mock',[/if\(!c\|\|!c\.cloudSynced\)return false;/, 'if(!c)return false;'],'nodata');
mutate('引入getDerived',[/function saDone\(c\)\{/, 'function saDone(c){var _d=getDerived(c.id);'],'mock');
mutate('去档案包装',[/if\(origDetail\)renderDetailTab=function\(\)\{var r=origDetail\.apply\(this,arguments\);try\{paintPane\(\)\}catch\(e\)\{\}return r\};/, ''],'wrap');
mutate('改严重度映射',[/st==='tri_confirm'\?4/, "st==='tri_confirm'?9"],'sev');

console.log('==== V5 RESULT: '+P+' PASS / '+F+' FAIL ====');
process.exit(F?1:0);
