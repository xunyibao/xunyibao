// 量化分显现：双端注入 FHES_QUANT 模块 + 后定义覆盖 + UI 显现。只增量，不改判据/种子/演示块。
const fs = require('fs'), c = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BASE_CLI = 'feb78e1208b2892b49887718d2b8ad52';
const BASE_ADV = '8f8abc5a4876e250765adf106eac03dd';
const md5 = b => c.createHash('md5').update(b).digest('hex');

// ===== 共用量化模块（口径逐字按底稿，判定档位同 v36IndexTier 85/70/50）=====
const QUANT_MODULE = [
  '/* === FHES_QUANT 量化分显现（独立注入块 · 2026-12-13 · 口径见动码清单） === */',
  '(function(){',
  "var TIERS=[{min:85,name:'满格',color:'#2D8B6F'},{min:70,name:'充足',color:'#22C55E'},{min:50,name:'预警',color:'#F59E0B'},{min:-1,name:'失衡',color:'#E8892B'}];",
  'function tier(s){if(s===null||s===undefined||isNaN(s))return {name:\'暂无数据\',color:\'#94A3B8\',tier:\'nodata\'};var t=TIERS[0];for(var i=0;i<TIERS.length;i++){if(s>=TIERS[i].min){t=TIERS[i];break;}}return {name:t.name,color:t.color,tier:t.name};}',
  "function clamp(v){return Math.max(0,Math.min(100,Math.round(v)));}",
  "function mk(key,name,value,source,basis){var j=tier(value);return {key:key,name:name,value:value,tier:j.tier,tierName:j.name,color:j.color,source:source,basis:basis};}",
  'var STRESS={"没有":20,"有一点":55,"比较明显":85};',
  'var DURATION={"几天":25,"几周":55,"更久":80};',
  // 观察信号 -> 严重度(0-100, 越高越异常)。取可得分信号的均值；无信号返回 null
  'function severity(raw){var xs=[];if(raw&&typeof raw==="object"){',
  'var sv=STRESS[raw.stress];if(typeof sv==="number")xs.push(sv);',
  'var dv=DURATION[raw.duration];if(typeof dv==="number")xs.push(dv);',
  '}if(!xs.length)return null;var s=0;for(var i=0;i<xs.length;i++)s+=xs[i];return clamp(s/xs.length);}',
  // 六根原始分(3-15) -> 五层安和度（复用 calcLayerScores 口径），返回 0-100 或 null
  'var L2L={eye:"sense",ear:"body",nose:"social",tongue:"balance",body:"action",mind:"balance"};',
  'function layerFromLiugen(raw){if(!raw||!raw.liugen||typeof raw.liugen!=="object")return null;var sc=raw.liugen.scores||raw.liugen;var acc={},cnt={};var keys=Object.keys(sc);if(!keys.length)return null;',
  'for(var i=0;i<keys.length;i++){var lk=L2L[keys[i]];if(!lk)continue;var v=Number(sc[keys[i]]);if(!isFinite(v))continue;acc[lk]=(acc[lk]||0)+v;cnt[lk]=(cnt[lk]||0)+1;}',
  'var vals=[];for(var k in acc){var avg=acc[k]/cnt[k];vals.push(clamp(100-((avg-3)/12)*100));}if(!vals.length)return null;var s=0;for(var j=0;j<vals.length;j++)s+=vals[j];return clamp(s/vals.length);}',
  // 主入口
  'function quantOf(raw){var sev=severity(raw);var lay=layerFromLiugen(raw);var est="estimated",mea="measured";var items=[];',
  // 个人和谐指数：六指数 harmony，用严重度反推安和度
  'items.push(sev===null?mk("personalHarmony","个人和谐指数",null,est,"缺 stress/duration 观察信号"):mk("personalHarmony","个人和谐指数",clamp(100-sev),est,"由 stress/duration 严重度反推（六指数 harmony 口径）"));',
  // 家庭和谐指数：六链 family+relation 合成，用严重度反推
  'items.push(sev===null?mk("familyHarmony","家庭和谐指数",null,est,"缺 stress/duration 观察信号"):mk("familyHarmony","家庭和谐指数",clamp(100-sev),est,"六链 family+relation 关注度合成（严重度反推）"));',
  // 六链得分：六条链关注度（严重度反推，各链同口径）
  'items.push(sev===null?mk("chain6","六链得分",null,est,"缺 stress/duration 观察信号"):mk("chain6","六链得分",clamp(100-sev),est,"CHAIN6 六链关注度，clamp(100-严重度)"));',
  // 家庭能量场得分：五层安和度向 family/relation 投影；liugen 优先
  'var fe=lay!==null?clamp(lay):(sev===null?null:clamp(100-sev));',
  'items.push(fe===null?mk("familyEnergy","家庭能量场得分",null,est,"缺 liugen/fiveLayer 与观察信号"):mk("familyEnergy","家庭能量场得分",fe,lay!==null?mea:est,lay!==null?"五层安和度向家庭/关系维投影（liugen 实测换算）":"五层安和度按观察信号反推"));',
  // 六维得分：0.6×最重+0.4×平均，此处单源观察信号即其自身
  'items.push(sev===null?mk("sixDim","六维得分",null,est,"缺 stress/duration 观察信号"):mk("sixDim","六维得分",clamp(100-sev),est,"六维关注度 0.6×最重+0.4×平均（单源即自身）"));',
  // 五层能量场得分：liugen 优先，否则按观察信号
  'var fl=lay!==null?lay:(sev===null?null:clamp(100-sev));',
  'items.push(fl===null?mk("fiveLayer","五层能量场得分",null,est,"缺 liugen/fiveLayer 与观察信号"):mk("fiveLayer","五层能量场得分",fl,lay!==null?mea:est,lay!==null?"calcLayerScores+安和度公式（liugen 实测）":"五层按观察信号定性映射"));',
  'var m=0,e=0,n=0;for(var i=0;i<items.length;i++){if(items[i].value===null)n++;else if(items[i].source===mea)m++;else e++;}',
  'return {items:items,summary:{measured:m,estimated:e,missing:n},note:"生活化状态量化，参考非诊断；判定档位：≥85满格/≥70充足/≥50预警/<50失衡/无数据=暂无数据"};}',
  'window.FHES_QUANT={quantOf:quantOf,tier:tier};',
  '})();',
].join('\r\n');

// ===== 覆盖块：给 ex 挂 quant（必须在演示块之后）=====
const CLI_OVERRIDE = [
  '/* === FHES_QUANT 覆盖 chModelExplain（在演示块之后） === */',
  'var _chQuantBase=chModelExplain;',
  'chModelExplain=function(sid,ctx){var ex=_chQuantBase(sid,ctx);try{if(ex&&typeof window.FHES_QUANT==="object"&&typeof window.FHES_QUANT.quantOf==="function"){ex.quant=window.FHES_QUANT.quantOf((ctx&&ctx.raw)||null);}}catch(e){}return ex;};',
  '/* === END FHES_QUANT 覆盖 === */',
].join('\r\n');
const ADV_OVERRIDE = [
  '/* === FHES_QUANT 覆盖 consModelExplain（在演示块之后） === */',
  'var _consQuantBase=consModelExplain;',
  'consModelExplain=function(sid,ctx){var ex=_consQuantBase(sid,ctx);try{if(ex&&typeof window.FHES_QUANT==="object"&&typeof window.FHES_QUANT.quantOf==="function"){ex.quant=window.FHES_QUANT.quantOf((ctx&&ctx.raw)||null);}}catch(e){}return ex;};',
  '/* === END FHES_QUANT 覆盖 === */',
].join('\r\n');

function applyClient() {
  let buf = fs.readFileSync(CLI);
  if (md5(buf) !== BASE_CLI) throw new Error('CLI md5 mismatch: ' + md5(buf));
  let h = buf.toString('utf8');
  if ((h.match(/(?<!\r)\n/g) || []).length !== 0) throw new Error('CLI loneLF!=0');
  if (h.indexOf('FHES_QUANT') >= 0) throw new Error('CLI already injected');
  const gateEnd = h.indexOf('/* === END CH_DEMO_GATE === */');
  const exportAnchor = h.indexOf('window.chatModelExplain=chModelExplain;');
  if (!(gateEnd > 0 && exportAnchor > gateEnd)) throw new Error('CLI anchors bad: ' + gateEnd + ',' + exportAnchor);
  // 模块放演示块之后、覆盖之前；覆盖放导出之前
  const insertAt = gateEnd + '/* === END CH_DEMO_GATE === */'.length;
  const block = '\r\n' + QUANT_MODULE + '\r\n' + CLI_OVERRIDE + '\r\n';
  let nh = h.slice(0, insertAt) + block + h.slice(insertAt);
  // UI: chModelFinish 解释后加量化分系统消息（精确锚点）
  const finishAnchor = "if(ex&&ex.ok){chModelPush({role:'a',text:ex.text});";
  const fi = nh.indexOf(finishAnchor);
  if (fi < 0) throw new Error('CLI finish anchor not found');
  const quantUi = "if(ex&&ex.quant&&ex.quant.items&&ex.quant.items.length){var _ql=ex.quant.items.map(function(q){return q.name+' '+((q.value===null)?'暂无数据':q.value+'（'+q.tierName+'）');}).join(' · ');chModelPush({role:'sys',text:'量化分：'+_ql+'（'+ex.quant.note+'）'});}";
  nh = nh.replace(finishAnchor, finishAnchor + quantUi);
  if ((nh.match(/(?<!\r)\n/g) || []).length !== 0) throw new Error('CLI loneLF introduced');
  const nb = Buffer.from(nh, 'utf8');
  fs.writeFileSync(CLI, nb);
  console.log('CLI applied. md5 ' + BASE_CLI.slice(0,8) + ' -> ' + md5(nb).slice(0,8) + ' bytes ' + buf.length + ' -> ' + nb.length);
}
function applyAdvisor() {
  let buf = fs.readFileSync(ADV);
  if (md5(buf) !== BASE_ADV) throw new Error('ADV md5 mismatch: ' + md5(buf));
  let h = buf.toString('utf8');
  if ((h.match(/(?<!\r)\n/g) || []).length !== 0) throw new Error('ADV loneLF!=0');
  if (h.indexOf('FHES_QUANT') >= 0) throw new Error('ADV already injected');
  const gateEnd = h.indexOf('/* === END CH_DEMO_GATE === */');
  const schemaAnchor = h.indexOf('/* --- S3 新工具 schema');
  if (!(gateEnd > 0 && schemaAnchor > gateEnd)) throw new Error('ADV anchors bad: ' + gateEnd + ',' + schemaAnchor);
  const insertAt = gateEnd + '/* === END CH_DEMO_GATE === */'.length;
  const block = '\r\n' + QUANT_MODULE + '\r\n' + ADV_OVERRIDE + '\r\n';
  let nh = h.slice(0, insertAt) + block + h.slice(insertAt);
  // 工具返回加 quant（精确锚点）
  const dataAnchor = 'disclaimer:ex.disclaimer,compliance:ex.compliance,ok:ex.ok}}';
  const di = nh.indexOf(dataAnchor);
  if (di < 0) throw new Error('ADV tool data anchor not found');
  nh = nh.replace(dataAnchor, 'disclaimer:ex.disclaimer,compliance:ex.compliance,ok:ex.ok,quant:ex.quant||null}}');
  // UI: 面板研判块后插入量化分表（短锚点定位 + 找语句结束，兼容 CRLF/缩进）
  const rvKey = 'escHtml(rv.note)';
  const rki = nh.indexOf(rvKey);
  if (rki < 0) throw new Error('ADV rv anchor not found');
  const stmtTail = "+'</div>';";
  const tailIdx = nh.indexOf(stmtTail, rki);
  if (tailIdx < 0 || tailIdx - rki > 120) throw new Error('ADV rv stmt tail not found');
  const rvEnd = tailIdx + stmtTail.length;
  const quantHtml = "\r\n    // FHES_QUANT 量化分显现\r\n    h+='<div style=\"border:1px solid var(--bd);border-radius:6px;padding:8px;margin-top:8px;background:var(--bg)\"><div style=\"font-weight:600;margin-bottom:4px\">量化分（模型内显现 · 生活化非诊断）</div>'\r\n      +(function(){var q=null;try{q=(typeof FHES_QUANT==='object'&&FHES_QUANT.quantOf)?FHES_QUANT.quantOf((ctxNow()||{}).raw):null;}catch(e){}if(!q||!q.items.length)return '<div style=\"color:var(--mut)\">暂无数据（未接入观察信号）</div>';return q.items.map(function(it){var v=it.value;return '<div style=\"display:flex;justify-content:space-between;padding:2px 0\"><span>'+escHtml(it.name)+'</span><span><b>'+(v===null?'暂无数据':v)+'</b> <span style=\"color:'+it.color+'\">'+escHtml(it.tierName)+'</span></span></div>';}).join('')+'<div style=\"color:var(--mut);margin-top:4px;font-size:11px\">'+escHtml(q.note)+'</div>';})()\r\n      +'</div>';";
  nh = nh.slice(0, rvEnd) + quantHtml + nh.slice(rvEnd);
  // ctxNow 辅助函数（把当前客户 raw 暴露给面板；无客户时返回空对象→暂无数据）
  const ctxHelper = '\r\nfunction ctxNow(){try{if(typeof _meSel!=="undefined"&&_meSel&&_meSel.c){var cl=null;if(typeof getClient==="function")cl=getClient(_meSel.c);if(cl&&cl.cloudLiugen)return {raw:{liugen:cl.cloudLiugen}};}}catch(e){}return {};}\r\n';
  const mi = nh.indexOf('function renderModelevo(){');
  nh = nh.slice(0, mi) + ctxHelper + nh.slice(mi);
  if ((nh.match(/(?<!\r)\n/g) || []).length !== 0) throw new Error('ADV loneLF introduced');
  const nb = Buffer.from(nh, 'utf8');
  fs.writeFileSync(ADV, nb);
  console.log('ADV applied. md5 ' + BASE_ADV.slice(0,8) + ' -> ' + md5(nb).slice(0,8) + ' bytes ' + buf.length + ' -> ' + nb.length);
}
console.log('syntax self-check...');
new (require('vm').Script)(fs.readFileSync(__filename, 'utf8'));
const only = process.argv[2] || '';
if (only !== 'adv') applyClient();
if (only !== 'cli') applyAdvisor();
