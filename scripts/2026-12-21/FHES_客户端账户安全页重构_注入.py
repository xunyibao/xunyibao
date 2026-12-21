# -*- coding: utf-8 -*-
"""FHES 客户端账户与安全页重构注入（字节级定点替换，CRLF 保真）"""
import sys
P = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
b = open(P, "rb").read()

def E(s): return s.encode("utf-8")
if b.count(E("__FHES_ACCT_SEC_V1__")):
    print("ALREADY_INJECTED"); sys.exit(0)

def one(anchor, new, label):
    global b
    n = b.count(anchor)
    assert n == 1, f"{label} anchor count={n}"
    b = b.replace(anchor, new, 1)

# ---------- A1: 新页脚本块（consent block 之后）----------
anchor = E("  last:function(){return LAST;} };\r\n})();\r\n</script>")
assert b.count(anchor) == 1, "consent end"
NEW = E("""  last:function(){return LAST;} };
})();
</script>
<script id="fhesAcctSecBlock">
/* ===== __FHES_ACCT_SEC_V1__ ===== 账户与安全专属页（chPanel kind='acct'）
 * 聚合：云端账户 / 数据授权 / 数据备份 / 授权码转移 / 退出登录。
 * 复用 qtAcctState/qtAcctToggle/qtAcctSwitch + window.__fhesConsent + exportData/fhesTransferAppealQuery/doLogout。
 * 零触碰内核与既有容器；只替换入口指向与旧 tier 内容。 */
(function(){
  if(window.__FHES_ACCT_SEC_V1__) return; window.__FHES_ACCT_SEC_V1__=true;
  function E(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;","'":"&#39;"}[c]})}
  function acctCard(title,sub,body){return '<div class="card"><div class="card-title">'+E(title)+(sub?' <span class="sub">'+E(sub)+'</span>':'')+'</div>'+body+'</div>'}
  function cloudBody(){
    try{
      if(typeof qtAcctState==='function'){
        var a=qtAcctState()||{};
        if(a.uid){
          return '<div class="profile-row"><span class="pl">云端账户</span><span class="pv">☁ '+E(a.name||a.phone||'已登录')+'</span></div>'
            +'<div class="profile-row"><span class="pl">手机号</span><span class="pv">'+E(a.phone||'-')+'</span></div>'
            +'<div class="profile-row"><span class="pl">绑定顾问</span><span class="pv">'+(a.boundId?('✓ 已绑定（邀请码 '+E(a.boundCode)+'）'):'<span style="color:var(--text-light)">未绑定</span>')+'</span></div>'
            +'<div style="display:flex;gap:8px;margin-top:10px">'
            +'<button class="mini-btn" style="background:var(--color-brand-deep);color:#fff;border:none" onclick="qtAcctToggle()">'+(a.boundId?'换绑顾问':'绑定顾问')+'</button>'
            +'<button class="mini-btn" style="background:#fff;color:#64748B;border:1px solid var(--border)" onclick="qtAcctSwitch()">切换云端账户</button></div>'
            +'<div style="font-size:12px;color:var(--text-light);margin-top:8px;line-height:1.6">已登录云端账户：自评自动同步，换设备登录可回查历史，顾问端输入共享码亦可查阅。</div>';
        }
      }
    }catch(e){}
    return '<div style="font-size:14px;color:var(--text-light);line-height:1.7">验证手机号即可解锁：<b>自评云端同步 · 换设备回查历史 · 绑定顾问自动归集</b>。'
      +'<div style="margin-top:10px"><button class="mini-btn" style="background:var(--color-brand-deep);color:#fff;border:none" onclick="qtAcctToggle()">☁ 一键验证手机号</button></div></div>';
  }
  function consentBody(){
    var scopes=[['assess','历次测评'],['profile34','34项特征'],['disease_bind','疾病绑定'],['journey','改善旅程'],['temp8','8点温度基线']];
    var h='<div style="font-size:12px;color:var(--text-light);line-height:1.6;margin-bottom:8px">本人自愿授权在册顾问于授权范围内调用测评数据，用于测评结论与改善措施推荐；不构成医学诊断、不承诺疗效，可随时撤销。</div>'
      +'<div style="margin-bottom:6px">顾问工号 <input id="fhesAcctConsentTo" placeholder="6位顾问工号（同码会提示歧义，也支持UID）" style="width:100%;box-sizing:border-box;padding:6px;border:1px solid var(--border);border-radius:6px"></div>'
      +'<div style="margin:8px 0">可授权范围（默认不勾选）：</div><div>';
    for(var i=0;i<scopes.length;i++) h+='<label style="display:inline-block;margin-right:10px"><input type="checkbox" class="fhesAcctScope" value="'+scopes[i][0]+'"> '+scopes[i][1]+'</label>';
    h+='</div><label style="display:block;margin:10px 0"><input type="checkbox" id="fhesAcctConsentExplicit"> 我已阅读并显式同意</label>'
      +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
      +'<button id="fhesAcctGrant" style="padding:7px 14px;background:#2D8B6F;color:#fff;border:0;border-radius:6px;cursor:pointer">签署授权</button>'
      +'<button id="fhesAcctRevoke" style="padding:7px 14px;background:#fff;color:#2D8B6F;border:1px solid #2D8B6F;border-radius:6px;cursor:pointer">撤销授权</button>'
      +'<button id="fhesAcctStatus" style="padding:7px 14px;background:#fff;color:#64748B;border:1px solid var(--border);border-radius:6px;cursor:pointer">查询授权状态</button></div>'
      +'<div id="fhesAcctConsentMsg" style="margin-top:8px;min-height:18px;color:#b45309;font-size:12px;line-height:1.6"></div>';
    return h;
  }
  function backupBody(){
    return '<button style="width:100%;padding:10px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px;font-size:14px;cursor:pointer;margin-bottom:10px" onclick="exportData()">导出我的数据备份</button>'
      +'<div style="font-size:12px;color:var(--text-light);margin-bottom:8px">授权码转移 / 申诉：粘贴 transfer_id 查询状态，或提交申诉。</div>'
      +'<input id="fgTransferId" placeholder="粘贴 transfer_id" style="width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:8px;padding:8px;margin-bottom:8px">'
      +'<button style="width:100%;padding:10px;background:#fff;color:#B45309;border:1px solid #FED7AA;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer" onclick="fhesTransferAppealQuery()">查询状态</button>'
      +'<div id="fgTransferMsg" style="margin-top:8px;font-size:13px"></div>';
  }
  function acctHtml(){
    var h='<div class="chAcct">'
      +acctCard('云端账户','数据同步 · 顾问绑定 · 跨设备回查',cloudBody())
      +acctCard('数据授权管理','客户本人 · 显式同意 · 可随时撤销',consentBody())
      +acctCard('数据与备份','导出 · 授权码转移',backupBody())
      +'<div class="card"><div class="card-title">账号操作</div><button style="width:100%;padding:12px;background:var(--red-light);color:var(--color-warn-text);border:none;border-radius:8px;font-size:14px;cursor:pointer;font-weight:600" onclick="doLogout()">退出登录</button></div>'
      +'<div style="text-align:center;font-size:12px;color:var(--text-light);margin:10px 0 4px">FHES 客户端 V5.0.57 · 账户与安全</div>'
      +'</div>';
    return h;
  }
  function bindConsentEvents(){
    var g=document.getElementById('fhesAcctGrant'),r=document.getElementById('fhesAcctRevoke'),q=document.getElementById('fhesAcctStatus');
    function msg(t){var m=document.getElementById('fhesAcctConsentMsg'); if(m) m.textContent=t;}
    function to(){var e=document.getElementById('fhesAcctConsentTo');return e?(e.value||'').trim():'';}
    function scope(){var a=[];document.querySelectorAll('.fhesAcctScope').forEach(function(x){if(x.checked)a.push(x.value)});return a;}
    function explicit(){var e=document.getElementById('fhesAcctConsentExplicit');return !!(e&&e.checked);}
    if(g) g.onclick=function(){
      var C=window.__fhesConsent||{};
      if(typeof C.uid!=='function'||!C.uid()) return msg('请先登录后再签署授权');
      if(!to()) return msg('请填写6位顾问工号；若提示工号歧义请改用顾问 UID');
      if(!scope().length) return msg('请至少勾选一个授权范围');
      if(!explicit()) return msg('须勾选「我已阅读并显式同意」；不得默认勾选或代签');
      msg('提交中…');
      C.grant({customer_key:C.uid(),grant_to:to(),scope:scope()}).then(function(x){msg(x&&x.ok?('签署成功 · 版本 '+(x.version||1)):'签署失败，请稍后重试')});
    };
    if(r) r.onclick=function(){
      var C=window.__fhesConsent||{};
      if(typeof C.uid!=='function'||!C.uid()||!to()) return msg('请登录并填写顾问工号（6位）或顾问 UID');
      msg('撤销中…');
      C.revoke({customer_key:C.uid(),grant_to:to()}).then(function(x){msg(x&&x.ok?'已撤销，即时生效':'撤销失败或尚未授权')});
    };
    if(q) q.onclick=function(){
      var C=window.__fhesConsent||{};
      if(typeof C.uid!=='function'||!C.uid()||!to()) return msg('请登录并填写顾问工号（6位）或顾问 UID');
      msg('查询中…');
      C.status({customer_key:C.uid(),grant_to:to()}).then(function(x){
        if(!x) return msg('查询失败，请稍后重试');
        var ok=!!(x.ok||x.granted||(x.data&&x.data.granted));
        msg(ok?'当前已授权（可在顾问端查看）':'当前无有效授权');
      });
    };
  }
  window.chAcctHtml=acctHtml;
  if(typeof chPanelMount==='function') chPanelMount('acct',{title:'账户与安全',render:function(){return acctHtml()}});
  var _prevOpen=(typeof chPanelOpen==='function')?chPanelOpen:null;
  if(_prevOpen){
    window.chPanelOpen=function(kind){
      var ret=_prevOpen.apply(this,arguments);
      try{if(kind==='acct') setTimeout(bindConsentEvents,0);}catch(e){}
      return ret;
    };
  }
})();
</script>""")
# 把插入内容里的 LF 转成 CRLF（主体风格）
NEW = NEW.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
one(anchor, NEW, "A1_new_block")

# ---------- A2: 我的面板两处入口 ----------
one(E('chMineCard("设","账户与安全","云端账户、数据导出、退出登录、授权码转移","前往设置","openHomeMine()")'),
    E('chMineCard("设","账户与安全","云端 · 数据授权 · 备份 · 退出登录","前往设置","chPanelOpen(\'acct\')")'), "A2_nav")
one(E('chMrRow("设","账户与安全","云端 · 导出 · 授权码转移","openHomeMine()")'),
    E('chMrRow("设","账户与安全","云端 · 授权 · 备份 · 退出","chPanelOpen(\'acct\')")'), "A2_refine")

# ---------- A4: 旧 tier 内容替换为引导卡 ----------
a = E('<div class="tier-panel hidden" id="mineTierAcct">')
z = E('<div id="homeSubJourney" class="hidden">')
i = b.find(a)
j = b.find(z, i) if i >= 0 else -1
assert i > 0 and j > i, "A4 tier bounds"
new_tier = E("""<div class="tier-panel hidden" id="mineTierAcct">
  <div class="card" style="border-left:4px solid #2D8B6F;background:#F8FBF9">
    <div style="font-size:15px;font-weight:700;color:var(--color-brand-deep);margin-bottom:6px">账户与安全已升级为独立页面</div>
    <div style="font-size:13px;color:var(--text-light);line-height:1.7;margin-bottom:10px">云端账户、数据授权、数据备份、授权码转移与退出登录，已统一整合到「账户与安全」页面。点下方按钮进入。</div>
    <button type="button" class="mini-btn" style="background:var(--color-brand-deep);color:#fff" onclick="chPanelOpen('acct')">打开账户与安全</button>
  </div>
  </div>
  <div id="homeSubJourney" class="hidden">""").replace(b"\n", b"\r\n")
b = b[:i] + new_tier + b[j+len(z):]

# ---------- A5: 移除悬浮按钮挂载 ----------
one(E("function mount(){ try{ entry(); }catch(e){} }"),
    E("function mount(){ /* __FHES_ACCT_SEC_V1__ 悬浮入口已移除，数据授权迁入账户与安全页 */ try{ var old=D.getElementById('fhesConsentEntry'); if(old&&old.parentNode) old.parentNode.removeChild(old); }catch(e){} }"), "A5_mount")

open(P, "wb").write(b)
print("INJECTED bytes", len(b))
