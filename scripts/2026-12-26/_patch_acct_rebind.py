# -*- coding: utf-8 -*-
"""字节安全补丁：__FHES_ACCT_REBIND_V1__ 刷新后绑定/授权回显串行加固"""
import hashlib, sys

P = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
b0 = open(P, "rb").read()
md5_0 = hashlib.md5(b0).hexdigest()[:8]
assert md5_0 == "9cc97e45", ("unexpected baseline", md5_0)
assert b0.count(b"__FHES_ACCT_REBIND_V1__") == 0

JS = r"""<script>/* __FHES_ACCT_REBIND_V1__ 刷新后账户绑定/授权回显串行加固：等会话uid就绪→/api/users回填boundId→__fhesConsent.status回填scope；不动门禁/授权本体/算法 */
(function(){if(window.__FHES_ACCT_REBIND_V1__)return;window.__FHES_ACCT_REBIND_V1__=true;
function _st(){return typeof qtAcctState==='function'?(qtAcctState()||{}):null;}
function _uid(){var s=_st();return s&&s.uid?String(s.uid):'';}
function _esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function _fillLocal(){var s=_st();if(!s)return;try{var u=typeof curUser==='function'?curUser():null;if(u){if(!s.name&&u.name)s.name=u.name;if(!s.phone&&u.phone)s.phone=u.phone;}}catch(e){}}
function _paintCard(){var el=document.getElementById('fhesAcctCloudCard');if(!el)return;var s=_st();if(!s)return;
  var rows=el.querySelectorAll('.profile-row');
  for(var i=0;i<rows.length;i++){var pl=rows[i].querySelector('.pl'),pv=rows[i].querySelector('.pv');if(!pl||!pv)continue;var k=pl.textContent.trim();
    if(k==='\u624b\u673a\u53f7')pv.textContent=s.phone||'-';
    else if(k==='\u7ed1\u5b9a\u987e\u95ee')pv.innerHTML=s.boundId?('\u2713 \u5df2\u7ed1\u5b9a \u00b7 '+(s.boundCode?('\u9080\u8bf7\u7801 '+_esc(s.boundCode)):('\u987e\u95ee '+_esc(s.boundId)))):'<span style="color:var(--text-light)">\u672a\u7ed1\u5b9a</span>';}
  var btns=el.querySelectorAll('button.mini-btn');
  for(var j=0;j<btns.length;j++){var t=btns[j].textContent;if(t==='\u7ed1\u5b9a\u987e\u95ee'||t==='\u6362\u7ed1\u987e\u95ee')btns[j].textContent=s.boundId?'\u6362\u7ed1\u987e\u95ee':'\u7ed1\u5b9a\u987e\u95ee';}}
function _paintConsent(uid,to){var C=window.__fhesConsent||{};var inp=document.getElementById('fhesAcctConsentTo');if(inp&&!inp.value&&to)inp.value=to;
  if(to&&typeof C.status==='function')C.status({customer_key:uid,grant_to:to}).then(function(x){if(!x||!x.ok)return;
    var det=x.detail||{},auth=!!(x.authorized||x.granted||(x.data&&x.data.granted));var msg=document.getElementById('fhesAcctConsentMsg');if(!msg)return;
    if(auth){var sc=Array.isArray(det.scope)?det.scope:[];for(var i=0;i<sc.length;i++){var bx=document.querySelector('.fhesAcctScope[value="'+sc[i]+'"]');if(bx)bx.checked=true;}
      msg.textContent='\u5f53\u524d\u5df2\u6388\u6743 \u00b7 '+(sc.join('\u3001')||'\u65e2\u6709\u8303\u56f4')+(det.version?(' \u00b7 \u7248\u672c '+det.version):'');}
    else msg.textContent='\u5f53\u524d\u65e0\u6709\u6548\u6388\u6743';}).catch(function(){});}
function _hydrate(tries){tries=tries||0;_fillLocal();var uid=_uid();
  if(!uid){try{var a=typeof fhesAuth==='function'?fhesAuth():null;if(a&&a.getSession)a.getSession().then(function(r){var d=(r&&r.data)||{},ss=d.session||d,u=ss&&ss.user;if(u){var s=_st();if(s&&!s.uid&&u.id)s.uid=u.id;}}).catch(function(){});}catch(e){}
    if(tries<12)setTimeout(function(){_hydrate(tries+1)},250);return;}
  if(typeof apiGet!=='function')return;
  apiGet('/api/users').then(function(us){var row=us&&us[uid],bid=row&&row.bound_advisor_id;
    if(!bid){if(tries<12)setTimeout(function(){_hydrate(tries+1)},250);return;}
    var s=_st();if(s){s.boundId=bid;if(!s.boundCode)s.boundCode='';}
    _paintCard();_paintConsent(uid,String(bid));}).catch(function(){if(tries<12)setTimeout(function(){_hydrate(tries+1)},250);});}
var _rbPrev=window.chPanelOpen;
if(typeof _rbPrev==='function'){window.chPanelOpen=function(kind){var r=_rbPrev.apply(this,arguments);try{if(kind==='acct')setTimeout(function(){_hydrate(0)},100);}catch(e){}return r;};}
})();</script>"""

assert "\r" not in JS
JS = JS.replace("\n", "\r\n")
pos = b0.rfind(b"</html>")
assert pos > 0
patch = JS.encode("utf-8") + b"\r\n"
b1 = b0[:pos] + patch + b0[pos:]
open(P, "wb").write(b1)

lf = b1.count(b"\n"); crlf = b1.count(b"\r\n"); cr = b1.count(b"\r")
print("md5", md5_0, "->", hashlib.md5(b1).hexdigest()[:8])
print("bytes", len(b0), "->", len(b1), "delta", len(b1) - len(b0))
print("EOL totalLF=%d CRLF=%d bareLF=%d bareCR=%d" % (lf, crlf, lf - crlf, cr - crlf))
print("marker count", b1.count(b"__FHES_ACCT_REBIND_V1__"))
