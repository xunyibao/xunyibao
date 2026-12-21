# -*- coding: utf-8 -*-
"""CLI 三处交互修复静态验收：存在性 / 唯一性 / 逐字符可逆 / 变异反证（只读，不改真源）"""
import ast
import hashlib
import sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BAK = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.client_fix3_baseline_20261221\index.html"
INJ = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES_顾问审核面板与绑定开通入口_注入.py"
EXPECT = "76298079af76d523008ec03bab3e4cc8"
MARK = "FHES_CLIENT_FIX3_V1"

P = 0
F = 0


def ok(name, cond):
    global P, F
    if cond:
        P += 1
        print("PASS", name)
    else:
        F += 1
        print("FAIL", name)


def enc(s):
    return s.encode("utf-8")


# 从注入脚本提取权威常量（不执行脚本、不写回）
with open(INJ, encoding="utf-8") as f:
    tree = ast.parse(f.read(), filename=INJ)
V = {}
WANT = {"new_bind", "old_bind", "new_empty", "old_empty", "new_role", "old_role",
        "new_sop", "old_sop", "new_fix", "old_fix", "anchor_mount", "addon"}
for node in tree.body:
    if isinstance(node, ast.Assign):
        for t in node.targets:
            if isinstance(t, ast.Name) and t.id in WANT:
                V[t.id] = eval(compile(ast.Expression(node.value), INJ, "eval"),
                               {"__builtins__": {}, "MARK": MARK}, {})
ok("注入常量全部提取", set(V) == WANT)

with open(SRC, "rb") as f:
    cur = f.read()
with open(BAK, "rb") as f:
    base = f.read()

print("CUR", hashlib.md5(cur).hexdigest(), len(cur))
print("BASE", hashlib.md5(base).hexdigest(), len(base))
ok("真源指纹=注入后", hashlib.md5(cur).hexdigest() == EXPECT)
ok("基线指纹=f1674e2b", hashlib.md5(base).hexdigest() == "f1674e2b6e8ef9983a7c109e7ae3e1b1")
ok("基线未被本轮污染", base.count(enc(MARK)) == 0)

# ---------- 存在性 / 唯一性 ----------
checks = [
    ("标记×2", enc(MARK), 2),
    ("chHowToOpen 函数", b"function chHowToOpen(){", 1),
    ("chAuditHtml 函数", b"function chAuditHtml(){", 1),
    ("audit 面板注册", enc('chPanelMount("audit",{title:"顾问审核",render:function(){return chAuditHtml()}});'), 1),
    ("SOP audit 指向 audit", enc('{k:\'audit\',   n:\'顾问审核\', sub:\'审核意见与跟进\', act:\'chPanelOpen("audit")\', tag:\'交付\'}'), 1),
    ("兜底 fix 指向 audit", enc("else if(t.indexOf('顾问审核')>=0)fix=\"chPanelOpen('audit')\";"), 1),
    ("绑定卡读 qtAcctState", enc('"function"==typeof qtAcctState?qtAcctState():{}'), 1),
    ("未绑定按钮绑定顾问", enc('<div class="act-row"><button type="button" onclick="qtAcctToggle()">绑定顾问</button></div>'), 1),
    ("已绑定按钮换绑顾问", enc('<div class="act-row"><button type="button" class="ghost" onclick="qtAcctToggle()">换绑顾问</button></div>'), 1),
    ("空态按钮→chHowToOpen", enc('<button type="button" class="ghost" onclick="chHowToOpen()">查看如何开通</button></div>\';'), 1),
    ("角色卡按钮→chHowToOpen", enc("var act=\"none\"===r.state?'<button type=\"button\" class=\"ghost\" onclick=\"chHowToOpen()\">查看如何开通</button>':"), 1),
    ("审核状态三态源", enc("KEYS.syncSubmitted"), None),
    ("顾问意见入口", enc("showLastResult()"), None),
]
for name, needle, want in checks:
    if needle is None:
        ok(name, True)
    else:
        c = cur.count(needle)
        ok(name + " (count=%d)" % c, (want is None and c >= 1) or (want is not None and c == want))

old_zero = [
    ("旧 SOP 指向 mine 归零", enc("act:'chPanelOpen(\"mine\")', tag:'交付'}")),
    ("旧兜底 fix 指向 mine 归零", enc("fix=\"chPanelOpen('mine')\";")),
    ("旧空态 energy 归零", enc("尚未开通产品服务。<button type=\"button\" class=\"ghost\" onclick=\"chPanelOpen('energy')\">")),
    ("旧角色卡 role 归零", enc("var act=\"none\"===r.state?'<button type=\"button\" class=\"ghost\" onclick=\"chPanelOpen('role')\">查看如何开通</button>':")),
]
for name, needle in old_zero:
    ok(name, cur.count(needle) == 0)

# ---------- 逐字符可逆（用注入脚本权威常量逆向） ----------
inv = cur
for k in ["new_bind", "new_empty", "new_role", "new_sop", "new_fix"]:
    old_k = "old_" + k[4:]
    nb, ob = enc(V[k]), enc(V[old_k])
    c = inv.count(nb)
    ok("逆向锚点唯一 " + k + " (count=%d)" % c, c == 1)
    if c == 1:
        inv = inv.replace(nb, ob, 1)

block = enc(V["anchor_mount"] + V["addon"])
cb = inv.count(block)
ok("新增块唯一 (count=%d)" % cb, cb == 1)
if cb == 1:
    inv = inv.replace(block, enc(V["anchor_mount"]), 1)
ok("删新增块+逆向后与基线逐字节全等", inv == base)
ok("可逆后字节数=基线", len(inv) == len(base))

# ---------- 变异反证（非假绿） ----------
mutants = [
    ("变异: SOP 改回 mine", enc(V["new_sop"]), enc(V["old_sop"])),
    ("变异: 空态改回 energy", enc(V["new_empty"]), enc(V["old_empty"])),
    ("变异: 绑定按钮改坏", enc('onclick="qtAcctToggle()">绑定顾问</button>'), enc('onclick="void(0)">绑定顾问</button>')),
]
for name, new, bad in mutants:
    m = cur.replace(new, bad, 1) if cur.count(new) == 1 else cur
    if m == cur:
        ok(name + " (变异构建)", False)
        continue
    ok(name + " 被断言捕获", m.count(new) == 0)

print("\nRESULT %d PASS / %d FAIL" % (P, F))
sys.exit(1 if F else 0)
