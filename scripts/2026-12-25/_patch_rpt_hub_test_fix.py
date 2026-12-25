# -*- coding: utf-8 -*-
"""报告中心测试入口可见性修复 + 家庭六/事业六死链改指：末尾单行追加，字节安全"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = r'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.rpt_hub_test_fix_baseline_20261225/cli_index.html'
EXPECT_BASE = '74a099f8'

b = open(CLI, 'rb').read()
base = open(BASE, 'rb').read()
assert hashlib.md5(base).hexdigest()[:8] == EXPECT_BASE, '回退点指纹不符'
assert b == base, '当前 CLI 真源 != 回退点，停手对账'

BLOCK = (
 '<script id="chRptHubTestFix">(function(){if(window.__chRptHubTestFixDone)return;'
 'window.__chRptHubTestFixDone=!0;'
 'function _lift(){try{var d=document.getElementById("dynModal");if(d)d.style.zIndex="13000"}catch(e){}'
 'try{var ts=document.querySelectorAll(".toast");for(var i=0;i<ts.length;i++)ts[i].style.zIndex="13000"}catch(e){}}'
 # 1) 死链改指：家庭六/家宅六 -> 家庭能量场报告，事业六 -> 六维本源报告（先看报告后测试）
 'var _o6=window.chRptHubSixPick;'
 'window.chRptHubSixPick=function(sys){var s=String(sys),to=null;'
 'if(s==="家庭六"||s==="家宅六")to="familyField";else if(s==="事业六")to="sixRoot";'
 'if(to){try{window.chEnergyReportOpen(to);return !0}catch(e){}}'
 'return _o6?_o6.apply(this,arguments):void 0};'
 # 2) 抑制看门狗自动回显：仅拦截 chatHomeBoot/chPanelClose/chRptHubPick/setInterval 调用栈；
 #    用户主动 chatHomeShow（返回对话等 onclick）放行并立即解除闸门
 'var _os=window.chatHomeShow;'
 'window.chatHomeShow=function(){var st="";try{st=(new Error().stack)||""}catch(e){}'
 'if(window.__chRptQuizHideUntil&&Date.now()<window.__chRptQuizHideUntil&&'
 '(st.indexOf("chatHomeBoot")>=0||st.indexOf("chPanelClose")>=0||st.indexOf("chRptHubPick")>=0||st.indexOf("setInterval")>=0))return;'
 'window.__chRptQuizHideUntil=0;'
 'return _os?_os.apply(this,arguments):void 0};'
 # 3) 可见性：报告中心 quiz 分支原只 chPanelClose（且触发 chatHomeShow），补 chatHomeHide + 抬弹窗/toast 层级
 'var _op=window.chRptHubPick;'
 'window.chRptHubPick=function(key){var m=null,H=window.CH_RPT_HUB||[];'
 'for(var i=0;i<H.length;i++)if(H[i][0]===key){m=H[i];break}'
 'var isQuiz=!!(m&&String(m[4])==="quiz");'
 'var r=_op?_op.apply(this,arguments):void 0;'
 'if(isQuiz){window.__chRptQuizHideUntil=Date.now()+4000;'
 'setTimeout(function(){try{window.chatHomeHide&&window.chatHomeHide()}catch(e){}'
 '_lift();setTimeout(_lift,120)},40);}'
 'return r};'
 '})();</script>'
).encode('utf-8')

assert b.count(b'chRptHubTestFix') == 0, '已打过补丁'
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
