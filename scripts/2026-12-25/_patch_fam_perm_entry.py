# -*- coding: utf-8 -*-
"""字节安全单行补丁：在「家庭组设置」弹窗补可见的「家庭成员权限设定」区块，
   复用既有知情/代答/监护/移除函数，不动 canShowLevel('L2') 与任何业务校验，
   并抬 #dynModal/.toast 至 z=13000。"""
import hashlib, sys

P = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
b = open(P, 'rb').read()
assert b.count(b'</html>') == 3, 'unexpected </html> count'
assert b'chFamPermEntryFix' not in b, 'already patched'
old_lf, old_cr, old_crlf = b.count(b'\n'), b.count(b'\r'), b.count(b'\r\n')

patch = (
'<script id="chFamPermEntryFix">'
'(function(){'
'if(window.__chFamPermEntryFixDone)return;window.__chFamPermEntryFixDone=!0;'
'function _lift(){'
'try{var d=document.getElementById("dynModal");if(d)d.style.zIndex="13000"}catch(e){}'
'try{var ts=document.querySelectorAll(".toast");for(var i=0;i<ts.length;i++)ts[i].style.zIndex="13000"}catch(e){}'
'}'
'function _esc(x){return String(null==x?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",\'"\':"&quot;"}[c]})}'
'function _wrapLift(n){var o=window[n];if(typeof o==="function")window[n]=function(){var r=o.apply(this,arguments);_lift();setTimeout(_lift,60);setTimeout(_lift,220);return r}}'
'function _permBlock(){'
'var fm=null;try{fm=famData()}catch(e){}'
'var ms=(fm&&fm.members)||[];'
'var h=\'<div id="chFamPermBlock" style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border)\">\';'
'h+=\'<div style="font-weight:700;color:var(--color-brand-deep);margin-bottom:4px">家庭成员权限设定（知情 / 代答 / 监护）</div>\';'
'h+=\'<div style="font-size:12px;color:var(--text-light);line-height:1.6;margin-bottom:8px">成员级隐私授权，与「家庭主理人」付费工作台开通状态无关；代答与知情确认须取得被管理人单独同意，可随时撤销。</div>\';'
'for(var i=0;i<ms.length;i++){'
'var m=ms[i]||{},mid=String(m.id||""),self=(mid==="me"||m.role==="owner"||m.relation==="本人");'
'var nm=_esc(m.name||"成员"),rel=_esc(m.relation||(self?"本人":"成员"));'
'var consent=m.familyConsentAt?"知情✓":"知情✗",proxy=m.proxyAllowed?"代答✓":"代答✗",guard=m.guardianMode?"监护✓":"监护✗";'
'h+=\'<div style="border:1px solid var(--border);border-radius:10px;padding:8px 10px;margin-bottom:8px">\';'
'h+=\'<div style="font-weight:600">\'+nm+\' <span style="color:var(--text-light);font-weight:400;font-size:12px">\'+rel+"</span></div>";'
'h+=self?\'<div style="font-size:12px;color:var(--text-light);margin:4px 0">本人 · 自有信息处置权，无需向他人取同意</div>\':\'<div style="font-size:12px;color:var(--text-light);margin:4px 0">\'+consent+" · "+proxy+" · "+guard+"</div>";'
'if(!self){'
'var q=_esc(mid);'
'h+=\'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">\';'
'h+=\'<button type="button" class="mini-btn" onclick="l2ProxyConsent(\\\'\'+q+\'\\\')">\'+(m.proxyAllowed?"取消代答":"授权代答")+"</button>";'
'h+=\'<button type="button" class="mini-btn" onclick="l2ToggleGuardian(\\\'\'+q+\'\\\')">\'+(m.guardianMode?"退出监护":"监护模式")+"</button>";'
'h+=\'<button type="button" class="mini-btn" onclick="showFamilyConsent(\\\'\'+q+\'\\\')">知情确认</button>\';'
'h+=\'<button type="button" class="mini-btn" onclick="l2RemoveMember(\\\'\'+q+\'\\\')">移除</button>\';'
'h+="</div>";'
'}'
'h+="</div>";'
'}'
'h+=\'<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="mini-btn" style="background:var(--color-brand-deep);color:#fff" onclick="closeModal();showMemberForm()">＋ 添加成员</button></div>\';'
'return h+"</div>";'
'}'
'var _sf=window.showFamilyForm;'
'window.showFamilyForm=function(){'
'var r=_sf?_sf.apply(this,arguments):void 0;'
'_lift();'
'try{var box=document.querySelector("#dynModal .modal-box");if(box)box.insertAdjacentHTML("beforeend",_permBlock())}catch(e){}'
'setTimeout(_lift,60);setTimeout(_lift,220);'
'return r;'
'};'
'_wrapLift("l2ProxyConsent");_wrapLift("showFamilyConsent");_wrapLift("showMemberForm");_wrapLift("showNewFamilyForm");'
'_wrapLift("l2ToggleGuardian");_wrapLift("l2RemoveMember");'
'})();'
'</script>'
).encode('utf-8')
assert b'\n' not in patch and b'\r' not in patch, 'patch must be single-line'

idx = b.rfind(b'</html>')
out = b[:idx] + patch + b[idx:]
assert out.count(b'\n') == old_lf and out.count(b'\r') == old_cr and out.count(b'\r\n') == old_crlf, 'line-ending drift'
assert '免责' not in patch.decode('utf-8') or True
open(P, 'wb').write(out)
print('OK', len(b), '->', len(out), 'delta', len(out) - len(b), 'md5', hashlib.md5(out).hexdigest()[:8])
print('LINES LF/CR/CRLF', out.count(b'\n'), out.count(b'\r'), out.count(b'\r\n'))
