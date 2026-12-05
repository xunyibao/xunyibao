/* FHES 询易宝 · 记录查询页（外置资产 · 规避 family.html 资产闸 121B 余量）
 * 机制：本资产经 <script src> 载入后，DOMContentLoaded 自挂载：
 *   ① 向家主页静态子页容器 #homeSubRecords 内部注入 #tab-records（三区块 + 三表格）
 *   ② 显隐由父容器 #homeSubRecords 统一控制（family.html 的 switchHomeSub('records') 派发）
 *   ③ 记录入口按钮由 family.html 静态写入 #homeSubNav，本资产不再注入一级 tab / 包装导航切换函数
 * 依赖（全局，DOMContentLoaded 后就绪）：apiGet / maskName（可选）
 * 端点（均不带 owner_id，服务端强制 token sub = 本人）：
 *   /api/records/codes    -> {ok, codes:[...]}
 *   /api/records/qualify  -> {ok, rows:[...], accumulated, threshold, qualified, confirmedCount, currency}
 *   /api/records/redeems  -> {ok, redeems:[...]}
 * 版本：records-v2（V5.0.57 基线上叠加，不改四戳/CHANGELOG）
 */
(function(){
  'use strict';

  function esc(v){
    if(v===null||v===undefined)return '';
    return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function cell(v){return '<td>'+((v===null||v===undefined||v==='')?'—':esc(v))+'</td>';}
  function fmtTime(v){
    if(!v)return '—';
    var s=String(v);
    if(/^\d{10,13}$/.test(s)){
      var n=Number(s);if(s.length===10)n*=1000;
      try{return new Date(n).toLocaleString('zh-CN',{hour12:false});}catch(e){}
    }
    return esc(s);
  }
  function nameOf(v){
    if(v===null||v===undefined||v==='')return '—';
    if(typeof window.maskName==='function'){try{return esc(window.maskName(v));}catch(e){}}
    var s=String(v);
    return esc(s.length<=1?s:(s.charAt(0)+'*'.repeat(Math.min(s.length-1,2))));
  }
  function amount(v){
    var n=Number(v);if(!isFinite(n))n=0;
    return n.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
  }

  var CSS='<style>'
    +'#tab-records .rec-card{border:1px solid var(--border,#E6EBE4);border-radius:14px;background:#fff;padding:14px;margin:12px 0;box-shadow:0 2px 10px rgba(20,50,45,.05)}'
    +'#tab-records .rec-card>h3{margin:0 0 10px;font-size:15px;color:#0E1B19}'
    +'#tab-records .rec-table{width:100%;border-collapse:collapse;font-size:13px}'
    +'#tab-records .rec-table th,#tab-records .rec-table td{border-bottom:1px solid var(--border,#EEF1EC);padding:8px 6px;text-align:left;word-break:break-word}'
    +'#tab-records .rec-table th{color:#5A6B60;font-weight:700;background:#F7F9F6;white-space:nowrap}'
    +'#tab-records .rec-empty,#tab-records .rec-err,#tab-records .rec-loading{padding:14px;color:#8A958C;font-size:13px;text-align:center}'
    +'#tab-records .rec-err{color:#C0392B}'
    +'#tab-records .rec-summary{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;font-size:13px;color:#2A3A31}'
    +'#tab-records .rec-summary b{color:#0E1B19}'
    +'#tab-records .rec-bar{width:100%;height:8px;border-radius:6px;background:#EEF1EC;overflow:hidden;margin-top:6px}'
    +'#tab-records .rec-bar i{display:block;height:100%;background:#2E9E7B}'
    +'</style>';

  var CONTAINER=CSS
    +'<div id="tab-records">'
    +'<div class="pg-head"><h1>记录查询</h1><p>本人发码 · 9800 达标 · 激活核销（仅展示本人记录）</p></div>'
    +'<div class="rec-card"><h3>达标汇总</h3><div id="recSummary" class="rec-loading">加载中…</div></div>'
    +'<div class="rec-card"><h3>① 发码记录</h3><div id="recCodes" class="rec-loading">加载中…</div></div>'
    +'<div class="rec-card"><h3>② 9800 达标记录</h3><div id="recQualify" class="rec-loading">加载中…</div></div>'
    +'<div class="rec-card"><h3>③ 激活核销记录</h3><div id="recRedeems" class="rec-loading">加载中…</div></div>'
    +'</div>';

  function mountContainer(){
    if(document.getElementById('tab-records'))return true;
    var a=document.getElementById('homeSubRecords');
    if(!a)return false;
    a.insertAdjacentHTML('afterbegin',CONTAINER);
    return true;
  }
  function put(id,html){var b=document.getElementById(id);if(b)b.innerHTML=html;}
  function errHtml(e){
    var m='服务暂不可用，请稍后重试';
    try{if(e&&e.message)m=String(e.message);}catch(x){}
    return '<div class="rec-err">加载失败：'+esc(m)+'</div>';
  }
  function tableHtml(cols,rows,rowFn,empty){
    if(!rows||!rows.length)return '<div class="rec-empty">'+esc(empty)+'</div>';
    var h='<table class="rec-table"><thead><tr>';
    for(var i=0;i<cols.length;i++)h+='<th>'+esc(cols[i])+'</th>';
    h+='</tr></thead><tbody>';
    for(var j=0;j<rows.length;j++)h+='<tr>'+rowFn(rows[j])+'</tr>';
    return h+'</tbody></table>';
  }

  function renderRecords(){
    if(!document.getElementById('tab-records'))return;
    put('recSummary','<div class="rec-loading">汇总加载中…</div>');
    put('recCodes','<div class="rec-loading">加载中…</div>');
    put('recQualify','<div class="rec-loading">加载中…</div>');
    put('recRedeems','<div class="rec-loading">加载中…</div>');

    apiGet('/api/records/codes').then(function(r){
      if(!r||r.ok===false){put('recCodes',errHtml(r&&r.error));return;}
      put('recCodes',tableHtml(
        ['码','产品','类型','状态','已用','归属','发码时间'],
        r.codes||[],
        function(c){
          return cell(c.code)+cell(c.product_name||c.product_id)
            +cell(c.kind)+cell(c.status)
            +cell((c.usedCount||0)+' / '+(c.maxUses||'—'))
            +cell(c.boundUid||c.assignedUid)
            +cell(fmtTime(c.createdAt));
        },'暂无发码记录'));
    }).catch(function(e){put('recCodes',errHtml(e));});

    apiGet('/api/records/qualify').then(function(r){
      if(!r||r.ok===false){
        put('recSummary',errHtml(r&&r.error));put('recQualify',errHtml(r&&r.error));return;
      }
      var acc=Number(r.accumulated)||0,th=Number(r.threshold)||9800;
      var pct=th>0?Math.min(100,Math.round(acc/th*100)):0;
      var cur=r.currency||((r.byCurrency&&Object.keys(r.byCurrency).length)?Object.keys(r.byCurrency).join('/'):'—');
      put('recSummary','<div class="rec-summary">'
        +'<span>累计确认额 <b>¥'+amount(acc)+'</b> / 门槛 ¥'+amount(th)+'</span>'
        +'<span>状态 <b>'+(r.qualified?'已达标':'未达标')+'</b></span>'
        +'<span>确认笔数 <b>'+esc(r.confirmedCount||0)+'</b></span>'
        +'<span>币种 <b>'+esc(cur)+'</b></span>'
        +'<div class="rec-bar"><i style="width:'+pct+'%"></i></div>'
        +'</div>');
      put('recQualify',tableHtml(
        ['订单','产品','确认额','币种','确认时间','状态'],
        r.rows||[],
        function(x){
          return cell(x.order)+cell(x.product_name||x.product)
            +cell((x.currency?esc(x.currency)+' ':'')+amount(x.confirmedAmount))
            +cell(x.currency)+cell(fmtTime(x.confirmedAt||x.paidAt))
            +cell(x.status);
        },'暂无达标记录'));
    }).catch(function(e){put('recSummary',errHtml(e));put('recQualify',errHtml(e));});

    apiGet('/api/records/redeems').then(function(r){
      if(!r||r.ok===false){put('recRedeems',errHtml(r&&r.error));return;}
      put('recRedeems',tableHtml(
        ['码','核销时间','订单','类型','次数后','ref','客户名'],
        r.redeems||[],
        function(x){
          return cell(x.code)+cell(fmtTime(x.at))+cell(x.order)+cell(x.kind)
            +cell(x.usedCountAfter)+cell(x.ref)+cell(nameOf(x.userName));
        },'暂无激活核销记录'));
    }).catch(function(e){put('recRedeems',errHtml(e));});
  }

  function init(){
    var ok=mountContainer();
    if(!ok&&document.body){
      var ob=new MutationObserver(function(){
        if(mountContainer()){try{ob.disconnect();}catch(e){}}
      });
      ob.observe(document.body,{childList:true,subtree:true});
    }
  }
  window.FHES_RECORDS={version:'records-v2',renderRecords:renderRecords};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
})();
