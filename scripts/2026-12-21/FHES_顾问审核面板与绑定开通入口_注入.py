# -*- coding: utf-8 -*-
"""FHES 顾问审核面板 + 绑定按钮 + 如何开通说明 —— bytes 层精确注入。
基线 f1674e2b / 2418427B；每处锚点必须恰好命中 1 次，否则整批不写回。
"""
import hashlib
import os
import sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BAK = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.client_fix3_baseline_20261221\index.html"
MARK = "FHES_CLIENT_FIX3_V1"


def md5(b):
    return hashlib.md5(b).hexdigest()


def enc(s):
    return s.encode("utf-8")


with open(SRC, "rb") as f:
    raw = f.read()
with open(BAK, "rb") as f:
    base = f.read()

print("SRC", md5(raw), len(raw))
if md5(raw) != "f1674e2b6e8ef9983a7c109e7ae3e1b1":
    sys.exit("ABORT: 真源指纹不是基线 f1674e2b，先对账，不改码")
if raw != base:
    sys.exit("ABORT: 真源与回退点不一致，先对账，不改码")

# ---------- 改动 B：chSvcBindCard ----------
old_bind = '''function chSvcBindCard(){var bound="",code="";try{var u=curUser()||{};code=u.boundCode||"",bound=u.boundId||""}catch(e){}return bound||code?'<div class="chSvcCard"><div class="hd"><span class="nm">绑定顾问</span><span class="badge act">● 已绑定</span></div><div class="meta">顾问：'+chSvcEsc(bound||"已绑定")+(code?" · 邀请码 "+chSvcEsc(code):"")+"</div></div>":'<div class="chSvcCard"><div class="hd"><span class="nm">绑定顾问</span><span class="badge none">◌ 未绑定</span></div><div class="meta">使用邀请码绑定顾问后可获得专属陪跑</div></div>'}'''
new_bind = '''function chSvcBindCard(){var bound="",code="";try{var a=("function"==typeof qtAcctState?qtAcctState():{})||{},u=curUser()||{};code=a.boundCode||u.boundCode||"",bound=a.boundId||u.boundId||""}catch(e){}return bound||code?'<div class="chSvcCard"><div class="hd"><span class="nm">绑定顾问</span><span class="badge act">● 已绑定</span></div><div class="meta">顾问：'+chSvcEsc(bound||"已绑定")+(code?" · 邀请码 "+chSvcEsc(code):"")+'</div><div class="act-row"><button type="button" class="ghost" onclick="qtAcctToggle()">换绑顾问</button></div></div>':'<div class="chSvcCard"><div class="hd"><span class="nm">绑定顾问</span><span class="badge none">◌ 未绑定</span></div><div class="meta">使用邀请码绑定顾问后可获得专属陪跑</div><div class="act-row"><button type="button" onclick="qtAcctToggle()">绑定顾问</button></div></div>'}'''

# ---------- 改动 C2：空态按钮 ----------
old_empty = '''else h+='<div class="chSvcEmpty">尚未开通产品服务。<button type="button" class="ghost" onclick="chPanelOpen(\\'energy\\')">查看如何开通</button></div>';'''
new_empty = '''else h+='<div class="chSvcEmpty">尚未开通产品服务。<button type="button" class="ghost" onclick="chHowToOpen()">查看如何开通</button></div>';'''

# ---------- 改动 C3：角色卡按钮 ----------
old_role = '''var act="none"===r.state?'<button type="button" class="ghost" onclick="chPanelOpen(\\'role\\')">查看如何开通</button>':'''
new_role = '''var act="none"===r.state?'<button type="button" class="ghost" onclick="chHowToOpen()">查看如何开通</button>':'''

# ---------- 改动 A2：SOP audit ----------
old_sop = '''{k:'audit',   n:'顾问审核', sub:'审核意见与跟进', act:'chPanelOpen("mine")', tag:'交付'}'''
new_sop = '''{k:'audit',   n:'顾问审核', sub:'审核意见与跟进', act:'chPanelOpen("audit")', tag:'交付'}'''

# ---------- 改动 A3：fixButtons 兜底 ----------
old_fix = '''else if(t.indexOf('顾问审核')>=0)fix="chPanelOpen('mine')";'''
new_fix = '''else if(t.indexOf('顾问审核')>=0)fix="chPanelOpen('audit')";'''

# ---------- 改动 A1+C1：新函数 + audit 面板注册 ----------
anchor_mount = '''chPanelMount("services",{title:"我的服务",render:function(){return chServicesHtml()}});'''
addon = r'''function chHowToOpen(){try{var h='<div style="font-size:17px;font-weight:700;color:#165641;margin-bottom:12px">如何开通服务</div>';h+='<div style="font-size:13px;color:#334155;line-height:1.9">1. 在能量站轻览方案，向顾问确认适配与交付内容（本页不展示价格、不承诺效果）。<br>2. 按顾问指引完成外部收款（微信 / 对公 / 渠道代收）。<br>3. 凭订单号 / 手机号 / 产品码任意两项，在完整视图「购买激活」处核验开通。<br>4. 开通后到「我的服务」查看权益、剩余次数与到期状态。</div>';h+='<div style="margin-top:14px;display:flex;gap:8px"><button class="mini-btn" style="background:#165641;color:#fff;border:none" onclick="closeModal();switchTab(\'products\');setTimeout(function(){try{var el=document.getElementById(\'actPurchaseCard\');el&&el.scrollIntoView({block:\'center\'})}catch(e){}},60)">去核销产品码</button><button class="mini-btn" style="background:#fff;color:#64748B;border:1px solid var(--border)" onclick="closeModal()">我知道了</button></div>';h+='<div style="font-size:12px;color:#64748B;margin-top:12px;line-height:1.7">本平台采用外部收款 + 产品码核销，不在此处收款。服务内容以顾问沟通为准；非诊断、非医疗建议，仅供自我观察与沟通参考。</div><div style="font-size:11px;color:#94A3B8;margin-top:6px">''' + MARK + r'''</div>';return modal(h)}catch(e){return ''}}
function chAuditHtml(){var h='';void("''' + MARK + r'''");try{var sub=load(KEYS.syncSubmitted),op=load(KEYS.syncOpinion),pub=load(KEYS.syncPublished),st='';if(pub)st='<span style="color:#165641;font-weight:600">顾问已发布审核意见 ✓</span>';else if(sub)st='<span style="color:#165641">已提交，等待顾问审核</span><div style="font-size:12px;color:#64748B;margin-top:4px">提交时间：'+new Date(sub.time).toLocaleString()+'</div>';else st='<span style="color:#64748B">尚未提交自查给顾问。完成健康自查后可提交审核。</span>';h+='<div class="chSvcCard"><div class="hd"><span class="nm">审核状态</span><span class="badge '+(pub?'act':sub?'soon':'none')+'">'+(pub?'● 已反馈':sub?'◐ 审核中':'◌ 未提交')+'</span></div><div class="meta">'+st+'</div><div class="act-row"><button type="button" onclick="chPanelClose();setTimeout(function(){try{switchTab(\'quiz\');showLastResult()}catch(e){}},0)">查看顾问意见</button><button type="button" class="ghost" onclick="openMineBooks()">我的预约</button><button type="button" class="ghost" onclick="openArchivesModal()">历史存档</button></div></div>'}catch(e){h+='<div class="chSvcCard"><div class="hd"><span class="nm">审核状态</span></div><div class="meta">暂无可读取的审核状态，请稍后再试。</div></div>'}try{h+=chSvcBindCard()}catch(e){}return h||'<div class="chPanelEmpty">「顾问审核」内容准备中…</div>'}
"function"==typeof chPanelMount&&chPanelMount("audit",{title:"顾问审核",render:function(){return chAuditHtml()}});
'''

pairs = [
    ("B/chSvcBindCard", old_bind, new_bind),
    ("C2/空态按钮", old_empty, new_empty),
    ("C3/角色卡按钮", old_role, new_role),
    ("A2/SOP audit", old_sop, new_sop),
    ("A3/fixButtons", old_fix, new_fix),
]

work = raw
for name, old, new in pairs:
    ob, nb = enc(old), enc(new)
    c = work.count(ob)
    print("ANCHOR", name, "count", c)
    if c != 1:
        sys.exit("ABORT: 锚点 %s 命中 %d 次（应为 1）" % (name, c))
    work = work.replace(ob, nb, 1)

ab = enc(anchor_mount)
ac = work.count(ab)
print("ANCHOR A1/面板注册点", "count", ac)
if ac != 1:
    sys.exit("ABORT: 面板注册锚点命中 %d 次（应为 1）" % ac)
work = work.replace(ab, ab + enc(addon), 1)

# 标记：新增函数+注册 共 3 处 MARK（chHowToOpen 内 1 + 面板注册前后由 addon 决定）
mark_count = work.count(enc(MARK))
print("MARK count", mark_count)
if mark_count < 1:
    sys.exit("ABORT: 标记数不足 1")

print("AFTER", md5(work), len(work), "DELTA", len(work) - len(raw))
with open(SRC, "wb") as f:
    f.write(work)
print("WRITTEN", SRC)
