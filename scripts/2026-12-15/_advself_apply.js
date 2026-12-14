// V5 顾问端客户自测 34 项基础信息与干预 · 追加覆盖块（原字节逐字保留）
const fs = require('fs');
const vm = require('vm');
const SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';

const inject = String.raw`
/* ===== FHES 顾问端 客户自测基础信息与干预 V5.0 ===== */
(function(){
  var D=document, S=(typeof state!=='undefined')?state:null;
  var painting=false,lastCard='',lastPane='';
  function hsc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]})}
  function cid(){return String((S&&(S.profCid||S.curCid||S.detailId))||'')}
  function cur(){
    var cs=(S&&S.clients)||[],id=cid();
    for(var i=0;i<cs.length;i++){if(cs[i]&&String(cs[i].id)===id)return cs[i]}
    return null;
  }
  function nameOf(code){
    try{
      if(typeof CQ_GROUPS!=='undefined')for(var i=0;i<CQ_GROUPS.length;i++)if(CQ_GROUPS[i]&&CQ_GROUPS[i].c===code)return CQ_GROUPS[i].n;
      if(typeof FHES34!=='undefined')for(var j=0;j<FHES34.length;j++)if(FHES34[j]&&FHES34[j].c===code)return FHES34[j].n;
    }catch(e){}
    return code;
  }
  function arr(x){if(!x)return[];if(Array.isArray(x))return x;if(typeof x==='string'){try{var y=JSON.parse(x);return Array.isArray(y)?y:[]}catch(e){return[]}}return[]}
  function sevOfTri(st){return st==='tri_confirm'?4:st==='duo_confirm'?3:st==='tri_conflict'?2:st==='single_source'?1:0}
  function sevOfScore(sc){sc=Number(sc)||0;return sc>=5?4:sc>=4?3:sc>=3?2:sc>=1?1:0}
  // 单一真源：只读云端字段，缺失绝不回退 mock
  function saDone(c){
    if(!c||!c.cloudSynced)return false;
    if(arr(c.cloudResults).length)return true;
    if(arr(c.cloudTri).length)return true;
    if(arr(c.cloudAbnormal).length)return true;
    if(arr(c.cloudSpec).length||Number(c.cloudSpecCount||0)>0)return true;
    return false;
  }
  function saItems(c){
    var out=[],tri=arr(c&&c.cloudTri);
    if(tri.length){
      tri.forEach(function(t){if(!t)return;var code=String(t.code||t.c||t.id||'');out.push({code:code,name:t.name||nameOf(code),sev:sevOfTri(t.st),st:t.st||''})});
    }else{
      var rs=arr(c&&c.cloudResults);
      rs.forEach(function(r){if(!r)return;var code=String(r.code||r.c||r.id||'');out.push({code:code,name:r.name||nameOf(code),sev:sevOfScore(r.score),st:''})});
    }
    out.sort(function(a,b){return b.sev-a.sev});
    return out;
  }
  function saSummary(c){
    var items=saItems(c),o={total:items.length,abn:0,sev3:0,sev2:0,sev1:0,ts:0,top:[]};
    items.forEach(function(x){
      if(x.sev<=0)return;o.abn++;
      if(x.sev>=4)o.sev3++;else if(x.sev===3)o.sev2++;else o.sev1++;
      if(o.top.length<6)o.top.push(x);
    });
    try{o.ts=Number(c.cloudSubmittedAt||0)||0;if(!o.ts){var sp=arr(c.cloudSpec);if(sp.length)o.ts=Number(sp[0].ts||0)||0}}catch(e){}
    return o;
  }
  function dfmt(ts){if(!ts)return '—';try{var d=new Date(ts);return isNaN(d.getTime())?'—':d.toLocaleString('zh-CN')}catch(e){return '—'}}
  function sevBadge(sev){
    if(sev>=4)return '<span class="advself-b b-red">重度</span>';
    if(sev===3)return '<span class="advself-b b-amber">中度</span>';
    if(sev>=1)return '<span class="advself-b b-green">轻度</span>';
    return '<span class="advself-b b-gray">正常</span>';
  }
  function redline(c){try{if(typeof consCrisisOf==='function'&&consCrisisOf(c))return true;if(typeof consFamilyRed==='function'&&consFamilyRed(c))return true}catch(e){}return false}
  // 工作台卡
  function cardHtml(){
    var c=cur();
    if(!c||!saDone(c))return '<div class="advself-h">客户自测 · 34 项基础信息</div><div class="advself-empty">当前客户尚未完成自测，暂无云端作答数据（不显示演示数据）。</div>';
    var s=saSummary(c),id=hsc(String(c.id));
    var h='<div class="advself-h">客户自测 · 34 项基础信息 <span>云端真源 · 非演示数据</span></div>';
    h+='<div class="advself-line">完成状态：<b>'+(s.total?s.total+' 项已评':'已提交')+'</b> · 完成时间 '+dfmt(s.ts)+'</div>';
    h+='<div class="advself-line">异常项 <b class="advself-warn">'+s.abn+'</b> · 重度 <b>'+s.sev3+'</b> / 中度 '+s.sev2+' / 轻度 '+s.sev1+'</div>';
    if(s.top.length)h+='<div class="advself-line">重点：'+s.top.map(function(x){return hsc(x.name)+'('+x.sev+')'}).join('、')+'</div>';
    h+='<div class="advself-line advself-note">逐题原始作答留存在客户端，需现场调阅；本页展示 34 项逐项状态与严重度。</div>';
    h+='<div class="advself-btns"><button type="button" onclick="advSaOpen(\''+id+'\')">打开自测底稿与干预</button></div>';
    return h;
  }
  // 客户档案专区
  function paneHtml(c){
    var s=saSummary(c),items=saItems(c),id=hsc(String(c.id)),nm=hsc(c.name||String(c.id));
    var h='<div class="advself-pane"><div class="advself-ph">自测基础信息与干预 · '+nm+' <span>数据源：云端真源（非 mock）</span></div>';
    if(!saDone(c)){
      h+='<div class="advself-empty">该客户尚未完成 34 项自测，暂无云端作答数据；不显示演示数据。请客户在客户端完成自测并同步后再查看。</div></div>';
      return h;
    }
    h+='<div class="advself-meta">完成时间 '+dfmt(s.ts)+' · 已评 '+s.total+' 项 · 异常 <b class="advself-warn">'+s.abn+'</b>（重度 '+s.sev3+' / 中度 '+s.sev2+' / 轻度 '+s.sev1+'）</div>';
    h+='<div class="advself-sub">34 项逐项状态（异常项按严重度置顶）</div>';
    h+='<table class="advself-tbl"><thead><tr><th>编码</th><th>生活体感特征</th><th>状态</th><th>严重度</th></tr></thead><tbody>';
    items.forEach(function(x){
      h+='<tr'+(x.sev>0?' class="advself-abn"':'')+'><td>'+hsc(x.code)+'</td><td>'+hsc(x.name)+'</td><td>'+(x.st?hsc(x.st):(x.sev>0?'命中':'正常'))+'</td><td>'+sevBadge(x.sev)+' Lv'+x.sev+'</td></tr>';
    });
    h+='</tbody></table>';
    h+='<div class="advself-note">数据口径：34 项为逐项状态与严重度（三源比对 st 或前置自评 score）；每题原始作答按母版口径留存客户端本地，需现场调阅。以上为客户自评信号、非结论，正式意见请结合现场问询核验。</div>';
    h+='<div class="advself-act">';
    h+='<button type="button" onclick="advSaDraft(\''+id+'\')">写入顾问意见草稿</button>';
    h+='<button type="button" onclick="advSaRegSvc(\''+id+'\')">登记专项服务</button>';
    h+='<button type="button" onclick="advSaGoReview(\''+id+'\')">去审核台</button>';
    if(redline(c))h+='<span class="advself-red">红线命中：仅可关怀/转介，禁止付费产品推送。</span>';
    h+='</div></div>';
    return h;
  }
  function paintCard(){
    if(painting)return;painting=true;
    try{
      var root=D.getElementById('advHubRoot');if(!root)return;
      var box=D.getElementById('advSelfCard');
      if(!box){box=D.createElement('div');box.id='advSelfCard';box.className='advself-card';
        var anchor=D.getElementById('advBizRoot');
        if(anchor&&anchor.parentNode===root)root.insertBefore(box,anchor.nextSibling);else root.appendChild(box);
      }else if(!box.parentNode){var a=D.getElementById('advBizRoot');if(a&&a.parentNode===root)root.insertBefore(box,a.nextSibling);else root.appendChild(box)}
      var key=cardHtml();if(key!==lastCard||!box.innerHTML){box.innerHTML=key;lastCard=key}
    }catch(e){}finally{painting=false}
  }
  function paintPane(){
    try{
      if(!S||S.detailTab!=='overview')return;
      var body=D.getElementById('detailBody');if(!body)return;
      var c=getCidClient();if(!c)return;
      var key=paneHtml(c);
      var old=D.getElementById('advSelfPane');
      if(old&&old.parentNode===body){if(old.innerHTML===key)return;old.remove()}
      var box=D.createElement('div');box.id='advSelfPane';box.innerHTML=key;
      body.insertBefore(box,body.firstChild);
    }catch(e){}
  }
  function getCidClient(){
    var cs=(S&&S.clients)||[],id=cid();
    for(var i=0;i<cs.length;i++)if(cs[i]&&String(cs[i].id)===id)return cs[i];
    return null;
  }
  function ensure(){if(!D.getElementById('advSelfCss')){var st=D.createElement('style');st.id='advSelfCss';
    st.textContent='.advself-card{margin:0 0 12px;border-top:1px solid #E2E8F0;padding-top:10px}'
      +'.advself-h{font-size:12px;color:#64748B;margin-bottom:8px;font-weight:600}.advself-h span{font-weight:400;color:#94A3B8}'
      +'.advself-line{font-size:11px;color:#475569;line-height:1.7}.advself-note{color:#94A3B8;font-size:10px}'
      +'.advself-empty{font-size:12px;color:#94A3B8;padding:8px 0}.advself-warn{color:#B45309;font-weight:800}'
      +'.advself-btns{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.advself-btns button, .advself-act button{font-size:11px;padding:4px 8px;border:1px solid #CBD5E1;border-radius:6px;background:#fff;color:#334155;cursor:pointer}'
      +'.advself-pane{border:1px solid #E2E8F0;border-radius:10px;padding:12px;background:#F8FAFC;margin-bottom:12px}'
      +'.advself-ph{font-size:13px;font-weight:700;color:#0F766E;margin-bottom:8px}.advself-ph span{font-size:11px;font-weight:400;color:#94A3B8}'
      +'.advself-meta{font-size:12px;color:#475569;margin-bottom:8px}.advself-sub{font-size:12px;font-weight:600;color:#334155;margin:8px 0 4px}'
      +'.advself-tbl{width:100%;border-collapse:collapse;font-size:11px}.advself-tbl th,.advself-tbl td{text-align:left;padding:5px 6px;border-bottom:1px solid #EEF2F6}'
      +'.advself-tbl tr.advself-abn{background:#FEF2F2}.advself-b{display:inline-block;padding:1px 6px;border-radius:8px;font-size:10px}'
      +'.advself-b.b-red{background:#FEE2E2;color:#991B1B}.advself-b.b-amber{background:#FEF3C7;color:#92400E}.advself-b.b-green{background:#DCFCE7;color:#166534}.advself-b.b-gray{background:#F1F5F9;color:#64748B}'
      +'.advself-act{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center}.advself-red{font-size:11px;color:#991B1B}';
    D.head.appendChild(st)}
    paintCard();paintPane();
  }
  // 暴露给内联事件
  window.advSaOpen=function(cid){try{if(typeof profOpen==='function')profOpen(cid);if(typeof mgGo==='function')mgGo('clients','overview');if(S)S.detailTab='overview';setTimeout(function(){try{paintPane()}catch(e){}},120)}catch(e){}};
  window.advSaDraft=function(cid){
    try{
      var c=getCidClient();if(!c||!saDone(c)){alert('该客户尚未完成自测，无底稿可生成');return}
      if(typeof getOpinion!=='function')return;var op=getOpinion(cid);
      var s=saSummary(c),MKS='【34项自测基础信息·开始】',MKE='【34项自测基础信息·结束】';
      var body=MKS+'\n客户完成 34 项自测（'+dfmt(s.ts)+'）：异常 '+s.abn+' 项（重度 '+s.sev3+' / 中度 '+s.sev2+' / 轻度 '+s.sev1+'）。\n'
        +(s.top.length?('重点信号：'+s.top.map(function(x){return x.name+' Lv'+x.sev}).join('、')+'\n'):'')
        +'逐题原始作答留存在客户端，须现场调阅核验。以上为客户自评信号、非结论；正式意见请结合现场问询修订本段。\n'+MKE;
      var adv=String(op.advice||'');
      if(adv.indexOf(MKS)<0)op.advice=(adv?adv+'\n':'')+body;
      if(typeof saveState==='function')saveState();
      if(typeof renderDetailTab==='function')renderDetailTab();
      if(typeof saveOpinionNow==='function')saveOpinionNow(cid);
    }catch(e){}
  };
  window.advSaRegSvc=function(cid){
    try{if(typeof stShowSvcForm!=='function')return;stShowSvcForm(null);var el=D.getElementById('stSvcCid');if(el&&cid)el.value=cid;
      if(typeof stFillAmount==='function')stFillAmount()}catch(e){}
  };
  window.advSaGoReview=function(cid){try{if(S)S.detailTab='opinion';if(typeof renderDetailTab==='function')renderDetailTab()}catch(e){}};
  window.advSaRefresh=function(){lastCard='';paintCard();paintPane()};
  // 叠加包装：不跨 IIFE 引用私有函数，只重绑全局函数引用（幂等）
  var origRepaint=(typeof hubRepaint==='function')?hubRepaint:null;
  if(origRepaint)hubRepaint=function(){var r=origRepaint.apply(this,arguments);try{ensure()}catch(e){}return r};
  var origBuild=(typeof buildNav==='function')?buildNav:null;
  if(origBuild)buildNav=function(){var r=origBuild.apply(this,arguments);try{ensure()}catch(e){}return r};
  var origDetail=(typeof renderDetailTab==='function')?renderDetailTab:null;
  if(origDetail)renderDetailTab=function(){var r=origDetail.apply(this,arguments);try{paintPane()}catch(e){}return r};
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',ensure);else ensure();
})();
/* === END FHES 客户自测基础信息与干预 V5.0 === */
`;

try { new vm.Script(inject, { filename: 'v5.js' }); }
catch (e) { console.log('SYNTAX_FAIL ' + e.message); process.exit(1); }

let html = fs.readFileSync(SRC, 'utf8');
if (html.indexOf('advSelfAssessScript') >= 0) { console.log('ALREADY_INJECTED'); process.exit(2); }
const idx = html.lastIndexOf('</body>');
if (idx <= html.lastIndexOf('<html') || idx < 0) { console.log('NO_REAL_BODY'); process.exit(3); }
if (html.slice(idx - 9, idx) !== '</script>') { console.log('BODY_ANCHOR_UNEXPECTED: ' + JSON.stringify(html.slice(idx - 12, idx + 8))); process.exit(3); }
const block = '<script id="advSelfAssessScript">\r\n' + inject.replace(/\n/g, '\r\n') + '</script>';
html = html.slice(0, idx) + block + html.slice(idx);
fs.writeFileSync(SRC, html, 'utf8');

const now = fs.readFileSync(SRC, 'utf8');
const loneLF = (now.match(/(^|[^\r])\n/g) || []).length;
const s = now.indexOf('<script id="advSelfAssessScript">');
const e = now.indexOf('</script>', s) + 9;
const strippedV5 = now.slice(0, s) + now.slice(e);
const before = fs.readFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_advself_v5_20261214/advisor.html', 'utf8');
console.log('WROTE size=' + Buffer.byteLength(now, 'utf8') + ' loneLF=' + loneLF + ' blockHits=' + (now.split('advSelfAssessScript').length - 1));
console.log('STRIPPED_EQUALS_BAK=' + (strippedV5 === before));
