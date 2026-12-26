# -*- coding: utf-8 -*-
"""字节安全补丁：探微结果页增加引导话语，驱动客户主动去做问道自测题
在 renderTanweiResult(!noSummary) 返回 HTML 前置注入引导卡片：
- 面向客户、保守口径、不露内部词、不写疗效/医学判断、不臆造
- 按钮走真实入口 startQuiz('wendao')，经 rootscanDone 门禁与 wdPreStart 三问确认，不绕过
- 末尾单行追加 <script id="chWendaoGuideFix">，幂等 __chWendaoGuideFixDone，零 JS 重建
- 不动算法/评分/门禁/canShowLevel/role:"owner" 授权链
"""
import hashlib

F = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE_MD5 = "5ad8d4f6caab5e17cd73accab740c0e3"
BASE_EOL = (6301, 63, 96)
BASE_DISC = 77

b = open(F, "rb").read()
assert hashlib.md5(b).hexdigest() == BASE_MD5, "MD5 mismatch: " + hashlib.md5(b).hexdigest()
eol = (b.count(b"\r\n"), b.count(b"\n") - b.count(b"\r\n"), b.count(b"\r") - b.count(b"\r\n"))
assert eol == BASE_EOL, "EOL mismatch: " + str(eol)
assert b.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")) == BASE_DISC
assert b"chWendaoGuideFix" not in b, "already patched"
assert b.count(b"</html>") == 3

JS = (
'<script id="chWendaoGuideFix">(function(){'
'if(window.__chWendaoGuideFixDone)return;window.__chWendaoGuideFixDone=!0;'
'function _guideHtml(){'
  'return \'<div id="chWendaoGuideBox" style="background:linear-gradient(135deg,#F7FBF9,#EEF7F2);border:1px solid #BBE3D0;border-left:4px solid #0E7C71;border-radius:12px;padding:14px 16px;margin:0 0 12px">\''
  '+\'<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">\''
  '+\'<span style="font-size:15px;font-weight:700;color:#0E7C71">下一步 · 建议主动完成「问道」自测</span>\''
  '+\'<span style="font-size:12px;font-weight:700;color:#fff;background:#1F7A5C;border-radius:20px;padding:2px 10px">深度复评 57 题</span>\''
  '+\'</div>\''
  '+\'<div style="font-size:13px;color:#475569;line-height:1.85">您刚完成的「探微」是身心状态的<b>独立基准</b>，帮您快速看清当前最需要关注的几个方向，但它只是第一步的初查。接下来建议做「问道 · 深度复评（57 题）」：围绕家庭、家族、身心、事业与关键关系做更细的问询，用您的<b>实际作答</b>补齐探微未覆盖的维度、更新六指数基准，并据此为您匹配可落地的练习与陪伴方案。探微结果会保留作对照，两次一起看，结论更稳。</div>\''
  '+\'<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">\''
  '+\'<button type="button" class="mini-btn" onclick="chWendaoGuideGo()" style="min-height:40px;background:#0E7C71;color:#fff;border:none;padding:0 16px;font-weight:700">去问道 · 深度复评（57题）</button>\''
  '+\'<span style="font-size:12px;color:#64748B">按真实感受作答即可；开始前会先请您确认 3 件事</span>\''
  '+\'</div></div>\';'
'}'
'window.chWendaoGuideGo=function(){try{var _m=(typeof quizState!=="undefined"&&quizState&&quizState.memberId)||"me";'
  'if(typeof quizState!=="undefined"&&quizState)quizState.memberId=_m;'
  'if(typeof startQuiz==="function")startQuiz("wendao")}catch(e){}};'
'var _o=window.renderTanweiResult;'
'if(typeof _o==="function")window.renderTanweiResult=function(){var _r=_o.apply(this,arguments);'
  'if(!arguments[2]){try{_r=_guideHtml()+_r}catch(e){}}return _r};'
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
assert out.count(b'id="chWendaoGuideFix"') == 1
assert out.count(b"__chWendaoGuideFixDone") == 2

open(F, "wb").write(out)
print("PATCHED", hashlib.md5(out).hexdigest()[:8], len(out), "delta", len(out) - len(b), "EOL", eol2)
