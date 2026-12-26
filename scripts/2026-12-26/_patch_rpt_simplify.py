# -*- coding: utf-8 -*-
"""字节安全补丁：报告中心收敛为「单一总报告 + 默认收起的子项详细」
- 包装 chRptReportsHtml：首屏仅显示总报告（rptPersonalReportHtml），29 个子项模块包进默认收起的 <details>
- 全部既有子项模块/状态徽章/点选逻辑 chRptHubPick/深链 chRptHubOpen/门禁/授权链完整保留
- 末尾单行追加 <script id="chRptSimplifyFix">，幂等 __chRptSimplifyFixDone，零 JS 重建
- 不动算法/评分/门禁/canShowLevel/role:"owner" 授权链，免责恒 77、禁用词零增
"""
import hashlib

F = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE_MD5 = "034db8701bf056e662f6bdc9784db9e3"
BASE_EOL = (6301, 63, 96)
BASE_DISC = 77

b = open(F, "rb").read()
assert hashlib.md5(b).hexdigest() == BASE_MD5, "MD5 mismatch: " + hashlib.md5(b).hexdigest()
eol = (b.count(b"\r\n"), b.count(b"\n") - b.count(b"\r\n"), b.count(b"\r") - b.count(b"\r\n"))
assert eol == BASE_EOL, "EOL mismatch: " + str(eol)
assert b.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")) == BASE_DISC
assert b"chRptSimplifyFix" not in b, "already patched"
assert b.count(b"</html>") == 3

JS = (
'<script id="chRptSimplifyFix">(function(){'
'if(window.__chRptSimplifyFixDone)return;window.__chRptSimplifyFixDone=!0;'
'var _o=window.chRptReportsHtml;'
'if(typeof _o!=="function")return;'
'window.chRptReportsHtml=function(){'
  'var _orig="";try{_orig=_o.apply(this,arguments)}catch(e){return _orig}'
  'var _hs=_orig.indexOf(\'<div class="chRptHub" id="chRptHub">\');'
  'var _bs=_orig.indexOf(\'<div class="chRptBody" id="chRptBody"></div>\');'
  'var _fs=_orig.indexOf(\'<div class="chRptFoot">\');'
  'if(_hs<0||_bs<_hs||_fs<_bs)return _orig;'
  'var _note=_orig.slice(0,_hs),_hub=_orig.slice(_hs,_bs),_foot=_orig.slice(_fs);'
  'var _total="";'
  'try{_total="function"==typeof rptPersonalReportHtml?rptPersonalReportHtml(chRptMid()):""}'
  'catch(e){_total=\'<div class="chPanelEmpty">报告暂时无法显示，请稍后重试。</div>\'}'
  'var _card=\'<div id="chRptTotalCard" style="background:linear-gradient(135deg,#F7FBF9,#EEF7F2);border:1px solid #BBE3D0;border-left:4px solid #0E7C71;border-radius:12px;padding:14px 16px;margin:0 0 12px">\''
    '+\'<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">\''
    '+\'<span style="font-size:15px;font-weight:700;color:#0E7C71">总报告 · 个人测评汇总</span>\''
    '+\'<button type="button" class="mini-btn" onclick="chRptSimplifySubToggle()" style="margin-left:auto">查看子项详细（29 项）</button>\''
    '+\'</div>\''
    '+\'<div style="font-size:12px;color:#64748B;line-height:1.7">以下为您的测评汇总；需要逐项查看时，点右上角或下方「查看子项详细」展开。</div>\''
    '+\'</div>\';'
  'var _det=\'<details id="chRptSubDetail" style="border:1px solid #d5e3d9;background:#f7faf7;border-radius:10px;padding:10px 12px;margin:12px 0 0">\''
    '+\'<summary style="cursor:pointer;font-size:14px;font-weight:700;color:#0A5D55;list-style:none">查看子项详细（共 29 项 · 点击展开）</summary>\''
    '+\'<div style="padding-top:10px">\'+_hub+\'</div></details>\';'
  'return _note+_card+\'<div class="chRptBody" id="chRptBody">\'+_total+\'</div>\'+_det+_foot;'
'};'
'window.chRptSimplifySubToggle=function(){try{var d=document.getElementById("chRptSubDetail");'
  'if(d){d.open=!d.open;d.scrollIntoView&&d.scrollIntoView({behavior:"smooth",block:"start"})}}catch(e){}};'
'var _op=window.chRptHubOpen;'
'if(typeof _op==="function")window.chRptHubOpen=function(){var r=_op.apply(this,arguments);'
  'setTimeout(function(){try{var d=document.getElementById("chRptSubDetail");d&&(d.open=!0)}catch(e){}},60);return r};'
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
assert out.count(b'id="chRptSimplifyFix"') == 1
assert out.count(b"__chRptSimplifyFixDone") == 2

open(F, "wb").write(out)
print("PATCHED", hashlib.md5(out).hexdigest()[:8], len(out), "delta", len(out) - len(b), "EOL", eol2)
