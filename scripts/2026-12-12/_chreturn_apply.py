# -*- coding: utf-8 -*-
"""方案A：注入置顶半透明返回浮标 + 清场回首页（独立块，双副本同步，CRLF保真）"""
import hashlib, os

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export"
FILES = ["index.html", "family.html"]

CSS_BLOCK = """<style id="chReturnFixCss">
/* 方案A：返回对话浮标置顶 + 半透明小按钮 2026-12-12 */
#chReturnFab{position:fixed !important;right:12px !important;bottom:14px !important;z-index:2147483600 !important;min-height:40px !important;padding:0 12px !important;font-size:12px !important;background:rgba(14,124,113,.82) !important;color:#fff !important;border-radius:20px !important;box-shadow:0 3px 12px rgba(14,124,113,.30) !important;backdrop-filter:blur(4px);opacity:.9}
#chReturnFab:hover{opacity:1 !important;background:rgba(14,124,113,.95) !important}
#chReturnFab[hidden]{display:none !important}
</style>"""

JS_BLOCK = """<script id="chReturnFixScript">
/* 方案A：清场后回对话首页 —— 不动任何现成函数体，仅覆盖浮标 onclick 2026-12-12 */
(function(){
  var CLOSE_FNS=['chPanelClose','fhesAgentClose','closeReportView','closeModal','chQuickClose','chDeepClose','closeRolePage','closeNotifCenter','closeIdentityPanel','fhesArchiveClose'];
  function chReturnHome(){
    for(var i=0;i<CLOSE_FNS.length;i++){
      try{ if(typeof window[CLOSE_FNS[i]]==='function') window[CLOSE_FNS[i]](); }catch(e){}
    }
    try{ if(typeof window.chV2Drawer==='function') window.chV2Drawer(false); }catch(e){}
    try{ if(typeof window.chatHomeShow==='function') window.chatHomeShow(); }catch(e){}
  }
  try{
    var fab=document.getElementById('chReturnFab');
    if(fab) fab.setAttribute('onclick','chReturnHome()');
  }catch(e){}
  window.chReturnHome=chReturnHome;
})();
</script>"""

# 统一把块内所有换行规范成 CRLF（脚本源文件可能是 LF）
def to_crlf(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n")

INJECT = to_crlf(CSS_BLOCK) + "\r\n" + to_crlf(JS_BLOCK) + "\r\n"

def main():
    ref = None
    for fn in FILES:
        p = os.path.join(SRC, fn)
        b = open(p, "rb").read()
        t = b.decode("utf-8")
        assert "chReturnFixScript" not in t, "already injected: " + fn
        assert "chReturnFixCss" not in t, "css already injected: " + fn
        # 源码裸露保护串必须存在
        assert "h+='</body></html>';" in t, "footer guard missing: " + fn
        # 真 </body> 用 rfind（末尾唯一真闭合）
        idx = t.rfind("</body>")
        assert idx > 0, "no </body>: " + fn
        new = t[:idx] + INJECT + t[idx:]
        # CRLF 保真：注入内容本身用 CRLF，原有行尾不动
        nb = new.encode("utf-8")
        bare_lf = nb.count(b"\n") - nb.count(b"\r\n")
        assert bare_lf == 0, "bare LF introduced: " + fn + " count=" + str(bare_lf)
        md5 = hashlib.md5(nb).hexdigest()
        open(p, "wb").write(nb)
        if ref is None:
            ref = (md5, len(nb))
        else:
            assert ref == (md5, len(nb)), "dual copy diverge: " + fn
        print("%-12s md5=%s bytes=%d bareLF=%d" % (fn, md5, len(nb), bare_lf))
    print("REF md5=%s bytes=%d" % ref)

if __name__ == "__main__":
    main()
