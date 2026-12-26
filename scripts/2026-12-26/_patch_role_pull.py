# -*- coding: utf-8 -*-
"""A 方案：登录成功后强制 roleGrantPull(!0) 带退避重试 + 角色页打开自愈刷新（展示层，不动门禁/云端键）"""
import hashlib

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"

JS = r'''<script id="chRolePullFix">(function(){if(window.__chRolePullFixDone)return;window.__chRolePullFixDone=1;function _rpUid(){try{var u=typeof curUser==="function"?curUser():null;return u&&u.id?String(u.id):""}catch(e){return""}}function _rpRefresh(){try{if(typeof renderRoleSwitchBar==="function")renderRoleSwitchBar()}catch(e){}try{if(typeof applyNavVisibility==="function")applyNavVisibility()}catch(e){}try{if(typeof roleGrantRefreshUI==="function")roleGrantRefreshUI()}catch(e){}try{if(typeof qtAcctBoot==="function")qtAcctBoot()}catch(e){}}function _rpRepaintRole(){try{var b=document.getElementById("chPanelBody"),d=window.CH_PANEL_REG&&CH_PANEL_REG.role;if(b&&d&&"function"==typeof d.render&&window.CH_PANEL_CUR==="role")b.innerHTML=d.render("role")||""}catch(e){}}function _rpTry(n,cb){if(!_rpUid())return;function once(){try{var p=typeof roleGrantPull==="function"?roleGrantPull(!0):Promise.resolve(null);Promise.resolve(p).then(function(m){if(m&&!0===m.confirmed){_rpRefresh();try{if(cb)cb()}catch(e){}return}if(n>0)setTimeout(function(){once(n-1)},400)}).catch(function(){if(n>0)setTimeout(function(){once(n-1)},400)})}catch(e){if(n>0)setTimeout(function(){once(n-1)},400)}}setTimeout(function(){once(n)},120)}var _rpEnter=window.enterApp;if(typeof _rpEnter==="function")window.enterApp=function(){var r=_rpEnter.apply(this,arguments);try{_rpTry(6)}catch(e){}return r};var _rpOpen=window.chPanelOpen;if(typeof _rpOpen==="function")window.chPanelOpen=function(){var r=_rpOpen.apply(this,arguments);try{if("role"===arguments[0]&&_rpUid()&&!(typeof ROLE_GRANT_MEM!=="undefined"&&ROLE_GRANT_MEM&&!0===ROLE_GRANT_MEM.confirmed))_rpTry(4,_rpRepaintRole)}catch(e){}return r}})();</script>'''

b = open(CLI, "rb").read()
assert b"chRolePullFix" not in b, "already patched"
anchor = b"</html>"
idx = b.rfind(anchor)
assert idx > 0
assert b[idx + len(anchor):] == b"\r", "unexpected tail"
patch = JS.encode("utf-8")
assert b"\n" not in patch and b"\r" not in patch, "patch must be single-line"
out = b[:idx] + patch + b[idx:]

# 行尾 / 免责 / 禁用词零漂移断言
def tail(x):
    c = x.count(b"\r\n"); l = x.count(b"\n") - c; cr = x.count(b"\r") - c
    return (c, l, cr)
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")
assert tail(out) == tail(b) == (6301, 63, 96), tail(out)
assert out.count(DISC) == b.count(DISC) == 77
assert out.endswith(b"</html>\r")
open(CLI, "wb").write(out)
print("PATCHED md5=", hashlib.md5(out).hexdigest()[:8], "bytes=", len(out), "delta=", len(out) - len(b))
