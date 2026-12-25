# -*- coding: utf-8 -*-
"""统一「授权顾问查看 · 管理」按钮 → 打开「数据授权管理」浮层：末尾单行追加，字节安全"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = r'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.consent_mgmt_baseline_20261225/cli_index.html'
EXPECT_BASE = 'fca18dc7'

b = open(CLI, 'rb').read()
base = open(BASE, 'rb').read()
assert hashlib.md5(base).hexdigest()[:8] == EXPECT_BASE, '回退点指纹不符'
assert b == base, '当前 CLI 真源 != 回退点，停手对账'

# 设计契约（星衡）：
#  根因：4 个能量报告页共用报告中心底部 .chRptFoot 的「授权顾问查看 · 管理」按钮，
#        onclick=openRptConsent() 生成「报告授权」#dynModal(z=1400)，被 #chatHome.ch(z=9000) 盖住 → 点不动；
#        且该按钮语义应为「数据授权管理」（__fhesConsent.open() 的 #fhesConsentPanel，
#        标题「数据授权管理（客户本人）」，含顾问工号/授权范围/显式同意/签署撤销）。
#  改法：window 捕获阶段事件委托精确命中 .chRptFoot button（文本含「授权顾问查看」或「数据授权」），
#        preventDefault+stopImmediatePropagation 阻止原 openRptConsent()，
#        改调 __fhesConsent.open() 打开数据授权管理；设 __chRptQuizHideUntil 抑制看门狗回显，
#        _lift() 抬 #fhesConsentPanel / .toast 至 z=13000（高于 #chatHome 9000 与报告面板 9500）。
#        降级：若 __fhesConsent 不可用则打开账户与安全页 chPanelOpen('acct')（内含「数据授权管理」卡片）。
#  零新增色板/DOM，零触碰既有容器，不新增业务真值键、不动门禁、不改文案。
BLOCK = (
 '<script id="chConsentMgmtFix">(function(){if(window.__chConsentMgmtFixDone)return;'
 'window.__chConsentMgmtFixDone=!0;'
 'function _lift(){try{var p=document.getElementById("fhesConsentPanel");if(p)p.style.zIndex="13000"}catch(e){}'
 'try{var ts=document.querySelectorAll(".toast");for(var i=0;i<ts.length;i++)ts[i].style.zIndex="13000"}catch(e){}}'
 'window.addEventListener("click",function(e){var b=e.target&&e.target.closest?e.target.closest(".chRptFoot button"):null;'
 'if(!b)return;var t=(b.textContent||"").replace(/\\s+/g," ").trim();'
 'if(t.indexOf("授权顾问查看")<0&&t.indexOf("数据授权")<0)return;'
 'e.preventDefault();e.stopImmediatePropagation();'
 'window.__chRptQuizHideUntil=Date.now()+4000;'
 'var C=window.__fhesConsent;'
 'try{if(C&&typeof C.open==="function"){C.open();_lift();setTimeout(_lift,80);return}}catch(err){}'
 'try{window.chPanelOpen&&window.chPanelOpen("acct")}catch(err){}},true);})();</script>'
).encode('utf-8')

assert b.count(b'chConsentMgmtFix') == 0, '已打过补丁'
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
