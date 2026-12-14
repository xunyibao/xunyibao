// 动码：双端注入「客户话解释」四段式文案升级（保留分 + 加解释）
// 不动引擎/判据/种子/分值/工具字段；新增独立块 explainOf，替换两端对客渲染段
// 纪律：先全量校验（base md5 + 锚点唯一），通过后才统一写入
const fs = require('fs'), c = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BASE = { CLI: '967de9b0986961c019a76b71afe4f268', ADV: '110d7666b8b02908c9962d0b40eee333' };
const md5buf = b => c.createHash('md5').update(b).digest('hex');
const crlf = s => s.replace(/\r?\n/g, '\r\n');
const ENDMARK = '/* === END FHES_QUANT 展示分层 === */';
const EXPLAIN_MARK = 'FHES_QUANT 客户话解释';

// 客户话解释模块：explainOf(q, raw) -> {top, items:[{key,plainName,what,why,meaning,basisText}]}
const EXPLAIN_BLOCK = `/* === FHES_QUANT 客户话解释：四段式（保留分+加解释）· 2026-12-13 · 见规格V1.1 === */
(function(){
var Q=window.FHES_QUANT;
if(!Q||typeof Q.viewOf!=="function")return;
var PLAIN_NAME={personalHarmony:"身心顺畅度",familyHarmony:"家庭相处状态",familyEnergy:"家庭氛围能量",sixDim:"生活六面状态",fiveLayer:"由内到外的状态"};
var WHAT={personalHarmony:"你整体的身体与情绪是否平稳、有没有紧绷感",familyHarmony:"你和家人的相处是否顺畅、会不会牵扯你的精力",familyEnergy:"你身边环境的支持感是否充足",sixDim:"身体、精神、情绪等几个生活面是否均衡",fiveLayer:"从身体感受到精神状态的整体层次"};
var STRESS_PLAIN={"没有":"压力轻","有一点":"有些压力","比较明显":"压力较明显"};
var DUR_PLAIN={"几天":"时间短","几周":"持续了几周","更久":"持续较久"};
var TOP="以下 5 项来自你同一组回答，看的是同一状态的不同侧面，分值接近是正常的；如需分别看清，可补充更具体的情况。";
function whyOf(raw,tierName){
  var sp=(raw&&STRESS_PLAIN[raw.stress])||"未提及压力",dp=(raw&&DUR_PLAIN[raw.duration])||"未提及时长";
  var lead="你说"+sp+"、"+dp;
  if(tierName==="暂无数据")return lead+"，信息不足，暂不判断。";
  if(tierName==="满格"||tierName==="充足")return lead+"，整体处在平稳区间。";
  if(tierName==="预警")return lead+"，有些信号需要留意。";
  return lead+"，这块比较明显，值得关注。";
}
function basisText(it){
  if(!it)return "";
  if(it.source==="measured")return "依据：实测数据（非估算）。";
  return "依据：你刚回答的压力感受 + 持续时间；这是根据回答估算的，非实测。";
}
function explainOf(q,raw){
  var v=Q.viewOf(q)||{client:[]},items=[],i,it,key;
  for(i=0;i<v.client.length;i++){
    it=v.client[i];key=it.key;
    items.push({
      key:key,
      plainName:PLAIN_NAME[key]||it.name,
      what:WHAT[key]||"这项生活化状态的观察",
      why:whyOf(raw,it.tierName),
      meaning:(Q.plainTier&&Q.plainTier(it.tierName))||"",
      basisText:basisText(it)
    });
  }
  return {top:TOP,items:items};
}
Q.explainOf=explainOf;
})();
/* === END FHES_QUANT 客户话解释 === */`;

// 客户端渲染段：当前分面卡片 -> 保留分+四段式（动态提取锚点）
function cliOldFrom(h) {
  const s = h.indexOf("if(ex&&ex.quant&&ex.quant.items&&ex.quant.items.length){var _v=");
  if (s < 0) return null;
  const e = h.indexOf("chModelPush({role:'sys',text:'依据：证据 '", s);
  if (e < 0) return null;
  return h.slice(s, e);
}
const CLI_NEW = "if(ex&&ex.quant&&ex.quant.items&&ex.quant.items.length){var _v=FHES_QUANT.viewOf?FHES_QUANT.viewOf(ex.quant):{client:ex.quant.items};var _eo=FHES_QUANT.explainOf?FHES_QUANT.explainOf(ex.quant,(ctx&&ctx.raw)||raw):{top:'',items:[]};var _ql='量化分（生活化状态 · 参考非诊断）\\n'+_eo.top;for(var _qi=0;_qi<_eo.items.length;_qi++){var _e=_eo.items[_qi],_it=_v.client[_qi]||{};_ql+='\\n'+_e.plainName+'  '+((_it.value===null)?'—':_it.value)+'  ['+_it.tierName+']'+'\\n  · 看什么：'+_e.what+'\\n  · 为何这个分：'+_e.why+'\\n  · 意味着：'+_e.meaning+'\\n  · '+_e.basisText;} _ql+='\\n判定：满格≥85 / 充足≥70 / 预警≥50 / 失衡<50';chModelPush({role:'sys',text:_ql});}";

// 顾问端：仅改「对客可见」区渲染（双分区内部区不动）；动态提取锚点
function advOldFrom(h) {
  const s = h.indexOf("var vw=(FHES_QUANT.viewOf)?FHES_QUANT.viewOf(q):{client:q.items,advisor:[]};var row=function(it,detail){");
  if (s < 0) return null;
  const e = h.indexOf("for(var j=0;j<vw.advisor.length;j++)", s);
  if (e < 0) return null;
  return h.slice(s, e);
}
const ADV_NEW = `var vw=(FHES_QUANT.viewOf)?FHES_QUANT.viewOf(q):{client:q.items,advisor:[]};var ex=(FHES_QUANT.explainOf)?FHES_QUANT.explainOf(q,(ctxNow()||{}).raw):{top:'',items:[]};var row=function(it,detail){var v=it.value;return '<div style="padding:3px 0;border-bottom:1px dashed var(--bd)"><div style="display:flex;justify-content:space-between"><span>'+escHtml(it.name)+'</span><span><b>'+(v===null?'暂无数据':v)+'</b> <span style="color:'+it.color+'">'+escHtml(it.tierName)+'</span></span></div>'+(detail?'<div style="color:var(--mut);font-size:10px;margin-top:2px">source:'+escHtml(it.source||'—')+' · coverage:'+escHtml(it.coverage||'—')+' · '+escHtml(it.basis||'—')+'</div>':'')+'</div>';};var h2='<div style="font-weight:600;color:var(--primary);margin:6px 0 2px">① 对客可见 · '+vw.client.length+' 项（客户也会看到这部分）</div>';h2+='<div style="color:var(--mut);font-size:10px;margin-bottom:4px">'+escHtml(ex.top)+'</div>';for(var i=0;i<vw.client.length;i++){var _e=ex.items[i]||{},_it=vw.client[i];h2+=row(_it,false);h2+='<div style="color:var(--mut);font-size:10px;margin:1px 0 4px 8px">· 看什么：'+escHtml(_e.what||'')+'<br>· 为何这个分：'+escHtml(_e.why||'')+'<br>· 意味着：'+escHtml(_e.meaning||'')+'<br>· '+escHtml(_e.basisText||'')+'</div>';}h2+='<div style="font-weight:600;color:var(--dng,#E8892B);margin:10px 0 2px">② 顾问内部诊断 · '+vw.advisor.length+' 项（不对客呈现，请勿直接转述）</div>';`;

const JOBS = [
  { label: 'CLI', path: CLI, renderNew: CLI_NEW, dyn: cliOldFrom },
  { label: 'ADV', path: ADV, renderNew: crlf(ADV_NEW), dyn: advOldFrom },
];

// 阶段1：全量校验
const staged = [];
for (const j of JOBS) {
  const raw = fs.readFileSync(j.path), h = raw.toString('utf8'), got = md5buf(raw);
  if (got !== BASE[j.label]) throw new Error(j.label + ' base md5 mismatch: ' + got);
  if (h.indexOf(EXPLAIN_MARK) >= 0) throw new Error(j.label + ' already injected');
  const ei = h.indexOf(ENDMARK);
  if (ei < 0) throw new Error(j.label + ' END display-layer marker not found');
  const renderOld = j.dyn(h);
  if (!renderOld) throw new Error(j.label + ' dynamic render anchor extract failed');
  const ci = h.indexOf(renderOld);
  if (ci < 0 || h.indexOf(renderOld, ci + 1) >= 0) throw new Error(j.label + ' render anchor missing or not unique');
  const loneLF = (h.match(/(?<!\r)\n/g) || []).length;
  staged.push({ ...j, renderOld, h, ci, loneLF });
  console.log(j.label + ' CHECK ok base=' + got + ' anchor@' + ci + ' anchorLen=' + renderOld.length + ' loneLF=' + loneLF);
}

// 阶段2：统一写入
for (const s of staged) {
  let h = s.h;
  const after = h.indexOf(ENDMARK) + ENDMARK.length;
  h = h.slice(0, after) + '\r\n' + crlf(EXPLAIN_BLOCK) + h.slice(after);
  const ci = h.indexOf(s.renderOld);
  h = h.slice(0, ci) + s.renderNew + h.slice(ci + s.renderOld.length);
  fs.writeFileSync(s.path, Buffer.from(h, 'utf8'));
  console.log(s.label + ' WRITTEN -> ' + md5buf(Buffer.from(h, 'utf8')) + ' bytes=' + Buffer.byteLength(h, 'utf8'));
}
