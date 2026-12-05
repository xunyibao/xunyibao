/* FHES 询易宝 · 家主页一级目录 7→4 + 长内容全屏弹页（外置资产 · 规避 HTML 1,850,000B 上限）
 * 加载：由 fhes-workspace.html 以 <script src="fhes-homeia.<md5前8>.js?v=<md5前8>"> 引入。
 * 机制（DOMContentLoaded 自挂载，届时全部全局函数已就绪）：
 *   ① window.switchHomeSub 薄 shim：trend/profile/axis → 原函数切主视图 + 全屏弹页；其余原样透传。
 *   ② openFullSheet(title, renderFn)：复用 #rptOverlay + .rpt-client-toolbar/.rpt-client-body，
 *      打印/关闭按钮与 openReportView 同构；打开前若 overlay 正显示先 closeReportView，避免冲突。
 *      打开时置 window.__rp=1，阻断 openReportView 无 snap 时的 2.5s 异步重试覆写本弹页（对策A）。
 *   ③ 入口同步注入：#homeSubReport 顶部 [健康画像][正式报告][我的双轴]；
 *      #dashHero .qh-btns 追加 [完整趋势]；固定 id 防重复。
 *   ④ report 一级按钮解锁：每次切页后清 disabled/.lock，使「画像与报告」入口常开（免费画像可达）；
 *      报告内容级门禁（openReportView 的 reportUnlocked、renderHomeReport 空态）保持不动，advisorDot 不动。
 * 依赖全局：switchHomeSub / renderTrendCenterInner / renderHealthProfile / renderDualAxis /
 *           quizState / closeReportView / _dlgFocusRemember / _dlgFocusFirst / _responsiveCardify
 */
(function(){
  'use strict';

  function byId(id){ return document.getElementById(id); }

  function openFullSheet(title, renderFn){
    // 对策A：阻断 openReportView 在 !__rp && !snap 时的 2.5s 异步重试，
    // 避免其回调重写同一 #rptOverlay 覆盖本弹页。
    try{ window.__rp = 1; }catch(e){}
    var ov = byId('rptOverlay');
    if(!ov){
      ov = document.createElement('div');
      ov.id = 'rptOverlay';
      ov.setAttribute('role','dialog');
      ov.setAttribute('aria-modal','true');
      document.body.appendChild(ov);
    }
    if(ov.style && ov.style.display && ov.style.display !== 'none'){
      try{ if(typeof closeReportView === 'function') closeReportView(); }catch(e){}
    }
    try{ if(typeof _dlgFocusRemember === 'function') _dlgFocusRemember(); }catch(e){}
    var body = '';
    try{ body = (typeof renderFn === 'function' ? renderFn() : '') || ''; }catch(e){
      body = '<div class="empty-tip" style="padding:16px;color:#E8892B">内容加载失败，请稍后重试</div>';
    }
    ov.innerHTML = '<div class="rpt-client-toolbar"><span>' + title + '</span>'
      + '<span style="display:flex;gap:8px">'
      + '<button type="button" onclick="window.print()">下载 PDF / 打印</button>'
      + '<button type="button" onclick="closeReportView()">关闭</button>'
      + '</span></div>'
      + '<div class="rpt-client-body">' + body + '</div>';
    ov.style.display = 'block';
    document.body.style.overflow = 'hidden';
    try{ if(typeof _dlgFocusFirst === 'function') _dlgFocusFirst(ov); }catch(e){}
    try{ if(typeof _responsiveCardify === 'function') _responsiveCardify(); }catch(e){}
  }

  function installShim(){
    var orig = window.switchHomeSub;
    if(typeof orig !== 'function' || orig.__homeia) return;
    function wrapped(sub){
      if(sub === 'trend'){
        try{ orig('main'); }catch(e){}
        unlockReportEntry();
        openFullSheet('完整趋势 · 近 4 周', function(){ return renderTrendCenterInner(); });
        return;
      }
      if(sub === 'profile'){
        try{ orig('report'); }catch(e){}
        unlockReportEntry();
        openFullSheet('健康画像', function(){ return renderHealthProfile(false); });
        return;
      }
      if(sub === 'axis'){
        try{ orig('report'); }catch(e){}
        unlockReportEntry();
        openFullSheet('我的双轴', function(){
          var mid = (window.quizState && window.quizState.memberId) || 'me';
          return renderDualAxis(mid);
        });
        return;
      }
      var r = orig.apply(this, arguments);
      unlockReportEntry();
      return r;
    }
    wrapped.__homeia = true;
    window.switchHomeSub = wrapped;
  }

  // 报告入口常开：清掉 syncReportLockBtn 施加的 disabled/.lock，
  // 使「画像与报告」一级目录在未解锁时也可进入查看免费画像/双轴；
  // 内容级门禁与 advisorDot 角标保持不动。
  function unlockReportEntry(){
    try{
      var b = document.querySelector('.home-subnav .hs-btn[data-sub="report"]');
      if(b){ b.removeAttribute('disabled'); b.classList.remove('lock'); b.setAttribute('aria-disabled','false'); }
    }catch(e){}
  }

  function injectEntries(){
    var host = byId('homeSubReport');
    if(host && !byId('homeiaReportEntry')){
      var bar = document.createElement('div');
      bar.className = 'tier-nav';
      bar.id = 'homeiaReportEntry';
      bar.style.background = '#F5F3FF';
      bar.innerHTML = '<button class="tier-btn" data-hia="profile" onclick="switchHomeSub(\'profile\')">健康画像</button>'
        + '<button class="tier-btn" data-hia="report" onclick="switchHomeSub(\'report\')">正式报告</button>'
        + '<button class="tier-btn" data-hia="axis" onclick="switchHomeSub(\'axis\')">我的双轴</button>';
      host.insertBefore(bar, host.firstChild);
    }
    var hero = byId('dashHero');
    var btns = hero ? hero.querySelector('.qh-btns') : null;
    if(btns && !byId('homeiaTrendEntry')){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'qh-pill';
      b.id = 'homeiaTrendEntry';
      b.setAttribute('onclick', "switchHomeSub('trend')");
      b.textContent = '完整趋势';
      btns.appendChild(b);
    }
  }

  function boot(){ installShim(); injectEntries(); unlockReportEntry(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  function renderFidAuditSheet(){
    var esc = function(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); };
    try{ if(typeof escHtml === 'function') esc = escHtml; }catch(e){}
    var fid = '';
    try{ var fm = (typeof famData === 'function') ? famData() : null; fid = (fm && fm.id) || ''; }catch(e){}
    if(!fid) return '<div class="empty-tip">暂无家庭数据</div>';
    var log = [];
    try{ log = (typeof load === 'function' && typeof fidAuditKey === 'function') ? (load(fidAuditKey(fid)) || []) : []; }catch(e){}
    if(!log.length) return '<div class="empty-tip">暂无变更记录。</div>';
    var h = '<div style="display:flex;flex-direction:column;gap:6px">';
    for(var i=log.length-1;i>=0&&i>=log.length-30;i--){
      var e=log[i]; if(!e)continue;
      var at=e.at?(new Date(e.at).toLocaleString('zh-CN')):'';
      var act=e.action?e.action:'';
      var who=e.by?(' · '+esc(String(e.by))):'';
      var extra=''; if(e.mid)extra+=' mid='+esc(String(e.mid)); if(e.code)extra+=' code='+esc(String(e.code));
      h+='<div style="font-size:13px;color:var(--text);background:#FAFBFC;border:1px solid #E2E8F0;border-radius:8px;padding:6px 8px"><span style="color:var(--text-light)">'+esc(at)+'</span> · <b>'+esc(act)+'</b>'+who+'<span style="color:var(--text-light)">'+extra+'</span></div>';
    }
    return h+'</div>';
  }

  window.__homeia = { openFullSheet: openFullSheet, installShim: installShim, injectEntries: injectEntries, unlockReportEntry: unlockReportEntry, renderFidAuditSheet: renderFidAuditSheet };
})();
