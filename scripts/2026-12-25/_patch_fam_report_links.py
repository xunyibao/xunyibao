# -*- coding: utf-8 -*-
"""家庭能量场报告页补两级阶梯对应入口 + 理顺引导弹窗同名按钮防闭环：末尾单行追加，字节安全"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = r'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.fam_report_links_baseline_20261225/cli_index.html'
EXPECT_BASE = 'c4981e02'

b = open(CLI, 'rb').read()
base = open(BASE, 'rb').read()
assert hashlib.md5(base).hexdigest()[:8] == EXPECT_BASE, '回退点指纹不符'
assert b == base, '当前 CLI 真源 != 回退点，停手对账'

# 设计契约（星衡）：复用既有品牌色 #0E7C71 / 边框 #d5e3d9 / 底色 #f7faf7 / 标题 #1f7a5c，
# 字距 0、.chSvLink 触摸目标 min-height:44px，不新增色板与装饰。
# 信息架构单向递进无闭环：
#  侧栏两按钮 -> familyField 报告页(补两入口)
#    去测家庭地基 -> chFamGo('gate') 真实测试入口(受既有门禁，仅抬提示可见)
#    家庭六6卷怎么测 -> chFamilyChiefGuide() 两级阶梯说明弹窗
#  引导弹窗内同名按钮 -> 去测家庭地基=chFamGo('gate') / 家庭六6卷=callAdvisor()(开通引导)，不回指 familyField
BLOCK = (
 '<script id="chFamReportLinksFix">(function(){if(window.__chFamReportLinksFixDone)return;'
 'window.__chFamReportLinksFixDone=!0;'
 'function _lift(){try{var ts=document.querySelectorAll(".toast");for(var i=0;i<ts.length;i++)ts[i].style.zIndex="13000"}catch(e){}'
 'try{var d=document.getElementById("dynModal");if(d)d.style.zIndex="13000"}catch(e){}}'
 'function _famStartGate(){window.__chRptQuizHideUntil=Date.now()+4000;'
 'try{window.chPanelClose&&window.chPanelClose()}catch(e){}'
 'try{window.chFamGo&&window.chFamGo("gate")}catch(e){}'
 'setTimeout(_lift,60);setTimeout(_lift,220)}'
 'function _famChiefGuide(){window.__chRptQuizHideUntil=Date.now()+4000;'
 'try{window.chPanelClose&&window.chPanelClose()}catch(e){}'
 'try{window.chFamilyChiefGuide&&window.chFamilyChiefGuide()}catch(e){}'
 'setTimeout(_lift,60)}'
 'function _famAdvisor(){window.__chRptQuizHideUntil=Date.now()+4000;'
 'try{window.closeModal&&window.closeModal()}catch(e){}'
 'try{window.chPanelClose&&window.chPanelClose()}catch(e){}'
 'try{window.callAdvisor&&window.callAdvisor()}catch(e){}'
 'setTimeout(_lift,60)}'
 'var _open=window.chEnergyReportOpen;'
 'window.chEnergyReportOpen=function(key){var r=_open?_open.apply(this,arguments):void 0;'
 'if(String(key)==="familyField")setTimeout(function(){'
 'var b=document.getElementById("chRptBody"),hub=document.getElementById("chRptHub");'
 'if(!b||!hub||hub.style.display!=="none"||document.getElementById("chFamStepLinks"))return;'
 'var s=\'<div id="chFamStepLinks" style="margin:14px 0;padding:12px;border:1px solid #d5e3d9;border-radius:10px;background:#f7faf7;letter-spacing:0">\''
 '+\'<div style="font-size:13px;font-weight:700;color:#1f7a5c;margin-bottom:8px">家庭两级阶梯 · 去测 / 怎么测</div>\''
 '+\'<button type="button" class="chSvLink" style="display:block;width:100%;text-align:left;margin:6px 0;border:1px solid #0E7C71;border-radius:10px;background:#0E7C71;color:#fff" onclick="chFamGateFromReport()">去测家庭地基（27 题 · 免费）→</button>\''
 '+\'<button type="button" class="chSvLink" style="display:block;width:100%;text-align:left;margin:6px 0;border:1px solid #0E7C71;border-radius:10px;background:#fff;color:#0E7C71" onclick="chFamSixGuideFromReport()">家庭六 6 卷（116 题 · 主理人）怎么测 →</button>\''
 '+\'</div>\';'
 'try{b.insertAdjacentHTML("beforeend",s)}catch(e){}},130);'
 'return r};'
 'window.chFamGateFromReport=_famStartGate;window.chFamSixGuideFromReport=_famChiefGuide;'
 'window.addEventListener("click",function(e){var b=e.target&&e.target.closest?e.target.closest("#dynModal button"):null;if(!b)return;'
 'var t=(b.textContent||"").replace(/\\s+/g," ").trim();'
 'if(/去测家庭地基/.test(t)){e.preventDefault();e.stopImmediatePropagation();_famStartGate()}'
 'else if(/家庭六\\s*6\\s*卷/.test(t)){e.preventDefault();e.stopImmediatePropagation();_famAdvisor()}},true);'
 '})();</script>'
).encode('utf-8')

assert b.count(b'chFamReportLinksFix') == 0, '已打过补丁'
idx = b.rfind(b'</html>')
assert idx > 0
out = b[:idx] + BLOCK + b[idx:]

def tail_stat(x):
    return (x.count(b'\r\n'), x.count(b'\n') - x.count(b'\r\n'), x.count(b'\r') - x.count(b'\r\n'))
assert tail_stat(out) == tail_stat(base), '行尾漂移: %s vs %s' % (tail_stat(out), tail_stat(base))
assert BLOCK.count(b'\n') == 0 and BLOCK.count(b'\r') == 0, '补丁块须单行'
assert b.count(b'</html>') == out.count(b'</html>')
assert b'\r' == base[-1:] and out[-1:] == base[-1:], '尾字节漂移'

disclaimer = '仅为生活方式自我观察参考，不构成医学或心理诊断。'
assert out.decode('utf-8').count(disclaimer) == base.decode('utf-8').count(disclaimer), '免责句漂移'
for w in ['时气形神场空', '三魂七魄', '疗效', '治愈', '处方', '治疗', '好转', '排毒', '瞑眩']:
    assert out.count(w.encode('utf-8')) == base.count(w.encode('utf-8')), '禁用词增: ' + w

open(CLI, 'wb').write(out)
print('PATCHED', hashlib.md5(base).hexdigest()[:8], len(base), '->',
      hashlib.md5(out).hexdigest()[:8], len(out), '+%dB' % (len(out) - len(base)))
print('TAIL', tail_stat(out))
