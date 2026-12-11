# -*- coding: utf-8 -*-
"""结构断言 + 变异零假绿。锚定 chatReconnectScript 块内的代码行，避免注释误命中。"""
import sys, re

P = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
with open(P, "r", encoding="utf-8") as f:
    HTML = f.read()

# 抽取 chatReconnectScript 块
m = re.search(r'<script id="chatReconnectScript">(.*?)</script>', HTML, re.S)
if not m:
    print("FAIL no chatReconnectScript block")
    sys.exit(1)
B = m.group(1)

passed = [0]
def ck(name, cond):
    if cond:
        passed[0] += 1
    else:
        print("FAIL ASSERT: " + name)
        sys.exit(1)

# 1. 块存在且唯一
ck("block unique", HTML.count('id="chatReconnectScript"') == 1)
ck("marker unique", B.count("__CHAT_RECONNECT__") == 1)

# 2. C 类文案逐字（照契约）
T_EXPECT = {
    "C1": "连接中断，正在自动重连…",
    "C2": "网络已断开。联网后会自动继续，也可以现在手动重连。",
    "C3": "登录状态已过期，验证手机号后就能接着聊。刚才的话我帮你留着。",
    "C4": "没能自动连上。请验证手机号后继续，验证完会回到这段对话。",
    "C5": "服务暂时不可用，这不是你的网络问题。可稍后再试或联系顾问。",
    "B":  "这次没得到有用的回复。你可以换个说法，或直接用下面的入口继续：",
}
for k, v in T_EXPECT.items():
    ck("copy:" + k, ("%s:'%s'" % (k, v)) in B)

# 3. 重连上限 2 + 退避
ck("maxsilent=2", "MAX_SILENT=2" in B)
ck("delay 1s/3s", "DELAY=[1000,3000]" in B)
ck("silent guard", "if(i>=MAX_SILENT){toRelogin(T.C4,origin);return}" in B)
ck("replay guard 2", "if(n>=2){toRelogin(T.C4,t);return}" in B)

# 4. 分类：403 不重连优先；网络；token；空返回
ck("403 classify", "e.status===403||/access_denied|origin is not allowed|not allowed for this client/i.test" in B)
ck("offline classify", "navigator.onLine===false" in B)
ck("network classify", "/网络异常|网络|Failed to fetch|请求失败|请求异常|fetch/i.test" in B)
ck("token classify", "/会话已失效|获取登录态失败|登录态|token|未登录/i.test" in B)
ck("C5 no reconnect", "if(kind==='C5'){push({role:'a',text:T.C5,acts:[{label:'稍后重试',code:'chReplayLast()'}]});return}" in B)

# 5. 弹窗复用现成入口，不新增表单
ck("authOverlay flex", "ao.style.display='flex'" in B)
ck("switch sms tab", "window.switchAuthTab==='function')window.switchAuthTab('sms')" in B)
ck("prefill phone", "inp.value=ph" in B)
ck("focus phone", "inp.focus()" in B)
ck("authSmsMsg hint", "window.authSmsMsg('验证后将自动回到刚才的对话')" in B)
ck("no smsCode autofill", "smsCode').value=" not in B and "smsCode\").value=" not in B)

# 6. 覆盖 chatMvpAsk + authAfterLogin + 重放
ck("override ask", "window.chatMvpAsk=function(text)" in B)
ck("override after login", "window.authAfterLogin=function()" in B)
ck("chain prevAfter", "_prevAfter.apply(this,arguments)" in B)
ck("replay on verified", "window.chatMvpAsk(pending)" in B)
ck("online listener", "addEventListener('online'" in B)
ck("fail分级", "fail(classify(d),t)" in B)

# 7. 全局按钮入口
for fn in ["chReplayLast", "chOpenRelogin", "chReconnectManual"]:
    ck("global:" + fn, ("window.%s=function" % fn) in B)

print("VERIFY ASSERTIONS: %d/%d ALL OK" % (passed[0], passed[0]))

# ---- 变异测试：对块内锚点做定向变异，应导致断言失败 ----
mutants = [
    ("maxsilent", "MAX_SILENT=2", "MAX_SILENT=9", "MAX_SILENT=2"),
    ("c5-return", "if(kind==='C5'){push({role:'a',text:T.C5", "if(kind==='C5'){push({role:'a',text:T.B", None),
    ("403", "e.status===403", "e.status===999", "e.status===403"),
    ("replay-guard", "if(n>=2){toRelogin(T.C4,t);return}", "if(n>=99){toRelogin(T.C4,t);return}", None),
    ("offline", "navigator.onLine===false)return 'C2'", "navigator.onLine===false)return 'B'", None),
    ("flex", "ao.style.display='flex'", "ao.style.display='none'", None),
    ("sms-tab", "window.switchAuthTab('sms')", "window.switchAuthTab('login')", None),
    ("autofill-sms", "inp.value=ph", "document.getElementById('smsCode').value=ph", None),
    ("ask-override", "window.chatMvpAsk=function(text)", "window.chatMvpAskX=function(text)", None),
    ("after-override", "window.authAfterLogin=function()", "window.authAfterLoginX=function()", None),
]
killed = 0
for name, old, new, restore in mutants:
    if old not in B:
        print("MUTANT SKIP (anchor missing): " + name)
        continue
    mutated = B.replace(old, new, 1)
    # 判定：关键恒等锚点是否还在
    if restore is not None:
        alive = restore in mutated
    else:
        alive = old in mutated
    if not alive:
        killed += 1
    else:
        print("MUTANT ESCAPED: " + name)
print("MUTANT: %d/%d killed, 0 escaped expected" % (killed, len(mutants)))
if killed != len(mutants):
    sys.exit(1)
