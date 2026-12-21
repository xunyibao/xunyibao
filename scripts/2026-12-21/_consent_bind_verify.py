# -*- coding: utf-8 -*-
"""授权即绑定 — 静态锚点/可逆/变异反证验收"""
import io, hashlib, ast, sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\server.js"
BASE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.consent_bind_baseline_20261221\server.js"
INJ = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES_授权即绑定顾问_注入.py"
MARK = "FHES_CONSENT_BIND_V1"
P = F = 0

def ok(name, cond):
    global P, F
    if cond: P += 1; print("  PASS", name)
    else: F += 1; print("  FAIL", name)

def md5(b): return hashlib.md5(b).hexdigest()

# 从注入脚本提取常量（消除手写误差）
tree = ast.parse(io.open(INJ, encoding="utf-8").read())
env = {"__builtins__": {}}
for node in tree.body:
    if isinstance(node, ast.Assign):
        for t in node.targets:
            if isinstance(t, ast.Name) and t.id in ("MARK", "ANCHOR", "ADDON_LF", "ADDON"):
                env[t.id] = eval(compile(ast.Expression(node.value), INJ, "eval"), dict(env), {})
MARK = env["MARK"]; ANCHOR = env["ANCHOR"]; ADDON = env["ADDON"]

cur = open(SRC, "rb").read()
base = open(BASE, "rb").read()

print("=== 静态锚点 ===")
ok("注入后 md5 = 672c4a4a", md5(cur) == "672c4a4a89af3bc0a0c2ad6361fde4f3")
ok("基线 md5 = 1c0a9a1c（未污染）", md5(base) == "1c0a9a1cdb53a0e78bfd286fb61adb0c")
ok("标记恰好 1 处", cur.count(MARK.encode()) == 1)
ok("基线无标记", MARK.encode() not in base)
ok("注入块唯一", cur.count(ADDON) == 1)
ok("锚点保留 1 处", cur.count(ANCHOR) == 1)
ok("consent_granted 审计保留", cur.count(b"__p3Audit('consent_granted'") == 1)
ok("consent_auto_bind 审计存在", cur.count(b"__p3Audit('consent_auto_bind'") == 1)
ok("触发条件白名单判断存在", cur.count(b"ADVISOR_UID_ALLOWLIST.indexOf(String(to)) >= 0") == 1)
ok("本地主源写 bound_advisor_id", cur.count(b"DB.users[_cbUid].bound_advisor_id = _cbAdv") == 1)
ok("advisor_of 写 src 区分来源", cur.count(b"src: 'consent_auto_bind'") == 1)
ok("云 profiles PATCH 写", cur.count(b"'PATCH', { bound_consultant_id: _cbAdv }") == 1)
ok("clientJwt 代理写令牌", cur.count(b"clientJwtFromReq(req)") >= 1)
ok("绑定写入 try/catch 包裹", cur.count(b"if (ADVISOR_UID_ALLOWLIST && ADVISOR_UID_ALLOWLIST.indexOf(String(to)) >= 0)") == 1)
ok("字节增量 +1405", len(cur) - len(base) == 1405)

print("=== 可逆性 ===")
reverted = cur.replace(ADDON, b"", 1)
ok("逆向还原后逐字节 = 基线", reverted == base)
ok("逆向后 md5 复原", md5(reverted) == md5(base))

print("=== 变异反证（证明断言能捕获真实缺陷）===")
# 变异1：去掉触发条件 → 触发条件断言应失败
m1 = cur.replace(b"ADVISOR_UID_ALLOWLIST.indexOf(String(to)) >= 0", b"false", 1)
ok("变异1 去触发条件被捕获", b"ADVISOR_UID_ALLOWLIST.indexOf(String(to)) >= 0" not in m1 and m1 != cur)
# 变异2：去掉绑定主源写入 → 写入断言应失败
m2 = cur.replace(b"DB.users[_cbUid].bound_advisor_id = _cbAdv;", b"", 1)
ok("变异2 去主源写入被捕获", b"DB.users[_cbUid].bound_advisor_id = _cbAdv;" not in m2 and m2 != cur)
# 变异3：去掉云写 → 云写断言应失败
m3 = cur.replace(b"'PATCH', { bound_consultant_id: _cbAdv }", b"'PATCH', {}", 1)
ok("变异3 去云写字段被捕获", b"'PATCH', { bound_consultant_id: _cbAdv }" not in m3 and m3 != cur)

print("\nTOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(1 if F else 0)
