# -*- coding: utf-8 -*-
"""修复「查看知识产权与版权保护声明」点击后弹窗被 #chatHome(z=9000) 遮挡的问题。
字节安全单行补丁：包装 window.showCopyright，在其创建的 #dynModal 上抬升 z-index 到 13000，
使版权声明弹窗位于聊天首页覆盖层之上、且低于系统级 toast/硬遮罩。不引入任何行尾字符。"""
import hashlib, sys

CLI  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.copyright_layer_baseline_20261225/cli_index.html"

ANCHOR = b'chTopSlogan{white-space:nowrap!important;font-size:10px!important;flex:0 0 auto!important}}</style></html>\r'
INJECT = b'<script id="chCopyrightLayerFix">' \
    b'(function(){var _o=window.showCopyright;if(typeof _o!==\'function\'||window.__chCopyrightLayerFixDone)return;' \
    b'window.__chCopyrightLayerFixDone=1;' \
    b'window.showCopyright=function(){var r=_o.apply(this,arguments);' \
    b'try{var m=document.getElementById(\'dynModal\');if(m)m.style.zIndex=\'13000\'}catch(e){}' \
    b'return r}})();</script>'

def tail(x):
    c=x.count("\r\n"); l=x.count("\n"); cr=x.count("\r")
    return (c, l-c, cr-c)

b = open(BASE,"rb").read()
cur = open(CLI,"rb").read()
assert hashlib.md5(b).hexdigest()[:8]=="6ad68332", "基线指纹不符，停手"
assert hashlib.md5(cur).hexdigest()[:8]=="6ad68332", "当前态非基线，停手"
assert b.count(ANCHOR)==1, "锚点不唯一，停手"
assert b.count(b'chCopyrightLayerFix')==0, "补丁已存在，停手"

out = b.replace(ANCHOR, ANCHOR[:-len(b'</html>\r')] + INJECT + b'</html>\r', 1)
assert tail(out.decode('utf-8')) == tail(b.decode('utf-8')) == (6301,63,96), "行尾漂移，停手"
assert out.count(b'_patch_copyright_layer') == 0

open(CLI,"wb").write(out)
print("PATCHED md5=%s bytes=%d (+%d)" % (hashlib.md5(out).hexdigest()[:8], len(out), len(out)-len(b)))
