/*
 * FHES 客户话解释四段式 — 双端专项测试
 * 覆盖：四段齐全/5key映射/客户话转译(stress/duration各档)/estimated转译/
 *      英文枚举不泄漏/top总说明/渲染段替换到位/变异零假绿
 */
const fs = require('fs'), vm = require('vm');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const KEYS5 = ['personalHarmony','familyHarmony','familyEnergy','sixDim','fiveLayer'];
const PLAIN_NAME = {personalHarmony:'身心顺畅度',familyHarmony:'家庭相处状态',familyEnergy:'家庭氛围能量',sixDim:'生活六面状态',fiveLayer:'由内到外的状态'};
let pass=0,fail=0;
const ok=(cond,msg)=>{console.log((cond?'PASS':'FAIL')+' '+msg);cond?pass++:fail++;};

function sandbox(p, mutate){
  let h=fs.readFileSync(p,'utf8');
  const b1=h.indexOf('/* === FHES_QUANT 量化分显现'), b1e=h.indexOf('})();',b1)+5;
  const b2=h.indexOf('/* === FHES_QUANT 体系扩展'), b2e=h.indexOf('/* === END FHES_QUANT 体系扩展 === */',b2)+'/* === END FHES_QUANT 体系扩展 === */'.length;
  const b3=h.indexOf('/* === FHES_QUANT 展示分层'), b3e=h.indexOf('/* === END FHES_QUANT 展示分层 === */',b3)+'/* === END FHES_QUANT 展示分层 === */'.length;
  const b4=h.indexOf('/* === FHES_QUANT 客户话解释'), b4e=h.indexOf('/* === END FHES_QUANT 客户话解释 === */',b4)+'/* === END FHES_QUANT 客户话解释 === */'.length;
  if(b1<0||b2<0||b3<0||b4<0||b4e<b4)throw new Error('blocks not found '+p);
  let code=h.slice(b1,b1e)+'\r\n'+h.slice(b2,b2e)+'\r\n'+h.slice(b3,b3e)+'\r\n'+h.slice(b4,b4e);
  if(mutate)code=mutate(code);
  const sb={console};sb.window=sb;vm.createContext(sb);vm.runInContext(code,sb);
  return sb;
}
const RAW1={duration:'几周',impact:'睡眠',stress:'有一点'};
const RAW2={duration:'几天',impact:'精神',stress:'没有'};

for(const [label,p] of [['CLI',CLI],['ADV',ADV]]){
  console.log('\n===== '+label+' =====');
  const sb=sandbox(p),Q=sb.FHES_QUANT;
  ok(typeof Q.explainOf==='function',label+' explainOf 存在');

  const e1=Q.explainOf(Q.quantOf(RAW1),RAW1);
  ok(typeof e1.top==='string'&&e1.top.indexOf('同一组回答')>0,label+' top 总说明存在');
  ok(e1.items.length===5,label+' 对客 5 项');
  ok(e1.items.map(x=>x.key).join(',')===KEYS5.join(','),label+' 5 key 顺序精确');

  let fourOK=true,plainOK=true,enLeak=false;
  e1.items.forEach(it=>{
    if(!(typeof it.what==='string'&&it.what.length>2))fourOK=false;
    if(!(typeof it.why==='string'&&it.why.indexOf('你说')===0))fourOK=false;
    if(!(typeof it.meaning==='string'&&it.meaning.length>2))fourOK=false;
    if(!(typeof it.basisText==='string'&&it.basisText.indexOf('依据')===0))fourOK=false;
    if(it.plainName!==PLAIN_NAME[it.key])plainOK=false;
    const all=[it.what,it.why,it.meaning,it.basisText].join(' ');
    if(/harmony|CHAIN6|normChain6|estimated|measured|coverage|source[:=]/.test(all))enLeak=true;
  });
  ok(fourOK,label+' 每项四段齐全');
  ok(plainOK,label+' 客户话 name 映射精确');
  ok(!enLeak,label+' 英文枚举/技术口径不泄漏');

  // 客户话转译：RAW1 压力有一点/几周 -> 有些压力/持续了几周
  ok(e1.items[0].why.indexOf('有些压力')>0&&e1.items[0].why.indexOf('持续了几周')>0,label+' RAW1 压力+时长客户话转译');
  // RAW2 压力没有/几天 -> 压力轻/时间短
  const e2=Q.explainOf(Q.quantOf(RAW2),RAW2);
  ok(e2.items[0].why.indexOf('压力轻')>0&&e2.items[0].why.indexOf('时间短')>0,label+' RAW2 压力+时长客户话转译');
  // 档位人话
  ok(e1.items[0].meaning==='建议优先关注这块，和顾问聊聊具体做法。',label+' 失衡档人话');
  ok(e2.items[0].meaning==='整体平稳，保持现有节奏即可。',label+' 充足档人话');
  // estimated 转译
  ok(e1.items[0].basisText.indexOf('根据回答估算的，非实测')>0,label+' estimated 转客户话');
  // 缺 raw 不崩
  const e3=Q.explainOf(Q.quantOf(null),null);
  ok(e3.items.length===5&&e3.items[0].why.indexOf('未提及')>0,label+' 缺 raw 降级不崩');
  // null 档不假数
  const e4=Q.explainOf(Q.quantOf({}),{});
  ok(e4.items[0].meaning==='暂缺观察信号，补充后再看。',label+' 暂无数据档人话');

  // 渲染段断言
  const h=fs.readFileSync(p,'utf8');
  if(label==='CLI'){
    ok(h.indexOf('FHES_QUANT.explainOf(ex.quant')>0,label+' 客户端调用 explainOf');
    ok(h.indexOf('· 看什么：')>0&&h.indexOf('· 为何这个分：')>0&&h.indexOf('· 意味着：')>0,label+' 客户端四段渲染');
    ok(h.indexOf("_pt(_q.tierName)")<0,label+' 客户端旧一句话卡片已移除');
  }else{
    ok(h.indexOf('FHES_QUANT.explainOf(q')>0,label+' 顾问端对客区调用 explainOf');
    ok(h.indexOf('· 看什么：')>0&&h.indexOf('· 为何这个分：')>0,label+' 顾问端对客区四段渲染');
    ok(h.indexOf("source:'+escHtml(it.source")>0,label+' 顾问端内部区口径仍在');
  }

  // 变异零假绿
  // MV1 改客户话 name -> plainName 断言失败
  let caught=false;
  try{const s2=sandbox(p,c=>c.replace('personalHarmony:"身心顺畅度"','personalHarmony:"MUTATED_NAME"'));if(s2.FHES_QUANT.explainOf(Q.quantOf(RAW1),RAW1).items[0].plainName===PLAIN_NAME.personalHarmony)caught=false;else caught=true;}catch(e){caught=true;}
  ok(caught,label+' MV1 改客户话name被捕获');
  // MV2 去掉 why 的"你说"前缀 -> 四段断言失败
  caught=false;
  try{const s3=sandbox(p,c=>c.replace('var lead="你说"+sp+"、"+dp;','var lead=sp+"、"+dp;'));if(s3.FHES_QUANT.explainOf(Q.quantOf(RAW1),RAW1).items[0].why.indexOf('你说')===0)caught=false;else caught=true;}catch(e){caught=true;}
  ok(caught,label+' MV2 改why前缀被捕获');
  // MV3 让 basisText 泄漏英文 -> enLeak 断言失败
  caught=false;
  try{const s4=sandbox(p,c=>c.replace('return "依据：你刚回答的压力感受 + 持续时间；这是根据回答估算的，非实测。";','return "estimated basis CHAIN6";'));const it=s4.FHES_QUANT.explainOf(Q.quantOf(RAW1),RAW1).items[0];if(/estimated|CHAIN6/.test(it.basisText))caught=true;}catch(e){caught=true;}
  ok(caught,label+' MV3 英文泄漏被捕获');
}

console.log('\n==== RESULT: '+pass+' PASS / '+fail+' FAIL ====');
process.exit(fail?1:0);
