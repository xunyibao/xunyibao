// 动码：双端注入「量化展示分层」（对客5/顾问9），不改引擎/判据/种子/工具字段
// 追加独立 IIFE（viewOf + plainTier）于体系扩展 END 之后；替换两端渲染段
// 纪律：先对两端全量校验（base md5 + 锚点存在且唯一），全部通过后才统一写入
const fs = require('fs'), c = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BASE = { CLI: '54a37302eaa7a45f59a3ab3d9a987060', ADV: 'e5b489ec436017efa2b7c51aac8ea95f' };
const md5buf = b => c.createHash('md5').update(b).digest('hex');
const crlf = s => s.replace(/\r?\n/g, '\r\n');
const ENDMARK = '/* === END FHES_QUANT 体系扩展 === */';
const VIEW_MARK = 'FHES_QUANT 展示分层';

// 独立分层模块：viewOf(items)->{client:[5],advisor:[9]}；plainTier(tierName)->人话
const VIEW_BLOCK = `/* === FHES_QUANT 展示分层：对客5项 / 顾问内部9项 · 2026-12-13 · 见展示分层规格V1.0 === */
(function(){
var Q=window.FHES_QUANT;
if(!Q||typeof Q.quantOf!=="function")return;
var CLIENT_KEYS=["personalHarmony","familyHarmony","familyEnergy","sixDim","fiveLayer"];
var PLAIN={ "满格":"状态很饱满，保持就好。", "充足":"整体平稳，保持现有节奏即可。", "预警":"有些信号需要留意，建议从小处调整。", "失衡":"建议优先关注这块，和顾问聊聊具体做法。", "暂无数据":"暂缺观察信号，补充后再看。" };
function plainTier(t){return PLAIN[t]||PLAIN["暂无数据"];}
function viewOf(q){
  var items=(q&&q.items)||[],client=[],advisor=[],i,j,it,inClient;
  for(i=0;i<items.length;i++){
    it=items[i];inClient=false;
    for(j=0;j<CLIENT_KEYS.length;j++){if(it.key===CLIENT_KEYS[j]){inClient=true;break;}}
    if(inClient)client.push(it);else advisor.push(it);
  }
  return {client:client,advisor:advisor};
}
Q.viewOf=viewOf;
Q.plainTier=plainTier;
Q.CLIENT_KEYS=CLIENT_KEYS;
})();
/* === END FHES_QUANT 展示分层 === */`;

// 客户端渲染段：原单行 _ql 平铺 -> 对客视图分面卡片
const CLI_OLD = "if(ex&&ex.quant&&ex.quant.items&&ex.quant.items.length){var _ql=ex.quant.items.map(function(q){return q.name+' '+((q.value===null)?'暂无数据':q.value+'（'+q.tierName+'）');}).join(' · ');chModelPush({role:'sys',text:'量化分：'+_ql+'（'+ex.quant.note+'）'});}";
const CLI_NEW = "if(ex&&ex.quant&&ex.quant.items&&ex.quant.items.length){var _v=(typeof window.FHES_QUANT==='object'&&FHES_QUANT.viewOf)?FHES_QUANT.viewOf(ex.quant):{client:ex.quant.items,advisor:[]};var _pt=(FHES_QUANT.plainTier||function(){return '';});var _ql='量化分（生活化状态 · 参考非诊断）';for(var _qi=0;_qi<_v.client.length;_qi++){var _q=_v.client[_qi];_ql+='\\n'+_q.name+'  '+((_q.value===null)?'—':_q.value)+'  ['+_q.tierName+']'+'\\n  '+_pt(_q.tierName);} _ql+='\\n判定：满格≥85 / 充足≥70 / 预警≥50 / 失衡<50';chModelPush({role:'sys',text:_ql});}";

// 顾问端渲染段锚点：从源码按起止标记精确切出原段（消除手工抄录误差）
function advOldFrom(h) {
  const s = h.indexOf("h+='<div style=\"border:1px solid var(--bd);border-radius:6px;padding:8px;margin-top:8px;background:var(--bg)\"><div style=\"font-weight:600;margin-bottom:4px\">量化分");
  if (s < 0) return null;
  // 结束标记：该渲染块的收尾 '+'</div>';' 之后的下一行（下一个 h+= 或 } 分支）
  const e = h.indexOf("+'<div style=\"color:var(--mut);margin-top:4px;font-size:11px\">'+escHtml(q.note)+'</div>';})", s);
  if (e < 0) return null;
  const end = h.indexOf("+'</div>';", e);
  if (end < 0) return null;
  return h.slice(s, end + "+'</div>';".length);
}
const ADV_NEW = crlf(`h+='<div style="border:1px solid var(--bd);border-radius:6px;padding:8px;margin-top:8px;background:var(--bg)"><div style="font-weight:600;margin-bottom:4px">量化分（模型内显现 · 生活化非诊断）</div>'
      +(function(){var q=null;try{q=(typeof FHES_QUANT==='object'&&FHES_QUANT.quantOf)?FHES_QUANT.quantOf((ctxNow()||{}).raw):null;}catch(e){}if(!q||!q.items.length)return '<div style="color:var(--mut)">暂无数据（未接入观察信号）</div>';var vw=(FHES_QUANT.viewOf)?FHES_QUANT.viewOf(q):{client:q.items,advisor:[]};var row=function(it,detail){var v=it.value;return '<div style="padding:3px 0;border-bottom:1px dashed var(--bd)"><div style="display:flex;justify-content:space-between"><span>'+escHtml(it.name)+'</span><span><b>'+(v===null?'暂无数据':v)+'</b> <span style="color:'+it.color+'">'+escHtml(it.tierName)+'</span></span></div>'+(detail?'<div style="color:var(--mut);font-size:10px;margin-top:2px">source:'+escHtml(it.source||'—')+' · coverage:'+escHtml(it.coverage||'—')+' · '+escHtml(it.basis||'—')+'</div>':'')+'</div>';};var h2='<div style="font-weight:600;color:var(--primary);margin:6px 0 2px">① 对客可见 · '+vw.client.length+' 项（客户也会看到这部分）</div>';for(var i=0;i<vw.client.length;i++)h2+=row(vw.client[i],false);h2+='<div style="font-weight:600;color:var(--dng,#E8892B);margin:10px 0 2px">② 顾问内部诊断 · '+vw.advisor.length+' 项（不对客呈现，请勿直接转述）</div>';for(var j=0;j<vw.advisor.length;j++)h2+=row(vw.advisor[j],true);return h2+'<div style="color:var(--mut);margin-top:6px;font-size:11px">'+escHtml(q.note)+'</div>';})
      +'</div>';`);

const JOBS = [
  { label: 'CLI', path: CLI, renderOld: CLI_OLD, renderNew: CLI_NEW },
  { label: 'ADV', path: ADV, renderOld: null, renderNew: ADV_NEW, dynamic: advOldFrom },
];

// 阶段1：全量校验
const staged = [];
for (const j of JOBS) {
  const raw = fs.readFileSync(j.path);
  const h = raw.toString('utf8');
  const got = md5buf(raw);
  if (got !== BASE[j.label]) throw new Error(j.label + ' base md5 mismatch: ' + got);
  if (h.indexOf(VIEW_MARK) >= 0) throw new Error(j.label + ' already injected');
  const ei = h.indexOf(ENDMARK);
  if (ei < 0) throw new Error(j.label + ' END marker not found');
  const renderOld = j.dynamic ? j.dynamic(h) : j.renderOld;
  if (!renderOld) throw new Error(j.label + ' dynamic render anchor extract failed');
  const ci = h.indexOf(renderOld);
  if (ci < 0) throw new Error(j.label + ' render anchor not found');
  if (h.indexOf(renderOld, ci + 1) >= 0) throw new Error(j.label + ' render anchor not unique');
  const loneLF = (h.match(/(?<!\r)\n/g) || []).length;
  staged.push({ ...j, renderOld, h, ci, loneLF });
  console.log(j.label + ' CHECK ok base=' + got + ' anchor@' + ci + ' loneLF=' + loneLF);
}

// 阶段2：统一写入
for (const s of staged) {
  let h = s.h;
  const after = h.indexOf(ENDMARK) + ENDMARK.length;
  h = h.slice(0, after) + '\r\n' + crlf(VIEW_BLOCK) + h.slice(after);
  const ci = h.indexOf(s.renderOld);
  h = h.slice(0, ci) + s.renderNew + h.slice(ci + s.renderOld.length);
  fs.writeFileSync(s.path, Buffer.from(h, 'utf8'));
  console.log(s.label + ' WRITTEN -> ' + md5buf(Buffer.from(h, 'utf8')) + ' bytes=' + Buffer.byteLength(h, 'utf8'));
}
