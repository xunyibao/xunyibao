# -*- coding: utf-8 -*-
"""chatMvpFix 验证：结构断言 + 块内精确变异零假绿"""
import re, sys

P = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE = open(P, "rb").read().decode("utf-8")

def extract(doc):
    m = re.search(r'<script id="chatMvpFixScript">(.*?)</script>', doc, re.S)
    return m.group(1) if m else None

def verify(doc, prefix=""):
    f = []
    def c(cond, msg):
        if not cond: f.append(prefix + msg)
    c(doc.count('id="chatMvpFixScript"') == 1, "fix块不唯一")
    c("h+='</body></html>';" in doc, "footer guard缺失")
    J = extract(doc)
    c(J is not None, "JS块缺失")
    if not J: return f
    # 修复1
    c("window.chv3Ask=function" in J, "chv3Ask覆盖缺失")
    c("chFnlOpen(sid);opened=true" in J, "关键词直开漏斗缺失")
    c("_prevAsk.apply" in J, "ask链式回落缺失")
    c("window.chatMvpAsk(txt)" in J, "未命中就地对话缺失")
    c("chFnlMatch(txt)" in J, "关键词判据缺失")
    # 修复2a
    c("window.chatMvpActsOf=function" in J, "actsOf覆盖缺失")
    c("indexOf('测评')" in J, "测评文案判重缺失")
    c("out[i].label+'（测评）'" in J, "测评文案追加缺失")
    c("_prevActs(t)" in J, "acts链式回落缺失")
    # 修复2b
    c("window.chatHomeGo=function" in J, "chatHomeGo覆盖缺失")
    c("sessionStorage.getItem(KEY)" in J, "就地反馈读缺失")
    c("sessionStorage.setItem(KEY,JSON.stringify(arr.slice(-20)))" in J, "就地反馈写缺失")
    c("role:'sys',text:'已为你打开" in J, "系统反馈消息缺失")
    c("window.chatMvpRender()" in J, "就地渲染缺失")
    c("点右下角「返回对话」" in J, "返回提示文案缺失")
    c("showToast('正在进入测评" in J, "跳转toast缺失")
    c("_prevGo.apply" in J, "go链式回落缺失")
    c("switchTab(tab)" in J, "跳转兜底缺失")
    c("__CHAT_MVP_FIX__" in J, "验证钩子缺失")
    return f

base_fail = verify(BASE)
print("BASE FAIL count:", len(base_fail))
for x in base_fail: print("  FAIL:", x)

# (名称, 变异anchor, 替换, 作用域[J块/DOC], 变异后必须消失的断言串)
MUTANTS = [
    ("改关键词直开为旧调法", "chFnlOpen(sid);opened=true", "void 0", "J", "chFnlOpen(sid);opened=true"),
    ("删ask链式回落", "_prevAsk.apply(this,arguments)", "void 0", "J", "_prevAsk.apply"),
    ("删未命中就地对话", "window.chatMvpAsk(txt)", "void 0", "J", "window.chatMvpAsk(txt)"),
    ("删测评文案追加", "out[i].label+'（测评）'", "out[i].label", "J", "out[i].label+'（测评）'"),
    ("删acts链式回落", "_prevActs(t)", "null", "J", "_prevActs(t)"),
    ("删就地反馈写", "sessionStorage.setItem(KEY,JSON.stringify(arr.slice(-20)))", "void 0", "J", "sessionStorage.setItem(KEY,JSON.stringify(arr.slice(-20)))"),
    ("删系统反馈消息", "role:'sys',text:'已为你打开", "role:'x',text:'", "J", "role:'sys',text:'已为你打开"),
    ("删就地渲染", "window.chatMvpRender()", "void 0", "J", "window.chatMvpRender()"),
    ("删返回提示文案", "点右下角「返回对话」", "返回对话", "J", "点右下角「返回对话」"),
    ("删跳转toast", "showToast('正在进入测评", "showToast('", "J", "showToast('正在进入测评"),
    ("删go链式回落", "_prevGo.apply(this,arguments)", "void 0", "J", "_prevGo.apply"),
    ("删跳转兜底", "switchTab(tab)", "void 0", "J", "switchTab(tab)"),
    ("破坏footer guard", "h+='</body></html>';", "h+='';", "DOC", None),
]

def mutate(doc, old, new, where):
    if where == "DOC":
        return doc.replace(old, new)  # 全量
    j = extract(doc)
    assert old in j, "anchor missing: " + old[:40]
    nj = j.replace(old, new)          # 块内全量替换
    return doc.replace(j, nj, 1)

escaped = 0
for name, old, new, where, must_gone in MUTANTS:
    m = mutate(BASE, old, new, where)
    if must_gone and must_gone in extract(m):
        print("  ANCHOR STILL PRESENT (bad mutant):", name)
    f = verify(m, "[M:"+name+"] ")
    if not f:
        escaped += 1
        print("  ESCAPED mutant:", name)

print("MUTANT: %d/%d captured, %d escaped" % (len(MUTANTS)-escaped, len(MUTANTS), escaped))
sys.exit(1 if base_fail or escaped else 0)
