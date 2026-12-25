# -*- coding: utf-8 -*-
"""报告中心门禁/阶段解锁入口改指对应单报告页（同侧栏口径）：末尾单行追加，字节安全"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = r'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.rpt_hub_gate_baseline_20261225/cli_index.html'
EXPECT_BASE = '9b2fb038'

b = open(CLI, 'rb').read()
base = open(BASE, 'rb').read()
assert hashlib.md5(base).hexdigest()[:8] == EXPECT_BASE, '回退点指纹不符'
assert b == base, '当前 CLI 真源 != 回退点，停手对账'

# 包装 chRptHubPick：对 4 个门禁/阶段解锁入口，直接 chEnergyReportOpen 打开对应单报告页（先看报告后测试），
# 不执行原 quiz 分支（从而不触发门禁/阶段解锁拦截 + 不弹拦截 toast）；闸门抑制看门狗回显 + 抬层级保证可见。
# 其它 key 完全走原链（chRptHubTestFix 包装后的版本），行为零改。
BLOCK = (
 '<script id="chRptHubGateFix">(function(){if(window.__chRptHubGateFixDone)return;'
 'window.__chRptHubGateFixDone=!0;'
 'var MAP={gate:"familyField",wendao:"sixRoot",weiyisheng:"tenDim",personalSix:"sixRoot"};'
 'function _lift(){try{var d=document.getElementById("dynModal");if(d)d.style.zIndex="13000"}catch(e){}'
 'try{var ts=document.querySelectorAll(".toast");for(var i=0;i<ts.length;i++)ts[i].style.zIndex="13000"}catch(e){}}'
 'var _op=window.chRptHubPick;'
 'window.chRptHubPick=function(key){var to=MAP[String(key)];'
 'if(to){window.__chRptQuizHideUntil=Date.now()+4000;'
 'try{window.chatHomeHide&&window.chatHomeHide()}catch(e){}'
 'try{window.chEnergyReportOpen(to)}catch(e){}'
 'setTimeout(function(){_lift();setTimeout(_lift,120)},40);'
 'return !0}'
 'return _op?_op.apply(this,arguments):void 0};'
 '})();</script>'
).encode('utf-8')

assert b.count(b'chRptHubGateFix') == 0, '已打过补丁'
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
