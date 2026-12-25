# -*- coding: utf-8 -*-
"""把侧栏画框内「直达测试」失效按钮改指对应报告页（先报告、后测试），
并抬升「了解家庭主理人」弹窗层级。捕获阶段事件委托，不依赖 DOM 重渲染时机；
字节安全单行追加，不引入任何行尾字符。"""
import hashlib

CLI  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.report_route_baseline_20261225/cli_index.html"

ANCHOR = b'chTopSlogan{white-space:nowrap!important;font-size:10px!important;flex:0 0 auto!important}}</style>' \
         b'<script id="chCopyrightLayerFix">(function(){var _o=window.showCopyright;if(typeof _o!==\'function\'||window.__chCopyrightLayerFixDone)return;window.__chCopyrightLayerFixDone=1;window.showCopyright=function(){var r=_o.apply(this,arguments);try{var m=document.getElementById(\'dynModal\');if(m)m.style.zIndex=\'13000\'}catch(e){}return r}})();</script></html>\r'

JS = r'''(function(){if(window.__chReportRouteFixDone)return;window.__chReportRouteFixDone=1;function keyOf(b){var t=(b.textContent||'').replace(/\s+/g,' ').trim(),d=b.closest?b.closest('details'):null,sm=d&&d.querySelector('summary'),s=sm?sm.textContent||'':'';if(/去测评\s*\/\s*更新/.test(t)){if(/五层能量场/.test(s)||/18\s*题体感/.test(t))return 'fiveLayer';if(/六维本源/.test(s))return 'sixRoot';if(/十维生命状态/.test(s))return 'tenDim';return null}if(/去测家庭地基/.test(t))return 'familyField';if(/家庭六\s*6\s*卷/.test(t))return 'familyField';return null}document.addEventListener('click',function(e){var b=e.target&&e.target.closest?e.target.closest('#chSvScores button.chSvLink, #dynModal button'):null;if(!b)return;var k=keyOf(b);if(!k)return;e.preventDefault();e.stopImmediatePropagation();try{closeModal()}catch(err){}try{chEnergyReportOpen(k)}catch(err){}},true);var _g=window.chFamilyChiefGuide;if(typeof _g==='function'){window.chFamilyChiefGuide=function(){var r=_g.apply(this,arguments);try{var m=document.getElementById('dynModal');if(m)m.style.zIndex='13000'}catch(e){}return r}}})();'''
INJECT = ('<script id="chReportRouteFix">' + JS + '</script>').encode('utf-8')

def tail(x):
    c=x.count("\r\n"); l=x.count("\n"); cr=x.count("\r")
    return (c, l-c, cr-c)

b = open(BASE,"rb").read()
cur = open(CLI,"rb").read()
assert hashlib.md5(b).hexdigest()[:8]=="8c96597f", "基线指纹不符，停手"
assert hashlib.md5(cur).hexdigest()[:8]=="8c96597f", "当前态非基线，停手"
assert b.count(ANCHOR)==1, "锚点不唯一，停手"
assert b.count(b'chReportRouteFix')==0, "补丁已存在，停手"

out = b.replace(ANCHOR, ANCHOR[:-len(b'</html>\r')] + INJECT + b'</html>\r', 1)
assert tail(out.decode('utf-8')) == tail(b.decode('utf-8')) == (6301,63,96), "行尾漂移，停手"

open(CLI,"wb").write(out)
print("PATCHED md5=%s bytes=%d (+%d)" % (hashlib.md5(out).hexdigest()[:8], len(out), len(out)-len(b)))
