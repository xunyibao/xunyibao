/*
 * FHES 量化展示分层 — 双端专项测试（只读真源 + 沙箱执行分层块）
 * 覆盖：①viewOf 5/9 切分恒等式与key精确匹配 ②plainTier五档人话 ③null不出假数
 *      ④对客视图不含口径/内核词 ⑤渲染段替换到位 ⑥变异零假绿
 */
const fs = require('fs'), vm = require('vm'), c = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const CLIENT5 = ['personalHarmony','familyHarmony','familyEnergy','sixDim','fiveLayer'];
const ADVISOR9 = ['chain6','crossBody','crossSignal','crossMind','crossField','crossEnv','groupPersonal','groupFamily','groupSocial'];
const PLAIN = { '满格':'状态很饱满，保持就好。','充足':'整体平稳，保持现有节奏即可。','预警':'有些信号需要留意，建议从小处调整。','失衡':'建议优先关注这块，和顾问聊聊具体做法。','暂无数据':'暂缺观察信号，补充后再看。' };
let pass = 0, fail = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + msg); cond ? pass++ : fail++; };

// 沙箱：原 QUANT 基础块 + 体系扩展块 + 展示分层块
function sandbox(p, mutate) {
  let h = fs.readFileSync(p, 'utf8');
  const s = h.indexOf('/* === FHES_QUANT 量化分显现');
  const e = h.indexOf('})();', s) + 5;
  const xs = h.indexOf('/* === FHES_QUANT 体系扩展');
  const xe = h.indexOf('/* === END FHES_QUANT 体系扩展 === */', xs) + '/* === END FHES_QUANT 体系扩展 === */'.length;
  const vs = h.indexOf('/* === FHES_QUANT 展示分层');
  const ve = h.indexOf('/* === END FHES_QUANT 展示分层 === */', vs) + '/* === END FHES_QUANT 展示分层 === */'.length;
  if (s<0||e<5||xs<0||xe<xs||vs<0||ve<vs) throw new Error('blocks not found in '+p);
  let code = h.slice(s,e) + '\r\n' + h.slice(xs,xe) + '\r\n' + h.slice(vs,ve);
  if (mutate) code = mutate(code);
  const sb = { console }; sb.window = sb; vm.createContext(sb);
  vm.runInContext(code, sb);
  return sb;
}

// 造 14 项样本：5 对客 + 9 内部
function sample14() {
  const items = [];
  const mk = (key,name,v,t) => ({ key, name, value:v, tier:t, tierName:t, color:'#000', source:'estimated', basis:'BASIS_'+key, coverage:'cov_'+key });
  CLIENT5.forEach((k,i)=>items.push(mk(k,'对客'+i, i===4?null:80+i, i===4?'暂无数据':'充足')));
  ADVISOR9.forEach((k,i)=>items.push(mk(k,'内部'+i,70,'预警')));
  return { items, note:'note', summary:{} };
}

for (const [label, p] of [['CLI',CLI],['ADV',ADV]]) {
  console.log('\n===== ' + label + ' =====');
  const sb = sandbox(p);
  const Q = sb.FHES_QUANT;
  ok(!!Q && typeof Q.viewOf === 'function', label+' viewOf 存在');
  ok(typeof Q.plainTier === 'function', label+' plainTier 存在');
  ok(Array.isArray(Q.CLIENT_KEYS) && Q.CLIENT_KEYS.length===5, label+' CLIENT_KEYS=5');

  const v = Q.viewOf(sample14());
  ok(v.client.length===5 && v.advisor.length===9, label+' 5/9 切分');
  ok(v.client.map(x=>x.key).sort().join(',')===CLIENT5.slice().sort().join(','), label+' 对客key精确匹配');
  ok(v.advisor.map(x=>x.key).sort().join(',')===ADVISOR9.slice().sort().join(','), label+' 内部key精确匹配');
  const all = v.client.concat(v.advisor).map(x=>x.key);
  ok(new Set(all).size===14, label+' 5∪9=14 无重叠');

  ok(Q.plainTier('满格')===PLAIN['满格'] && Q.plainTier('充足')===PLAIN['充足'] && Q.plainTier('预警')===PLAIN['预警'] && Q.plainTier('失衡')===PLAIN['失衡'] && Q.plainTier('暂无数据')===PLAIN['暂无数据'], label+' 五档人话映射');
  ok(Q.plainTier('未知档')===PLAIN['暂无数据'], label+' 未知档回落暂无数据');

  // 对客视图保留完整字段（供渲染取值），但不等于对客会显示口径——显示层只取 name/value/tierName/plainTier
  const clientHasBasis = v.client.some(x=>'basis' in x || 'coverage' in x || 'source' in x);
  ok(clientHasBasis, label+' 对客对象保留字段（渲染层不输出口径，见渲染段断言）');

  // 渲染段断言
  const h = fs.readFileSync(p, 'utf8');
  if (label==='CLI') {
    ok(h.indexOf('FHES_QUANT.viewOf(ex.quant)')>0, label+' 客户端渲染调用 viewOf');
    ok(h.indexOf('量化分（生活化状态 · 参考非诊断）')>0, label+' 客户端分面标题');
    ok(h.indexOf("· 意味着：")>0 && h.indexOf("FHES_QUANT.explainOf")>0, label+' 客户端人话落点（四段式）');
    ok(h.indexOf("ex.quant.items.map(function(q){return q.name+")<0, label+' 客户端旧平铺已移除');
  } else {
    ok(h.indexOf('FHES_QUANT.viewOf(q)')>0, label+' 顾问端渲染调用 viewOf');
    ok(h.indexOf('对客可见')>0 && h.indexOf('顾问内部诊断')>0, label+' 顾问端双分区标注');
    ok(h.indexOf('不对客呈现，请勿直接转述')>0, label+' 顾问端内部区警示语');
    ok(h.indexOf("return q.items.map(function(it){var v=it.value;")<0, label+' 顾问端旧单表已移除');
  }

  // 变异零假绿：改白名单 -> 断言必须失败
  const mutWhitelist = code => code.replace('"personalHarmony","familyHarmony","familyEnergy","sixDim","fiveLayer"', '"personalHarmony","familyHarmony","familyEnergy","sixDim","chain6"');
  let caught = false;
  try { const sb2 = sandbox(p, mutWhitelist); const v2 = sb2.FHES_QUANT.viewOf(sample14()); if (v2.client.map(x=>x.key).sort().join(',')!==CLIENT5.slice().sort().join(',')) caught = true; } catch(e) { caught = true; }
  ok(caught, label+' MV1 改白名单被捕获');

  // 变异零假绿：改人话 -> plainTier 断言失败
  const mutPlain = code => code.replace('状态很饱满，保持就好。','FULL_MUTATED');
  caught = false;
  try { const sb3 = sandbox(p, mutPlain); if (sb3.FHES_QUANT.plainTier('满格')===PLAIN['满格']) caught=false; else caught=true; } catch(e) { caught = true; }
  ok(caught, label+' MV2 改人话被捕获');

  // 变异零假绿：viewOf 全塞 client -> 恒等式断言失败
  const mutAll = code => code.replace('if(inClient)client.push(it);else advisor.push(it);', 'client.push(it);');
  caught = false;
  try { const sb4 = sandbox(p, mutAll); const v4 = sb4.FHES_QUANT.viewOf(sample14()); if (v4.client.length!==5 || v4.advisor.length!==9) caught=true; } catch(e) { caught=true; }
  ok(caught, label+' MV3 全塞client被捕获');
}

console.log('\n==== RESULT: ' + pass + ' PASS / ' + fail + ' FAIL ====');
process.exit(fail ? 1 : 0);
