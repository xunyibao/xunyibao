# -*- coding: utf-8 -*-
"""移动端两处修复：①主应用层纵向滚动恢复 ②侧边栏收起（关闭按钮+遮罩提层）。
末尾单行追加 <style>+<script>，零换行，幂等，字节安全，逆重放回 84fb2b3e。
"""
import hashlib, sys

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.mobile_scroll_side_baseline_20261226/cli_index.html"

raw = open(CLI, "rb").read()
base = open(BASE, "rb").read()
assert hashlib.md5(base).hexdigest()[:8] == "84fb2b3e", "基线指纹不符"
assert hashlib.md5(raw).hexdigest()[:8] == "84fb2b3e", "当前指纹不符，拒绝重复追加"

CSS = (
  '<style id="chMobileScrollSideCss">'
  '@media(max-width:560px){'
  'html.ch-app-scroll,html.ch-app-scroll body{overflow-x:hidden!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch}'
  '}'
  '@media(max-width:920px){'
  '#chSvScrim{display:none!important;z-index:2!important}'
  '#chSvScrim.show{display:block!important}'
  '}'
  '.chSvCloseFix{margin-left:auto;width:44px;height:44px;flex:0 0 44px;border:none;border-radius:10px;'
  'background:#EAF4EF;color:#33453E;font-size:18px;cursor:pointer}'
  '.chSvCloseFix:hover{background:#d5e3d9}'
  '.chSvBt{min-width:0;flex:1;overflow:hidden}'
  '</style>'
)

JS = (
  '<script id="chMobileScrollSideFix">(function(){'
  'if(window.__chMobileScrollSideFixDone)return;window.__chMobileScrollSideFixDone=true;'
  'var D=document;'
  'function _sync(){'
  'var h=D.getElementById("chatHome");if(!h)return;'
  'var hidden=h.style.display==="none";'
  'var root=D.documentElement;'
  'if(hidden!==root.classList.contains("ch-app-scroll"))root.classList.toggle("ch-app-scroll",hidden);'
  '}'
  'function _placeScrim(){'
  'var h=D.getElementById("chatHome"),sc=D.getElementById("chSvScrim");'
  'if(h&&sc&&sc.parentNode!==h)h.appendChild(sc);'
  '}'
  'function _mkClose(){'
  'var brand=D.querySelector("#chSideV2 .chSvBrand");'
  'if(!brand||D.getElementById("chSvCloseFix"))return;'
  'var b=D.createElement("button");b.type="button";b.id="chSvCloseFix";b.className="chSvCloseFix";'
  'b.setAttribute("onclick","chV2Drawer(false)");b.setAttribute("aria-label","收起侧边导航");'
  'b.setAttribute("title","收起侧边导航");b.innerHTML="\\u2715";brand.appendChild(b);'
  '}'
  'function all(){_placeScrim();_mkClose();_sync()}'
  'all();'
  'var _oh=window.chatHomeHide;'
  'if(typeof _oh==="function")window.chatHomeHide=function(){var r=_oh.apply(this,arguments);_sync();return r};'
  'var _os=window.chatHomeShow;'
  'if(typeof _os==="function")window.chatHomeShow=function(){var r=_os.apply(this,arguments);_sync();return r};'
  'var n=0,t=setInterval(function(){all();if(++n>40)clearInterval(t)},150);'
  '})();</script>'
)

BLOCK = (CSS + JS).encode("utf-8")
assert b"\n" not in BLOCK and b"\r" not in BLOCK, "新增块不得含换行"

idx = raw.rfind(b"</html>")
assert idx > 0, "找不到末尾 </html>"
out = raw[:idx] + BLOCK + raw[idx:]

def tail(b):
    c = b.count(b"\r\n"); l = b.count(b"\n"); cr = b.count(b"\r")
    return (c, l - c, cr - c)
assert tail(out) == tail(base) == (6301, 63, 96), "行尾漂移 %s" % (tail(out),)
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")
assert out.count(DISC) == base.count(DISC) == 77, "免责尾句漂移"
assert out.replace(BLOCK, b"", 1) == base, "逆重放不等于基线"

open(CLI, "wb").write(out)
print("PATCHED", hashlib.md5(out).hexdigest()[:8], len(out), "delta", len(out) - len(base))
print("TAIL", tail(out), "DISC", out.count(DISC))
