# -*- coding: utf-8 -*-
"""27题户主免费自测直达 + 档案中心「完善基础信息」与角色定义弹窗层级修复：末尾单行追加，字节安全"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = r'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.fam_gate_direct_baseline_20261225/cli_index.html'
EXPECT_BASE = '0637d3b0'

b = open(CLI, 'rb').read()
base = open(BASE, 'rb').read()
assert hashlib.md5(base).hexdigest()[:8] == EXPECT_BASE, '回退点指纹不符'
assert b == base, '当前 CLI 真源 != 回退点，停手对账'

# 设计契约（星衡，主理人裁定）：
#  ① 家庭两级阶梯「去测家庭地基（27题·免费）」原补链 _famStartGate→chFamGo('gate')
#     撞「请先完成家人选择与知情确认」门禁后终止、无可达入口；而 27 题户主免费自测真实入口
#     = switchTab('quiz')+twSubSet(1)（探微「家庭地基评估」GATE_Q 27题，户主一人免费，
#     不采集他人信息）。裁定「直达27题户主免费自测」：包装 chFamGo，kind='gate' 时
#     设 __chRptQuizHideUntil 闸门 + chatHomeHide + switchTab('quiz') + twSubSet(1) + lift z13000 后 return，
#     不动 chFamConsentOk/showFamilyConsent/requireFamilyConsent 等他人测评知情确认门禁。
#  ② 档案中心「完善基础信息」fhHubBasic→showBasicInfoForm→requireFamilyConsent→_openBasicInfoForm→modal
#     生成 #dynModal z1500 被 authOverlay(9601)/chatHome(9000) 盖住→点后消失。
#  ③ 角色定义入口 openRoleIntentQuiz()「角色定位确认」弹窗 z1400 被 chatHome 盖住。
#     裁定「角色定义作为独立入口保留」：抬 #dynModal/.toast 至 z13000（高于 9000/9601，低于 100001/99999）
#     并设闸门抑制看门狗回显；零新色板/DOM、不动门禁与文案、不新增业务真值键。
BLOCK = (
 '<script id="chFamGateDirectFix">(function(){if(window.__chFamGateDirectFixDone)return;'
 'window.__chFamGateDirectFixDone=!0;'
 'function _lift(){try{var d=document.getElementById("dynModal");if(d)d.style.zIndex="13000"}catch(e){}'
 'try{var ts=document.querySelectorAll(".toast");for(var i=0;i<ts.length;i++)ts[i].style.zIndex="13000"}catch(e){}}'
 'function _gate(){window.__chRptQuizHideUntil=Date.now()+8000;'
 'try{window.chatHomeHide&&window.chatHomeHide()}catch(e){}'
 'try{window.switchTab&&window.switchTab("quiz")}catch(e){}'
 'try{window.twSubSet&&window.twSubSet(1)}catch(e){}'
 'setTimeout(_lift,60);setTimeout(_lift,220)}'
 'var _g=window.chFamGo;'
 'window.chFamGo=function(kind){if(String(kind)==="gate"){_gate();return !0}return _g?_g.apply(this,arguments):void 0};'
 'function _wrapLift(name){var o=window[name];if(typeof o==="function")window[name]=function(){'
 'var r=o.apply(this,arguments);_lift();setTimeout(_lift,60);setTimeout(_lift,220);return r}}'
 '_wrapLift("showBasicInfoForm");_wrapLift("showFamilyConsent");_wrapLift("openRoleIntentQuiz");'
 'var _fb=window.fhHubBasic;'
 'window.fhHubBasic=function(mid){window.__chRptQuizHideUntil=Date.now()+8000;'
 'var r=_fb?_fb.apply(this,arguments):void 0;_lift();setTimeout(_lift,120);setTimeout(_lift,400);return r};'
 '})();</script>'
).encode('utf-8')

assert b.count(b'chFamGateDirectFix') == 0, '已打过补丁'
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
