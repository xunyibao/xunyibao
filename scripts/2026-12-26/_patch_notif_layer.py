# -*- coding: utf-8 -*-
"""字节安全补丁：手机端小铃铛点击无反应
根因：#notifCenter 弹窗 z=1500 < 手机默认落地页 #chatHome.ch(z=9000)，
点铃铛后弹窗被 chatHome 完全盖住；未登录/请求挂起时内容停在「加载中…」。
末尾单行追加 <script id="chNotifLayerFix">，幂等，零 JS 重建；
抬通知中心层级高于 chatHome/authOverlay/13000 弹窗层，加加载超时兜底与铃铛点击保险；
不动算法/门禁/owner 授权链/鉴权。
"""
import hashlib

F = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE_MD5 = "47119b48bcc856315244d04e8c13b30d"
BASE_EOL = (6301, 63, 96)
BASE_DISC = 77

b = open(F, "rb").read()
assert hashlib.md5(b).hexdigest() == BASE_MD5, "MD5 mismatch: " + hashlib.md5(b).hexdigest()
eol = (b.count(b"\r\n"), b.count(b"\n") - b.count(b"\r\n"), b.count(b"\r") - b.count(b"\r\n"))
assert eol == BASE_EOL, "EOL mismatch: " + str(eol)
assert b.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")) == BASE_DISC
assert b"chNotifLayerFix" not in b, "already patched"
assert b.count(b"</html>") == 3

JS = (
'<script id="chNotifLayerFix">(function(){'
'if(window.__chNotifLayerFixDone)return;window.__chNotifLayerFixDone=!0;'
'var Z="13050";'
'function _lift(){try{var n=document.getElementById("notifCenter");if(!n)return;'
  'if(n.style.zIndex!==Z)n.style.zIndex=Z;'
  'if(n.parentNode!==document.body)document.body.appendChild(n);'
  'var box=document.getElementById("notifList");'
  'if(box&&box.textContent.indexOf("加载中")>=0&&!n.__chNotifGuard){n.__chNotifGuard=!0;'
    'setTimeout(function(){var c=document.getElementById("notifCenter"),t=document.getElementById("notifList");'
      'if(c&&t&&t.textContent.indexOf("加载中")>=0)t.textContent="暂未获取到站内通知，请检查登录状态或稍后重试。"},6000)}'
'}catch(e){}}'
'var _o=window.openNotifCenter;'
'if(typeof _o==="function")window.openNotifCenter=function(){var r=_o.apply(this,arguments);_lift();setTimeout(_lift,30);setTimeout(_lift,150);return r};'
'document.addEventListener("click",function(ev){try{var t=ev&&ev.target;if(!t||!t.closest)return;'
  'if(t.closest("#notifBell,#chNotifyEntryBtn,#v20PanelBell"))setTimeout(function(){'
    'if(!document.getElementById("notifCenter")&&typeof window.openNotifCenter==="function")window.openNotifCenter();else _lift()},40)'
'}catch(e){}},!0);'
'_lift();'
'})();</script>'
)

assert "\n" not in JS and "\r" not in JS, "JS must be single line"
js_bytes = JS.encode("utf-8")
idx = b.rfind(b"</html>")
assert idx > 0
out = b[:idx] + js_bytes + b[idx:]

eol2 = (out.count(b"\r\n"), out.count(b"\n") - out.count(b"\r\n"), out.count(b"\r") - out.count(b"\r\n"))
assert eol2 == BASE_EOL, "EOL drift after patch: " + str(eol2)
assert out.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")) == BASE_DISC
assert out.count(b'id="chNotifLayerFix"') == 1
assert out.count(b"__chNotifLayerFixDone") == 2

open(F, "wb").write(out)
print("PATCHED", hashlib.md5(out).hexdigest()[:8], len(out), "delta", len(out) - len(b), "EOL", eol2)
