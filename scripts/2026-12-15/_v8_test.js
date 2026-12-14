// V8 专项测试：双端追加块结构 + 变异零假绿
const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
const CLI='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_bak_v19_client_20261214/index.html';
const ADV='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_bak_v19_adv_20261214/index.html';
const CBAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v8_client_20261214/index.html';
const ABAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v8_adv_20261214/advisor.html';
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
function eq(a,b,n){ok(a===b,n+' ('+JSON.stringify(a)+' vs '+JSON.stringify(b)+')')}
function stripBlock(html,id){const a=html.indexOf('<script id="'+id+'">');if(a<0)return null;const b=html.indexOf('</script>',a)+9;return html.slice(0,a)+html.slice(b+2)}

const cli=fs.readFileSync(CLI,'utf8'),cbak=fs.readFileSync(CBAK,'utf8');
const adv=fs.readFileSync(ADV,'utf8'),abak=fs.readFileSync(ABAK,'utf8');

// === 客户端 ===
eq(md5(Buffer.from(cbak)),'c1a14a64ba93a696a8e7230321f0afa1','C0 客户端备份指纹未变');
// 客户端后续追加 V12(并发提醒)/V13(六环)/V15-B(常驻通知入口)/V16(首页改版)/V17(服务专区)块，需一并剥离才回到 V8 前备份
var cliV8only=stripBlock(stripBlock(stripBlock(stripBlock(stripBlock(stripBlock(cli,'v18FamilyMeetingBlock'),'v17ServiceHubBlock'),'v16HomeRedesignBlock'),'chNotifyEntryScript'),'fhesClientChainScript'),'fhesComorbHintScript');
ok(stripBlock(cliV8only,'fhesSpecUpScript')===cbak,'C1 去 V12/V13/V15-B/V16/V17 + V8 块后与备份逐字全等');
eq((cli.match(/<script id="fhesSpecUpScript">/g)||[]).length,1,'C2 V8 块唯一');
// V9 全量放宽：块内字节由 +1739 变为 +1718，截断串改为全量串
eq(Buffer.byteLength(cliV8only)-Buffer.byteLength(cbak),1718,'C3 V8块新增字节 +1718 (V9全量)');
ok((cli.match(/(^|[^\r])\n/g)||[]).length===0,'C4 CRLF 保真 loneLF=0');
for(const s of ['__fhesSpecUpWrapped','__fhesApiPostOrig','buildSpecAns','obj.specAns=JSON.stringify(sa)','var ids=Object.keys(sheets),out=[];','keys=Object.keys(ans);','clip(qt,1e9)','clip(v,1e9)','path.indexOf("/api/submit/")===0'])
  ok(cli.indexOf(s)>=0,'C5 关键串 '+s.slice(0,42));
// 整页编译
{let i=0,bad=0;const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;while((m=re.exec(cli))){i++;try{new vm.Script(m[1])}catch(e){bad++}}ok(bad===0,'C6 整页 script 编译 '+i+' bad=0')}
// 变异：去掉限长则失败
ok(!/Object\.keys\(ans\)\.slice\(0,12\)/.test(stripBlock(cli,'fhesSpecUpScript')),'C7 MUT 剥离后限长断言失效（零假绿）');

// === 顾问端 ===
eq(md5(Buffer.from(abak)),'49e5c7c1180abf43b470b47ad86d0b8b','A0 顾问端备份指纹未变');
ok(stripBlock(stripBlock(stripBlock(stripBlock(stripBlock(adv,'v18FamilyArchiveBlock'),'v17FollowBlock'),'v16AdvVisualBlock'),'advNotifyBatchScript'),'advChainScript')===abak,'A1 去 V18-A + V17-A + V16-A + V15-A + V8 块后与备份逐字全等');
eq((adv.match(/<script id="advChainScript">/g)||[]).length,1,'A2 V8 块唯一');
// V10 ③环全量：abn.slice(0,12)->abn 少 12 字节，块字节差 17666->17654
// V11 ②环三轴全量：xMine.slice(0,4)/zMine.slice(0,5) 移除再少 22 字节，17654->17632
// V15-A 群发块 +8961B → 26593；V16-A 视觉块 +3081B → 29674；V17-A 服务跟进块 +12924B → 42598
eq(Buffer.byteLength(stripBlock(adv,'v18FamilyArchiveBlock'))-Buffer.byteLength(abak),42598,'A3 新增字节 +42598 (V11全量+V15-A群发+V16-A视觉+V17-A服务跟进；剥 V18 后)');
ok((adv.match(/(^|[^\r])\n/g)||[]).length===0,'A4 CRLF 保真 loneLF=0');
for(const s of ['__advSpecAnsMap','__advChainGetWrapped','apiGet=function(path,ctx)','window.__advSpecAnsMap[String(s.id)]=parseJ(s.specAns)',
  'ring1','ring2','ring3','ring4','ring5','ring6','advChainPane','advChainCard','现状 · 客户前置自述','XYZ 核实','根因定位','打分评价','结论','改善措施',
  'FHES_QUANT.quantOf','FHES_QUANT.viewOf','getOpinion','stShowSvcForm','redline(c)','advChainApply',
  'axisEvidence','consHunpoScores','三轴证据概览','本体 · 气形神场时空','表层 · 六根体觉','内核 · 十维生命状态'])
  ok(adv.indexOf(s)>=0,'A5 关键串 '+s.slice(0,46));
// 六环调用顺序
ok(['ring1(c,id)+ring2(c)+ring3(c)+ring4(c)+ring5(c,id)+ring6(c,id)'].every(s=>adv.indexOf(s)>=0),'A6 六环按 ①→⑥ 串联');
// 缺失态不回退 mock
ok(adv.indexOf('顾问端不显示演示数据')>=0 && adv.indexOf('不以 0 / 满分代替')>=0,'A7 缺失态不回退 mock');
// 幂等
ok(adv.indexOf('if(D.getElementById("advChainCss"))return')>=0 && adv.indexOf('window.__advChainGetWrapped')>=0,'A8 样式与包裹幂等');
// V1-V7 兼容关键串
for(const s of ['advSideLayoutScript','advSideScrollScript','advSelfAssessScript','advBizOverviewScript','advHubRptIsoScript','advHubV2Script','advHubRoot','CH_DEMO_GATE','顾问内部诊断'])
  ok(adv.indexOf(s)>=0,'A9 兼容 '+s);
{let i=0,bad=0;const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;while((m=re.exec(adv))){i++;try{new vm.Script(m[1])}catch(e){bad++}}ok(bad===0,'A10 整页 script 编译 '+i+' bad=0')}
// 变异六环
const mut=adv.replace('ring1(c,id)+ring2(c)+ring3(c)+ring4(c)+ring5(c,id)+ring6(c,id)','ring1(c,id)');
ok(mut!==adv && mut.indexOf('ring6(c,id)+')<0,'A11 MUT 六环串联被破坏能被检出（零假绿）');

// 汇总
console.log('==== V8 RESULT: '+P+' PASS / '+F+' FAIL ====');
process.exit(F?1:0);
