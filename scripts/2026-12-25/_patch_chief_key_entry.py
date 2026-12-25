# -*- coding: utf-8 -*-
"""字节安全单行补丁：在「家庭成员管理」与「家庭组设置」弹窗补「主理人(本人) /
   经济管理方·关键人」标识与「设为关键人 / 取消关键人」一键切换。
   复用既有 isFinKeeper/incomeShare + saveFam(自动刷新 fidMirror 快照) + FH_KEYPERSON/v1.2，
   不动 canShowLevel('L2')、不动 role:'owner' 授权链、不动门禁与算法、零新色板。"""
import hashlib

P = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
b = open(P, 'rb').read()
assert b.count(b'</html>') == 3, 'unexpected </html> count'
assert b'chChiefKeyEntryFix' not in b, 'already patched'
old_lf, old_cr, old_crlf = b.count(b'\n'), b.count(b'\r'), b.count(b'\r\n')

patch = (
'<script id="chChiefKeyEntryFix">'
'(function(){'
'if(window.__chChiefKeyEntryFixDone)return;window.__chChiefKeyEntryFixDone=!0;'
'function _esc(x){return String(null==x?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",\'"\':"&quot;"}[c]})}'
'function _lift(){'
'try{var d=document.getElementById("dynModal");if(d)d.style.zIndex="13000"}catch(e){}'
'try{var ts=document.querySelectorAll(".toast");for(var i=0;i<ts.length;i++)ts[i].style.zIndex="13000"}catch(e){}'
'}'
'function _self(m){var mid=String((m&&m.id)||""),rel=String((m&&m.relation)||"");return mid==="me"||(m&&m.role)==="owner"||rel==="本人"||rel==="户主"}'
'function _key(m){return !!(m&&(m.isFinKeeper===true||m.isFinKeeper==="1"))}'
'function _share(m){var v=m&&m.incomeShare;if(v===null||v===undefined||v==="")return "";var n=Number(v);if(!isFinite(n)||n<0)return "";var pct=n>1?n:n*100;return Math.round(pct*10)/10+"%"}'
'function _block(){'
'var fm=null;try{fm=famData()}catch(e){}'
'var ms=(fm&&fm.members)||[];'
'var h=\'<div id="chChiefKeyBlock" style="margin-top:12px;padding:12px;border:1px solid #d5e3d9;border-radius:10px;background:#f7faf7;letter-spacing:0">\';'
'h+=\'<div style="font-weight:700;color:#1f7a5c;margin-bottom:4px">主理人 · 经济管理方（关键人）</div>\';'
'h+=\'<div style="font-size:12px;color:var(--text-light);line-height:1.6;margin-bottom:8px">家庭和谐指数以家庭主要经济管理方为关键视角；多方共管时按客户反馈填写占比，系统不预设权重。此处切换仅改关键人标记与口径快照，不动主理人角色授权链。</div>\';'
'for(var i=0;i<ms.length;i++){'
'var m=ms[i]||{},mid=String(m.id||""),q=_esc(mid),nm=_esc(m.name||"成员"),rel=_esc(m.relation||(_self(m)?"本人":"成员"));'
'var own=_self(m),key=_key(m),shr=_share(m);'
'h+=\'<div style="border:1px solid var(--border);border-radius:9px;padding:8px 10px;margin-bottom:8px;background:#fff">\';'
'h+=\'<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="font-weight:600">\'+nm+\'</span><span style="color:var(--text-light);font-weight:400;font-size:12px">\'+rel+"</span>";'
'if(own)h+=\'<span style="font-size:11px;padding:1px 7px;border-radius:6px;background:var(--color-brand-deep);color:#fff">主理人（本人）</span>\';'
'if(key)h+=\'<span style="font-size:11px;padding:1px 7px;border-radius:6px;background:#d5e3d9;color:#1f7a5c">经济管理方 · 关键人\'+(shr?(" · 占比 "+shr):"")+"</span>";'
'h+="</div>";'
'h+=\'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">\';'
'h+=\'<button type="button" class="mini-btn" onclick="chSetFinKeeper(\\\'\'+q+\'\\\')">\'+(key?"取消关键人":"设为关键人")+"</button>";'
'h+="</div></div>";'
'}'
'return h+"</div>";'
'}'
'function _refresh(){'
'try{var bs=document.querySelectorAll("#chChiefKeyBlock");for(var i=0;i<bs.length;i++){var o=bs[i],tmp=document.createElement("div");tmp.innerHTML=_block();var n=tmp.firstChild;if(n&&o.parentNode)o.parentNode.replaceChild(n,o)}}catch(e){}'
'_lift();'
'}'
'window.chSetFinKeeper=function(mid){'
'try{'
'var fm=famData();if(!fm||!fm.members)return;'
'for(var i=0;i<fm.members.length;i++)if(String(fm.members[i].id)===String(mid)){'
'var m=fm.members[i];m.isFinKeeper=!_key(m);saveFam(fm);'
'try{showToast((m.name||"成员")+(m.isFinKeeper?" 已设为家庭主要经济管理方（关键人）":" 已取消关键人"))}catch(e){}'
'break;'
'}'
'_refresh();'
'}catch(e){}'
'};'
'var _l2=window.l2MemberPanelHtml;'
'if(typeof _l2==="function")window.l2MemberPanelHtml=function(){var r=_l2.apply(this,arguments)||"";var pos=r.lastIndexOf(\'<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px">\');try{return pos>=0?r.slice(0,pos)+_block()+r.slice(pos):r+_block()}catch(e){return r}};'
'var _sf=window.showFamilyForm;'
'window.showFamilyForm=function(){'
'var r=_sf?_sf.apply(this,arguments):void 0;'
'_lift();'
'try{var box=document.querySelector("#dynModal .modal-box");if(box&&!box.querySelector("#chChiefKeyBlock"))box.insertAdjacentHTML("beforeend",_block())}catch(e){}'
'setTimeout(_lift,60);setTimeout(_lift,220);'
'return r;'
'};'
'})();'
'</script>'
).encode('utf-8')
assert b'\n' not in patch and b'\r' not in patch, 'patch must be single-line'

idx = b.rfind(b'</html>')
out = b[:idx] + patch + b[idx:]
assert out.count(b'\n') == old_lf and out.count(b'\r') == old_cr and out.count(b'\r\n') == old_crlf, 'line-ending drift'
open(P, 'wb').write(out)
print('OK', len(b), '->', len(out), 'delta', len(out) - len(b), 'md5', hashlib.md5(out).hexdigest()[:8])
print('LINES LF/CR/CRLF', out.count(b'\n'), out.count(b'\r'), out.count(b'\r\n'))
