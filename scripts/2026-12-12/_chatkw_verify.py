# -*- coding: utf-8 -*-
"""chatKwScript 结构断言 verify + 变异零假绿 mutant（增强版：补全导航 + 最长优先 + 结构化分发）。"""
import hashlib, os, sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export"
P = os.path.join(SRC, "index.html")
with open(P, "rb") as f:
    text = f.read().decode("utf-8")

s = text.find('<script id="chatKwScript">')
e = text.find("</script>", s)
B = text[s:e+9] if s >= 0 and e > s else ""

nav_items = B.count("a:'")
checks = []
def ck(name, cond): checks.append((name, bool(cond)))

# --- verify 结构断言 ---
ck("块唯一", text.count('id="chatKwScript"') == 1)
ck("NAV>=38项", nav_items >= 38)
ck("最长优先排序", "NAV.slice().sort(function(a,b){return b.k.length-a.k.length})" in B)
ck("navMatch 用排序表", "for(var i=0;i<NAV_SORTED.length;i++)" in B)
# 症状词
ck("心累→S03", "{k:'心累',sid:'S03'}" in B)
ck("睡不着→S01", "{k:'睡不着',sid:'S01'}" in B)
# 7 tab 覆盖
for tab in ['dashboard','tanwei','wendao','weiyisheng','jiadao','products','l3wb']:
    ck("tab:"+tab, ("v:'%s'" % tab) in B)
# 面板类覆盖
for panel in ['reports','services','family','meeting','checkin','mine']:
    ck("panel:"+panel, ("v:'%s'" % panel) in B)
ck("能量站→products", "{k:'能量站',label:'能量站',a:'tab',v:'products'}" in B)
# 关键长词优先项
ck("我的报告→panel reports", "{k:'我的报告',label:'我的报告',a:'panel',v:'reports'}" in B)
ck("家庭会议→panel meeting", "{k:'家庭会议',label:'家庭会议',a:'panel',v:'meeting'}" in B)
ck("快测→test", "{k:'快查',label:'快查·34项',a:'test',v:''}" in B)
# 结构化分发四类
ck("分发 tab", "nav.a==='tab'&&typeof window.chatHomeGo==='function'" in B)
ck("分发 panel", "nav.a==='panel'&&typeof window.chPanelOpen==='function'" in B)
ck("分发 scene", "nav.a==='scene'&&typeof window.chv3Scene==='function'" in B)
ck("分发 test", "nav.a==='test'&&typeof window.chatHomeTest==='function'" in B)
ck("无动态执行", "new Function" not in B and "eval(" not in B)
# 就地反馈 + 兜底
ck("就地反馈sys", "正在为你打开【'+nav.label+'】" in B)
ck("覆盖 chatMvpAsk", "window.chatMvpAsk=function(text)" in B)
ck("覆盖 chv3Ask", "window.chv3Ask=function()" in B)
ck("链式回落", "_prevAsk.apply(this,arguments)" in B)
ck("兜底文案", "我还在学你这句话" in B)
ck("兜底按钮", "chatHomeGo('tanwei')" in B and "chatHomeGo('dashboard')" in B)
ck("标记对象", "window.__CHAT_KW_FIX__={nav:NAV.length,kw:KW.length,fallback:true}" in B)
ck("footer", text.rstrip().endswith("</html>"))

fails = [n for n, ok in checks if not ok]
print("VERIFY %d/%d %s" % (sum(ok for _, ok in checks), len(checks), "ALL OK" if not fails else "FAIL:"+str(fails)))
if fails: sys.exit(1)

# --- mutant 变异零假绿 ---
def sem(vb):
    return [
        "{k:'心累',sid:'S03'}" in vb,
        "NAV.slice().sort(function(a,b){return b.k.length-a.k.length})" in vb,
        "{k:'我的报告',label:'我的报告',a:'panel',v:'reports'}" in vb,
        "nav.a==='panel'&&typeof window.chPanelOpen==='function'" in vb,
        "nav.a==='test'&&typeof window.chatHomeTest==='function'" in vb,
        "window.chatMvpAsk=function(text)" in vb,
        "我还在学你这句话" in vb,
        "_prevAsk.apply" in vb,
        "new Function" not in vb and "eval(" not in vb,
    ]

mutants = [
    ("删心累词", B.replace("{k:'心累',sid:'S03'},", "")),
    ("删最长排序", B.replace("NAV.slice().sort(function(a,b){return b.k.length-a.k.length})", "NAV")),
    ("改我的报告为tab", B.replace("{k:'我的报告',label:'我的报告',a:'panel',v:'reports'}", "{k:'我的报告',label:'报告',a:'tab',v:'dashboard'}")),
    ("删panel分发", B.replace("nav.a==='panel'&&typeof window.chPanelOpen==='function'", "false")),
    ("删test分发", B.replace("nav.a==='test'&&typeof window.chatHomeTest==='function'", "false")),
    ("改兜底为原文案", B.replace("我还在学你这句话，换个说法会更准", "暂无内容，换个说法再聊")),
    ("删链式", B.replace("if(_prevAsk){try{return _prevAsk.apply(this,arguments)}catch(e){}}", "")),
    ("注入eval", B.replace("try{if(typeof window.chatMvpRender==='function')window.chatMvpRender()}catch(e){}", "try{eval('1')}catch(e){}")),
    ("删chatMvpAsk覆盖", B.replace("window.chatMvpAsk=function(text){", "window.chatMvpAskX=function(text){")),
]
esc = 0
for name, vb in mutants:
    if all(sem(vb)):
        print("MUTANT ESCAPE(假绿): %s" % name); esc += 1
    else:
        print("MUTANT killed: %s" % name)
print("MUTANT %d/%d killed, %d escaped" % (len(mutants)-esc, len(mutants), esc))
if esc: sys.exit(1)
print("ALL OK")
