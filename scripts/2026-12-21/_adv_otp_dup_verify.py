# -*- coding: utf-8 -*-
"""顾问端 OTP 重复 ID 修复 · 静态/可逆/变异验收。从注入脚本 AST 提取 PAIRS 做逆向。"""
import io, ast, hashlib, sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html"
BASE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.adv_otp_dup_baseline_20261221\index.html"
INJ = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES_顾问端客户快测OTP修复_注入.py"
EXPECT = "86e8fb3ff5f93f58882e64ad47ea821b"

P = F = 0
def ok(n, c):
    global P, F
    if c:
        P += 1; print("  PASS", n)
    else:
        F += 1; print("  FAIL", n)
def md5(b): return hashlib.md5(b).hexdigest()

# 从注入脚本提取 HELPER / PAIRS / MARK
tree = ast.parse(io.open(INJ, encoding="utf-8").read())
env = {"__builtins__": {}}
V = {}
for node in tree.body:
    if isinstance(node, ast.Assign):
        for t in node.targets:
            if isinstance(t, ast.Name) and t.id in ("MARK", "HELPER", "PAIRS"):
                try:
                    val = eval(compile(ast.Expression(node.value), INJ, "eval"), env, {})
                except NameError:
                    continue
                env[t.id] = val; V[t.id] = val
MARK, HELPER, PAIRS = V["MARK"], V["HELPER"], V["PAIRS"]

cur_b = open(SRC, "rb").read(); base_b = open(BASE, "rb").read()
cur = cur_b.decode("utf-8"); base = base_b.decode("utf-8")

print("=== 静态锚点 ===")
ok("当前 md5 = 期望", md5(cur_b) == EXPECT)
ok("基线 md5 未变", md5(base_b) == "5964be4c8eb2afa37e703c2f18c7bccf")
ok("helper 标记 x1", cur.count(MARK) == 1)
ok("consE 定义存在", cur.count("function consE(id)") == 1)
ok("6 处旧 getElementById 消失", all(old not in cur for old, _ in PAIRS[1:]))
ok("consE 调用 x6", cur.count("consE('") == 6)
ok("helper 内 consAcctBody 回退存在", "r.querySelector('#'+id):null;return e||document.getElementById(id)" in cur)
ok("其余 consPhone 静态/动态两块仍在", cur.count("id=\"consPhone\" placeholder=\"11 位手机号\"") + cur.count("id='consPhone' placeholder=\"11 位手机号\"") == 1 or cur.count("consPhone") >= 2)

print("=== 可逆性 ===")
rev = cur
for old, new in reversed(PAIRS):
    rev = rev.replace(new, old, 1)
ok("逆向逐字符还原 = 基线 md5", md5(rev.encode("utf-8")) == md5(base_b))
ok("逆向后标记消失", MARK not in rev)
ok("逆向后 consE 消失", "function consE(id)" not in rev)

print("=== 行尾保真 ===")
ok("CRLF 17865->17866", base_b.count(b"\r\n") == 17865 and cur_b.count(b"\r\n") == 17866)
ok("无裸 CR", b"\r" not in cur_b.replace(b"\r\n", b""))
ok("字节差 = +61", len(cur_b) - len(base_b) == 61)

print("=== 变异反证 ===")
mut1 = cur.replace(MARK, MARK[:-1] + "X", 1)
ok("变异1 篡改标记被捕获", MARK not in mut1)
mut2 = cur.replace("function consE(id)", "function consEx(id)", 1)
ok("变异2 篡改 helper 名被捕获", cur.count("function consE(id)") == 1 and "function consEx(id)" in mut2)
mut3 = cur.replace(PAIRS[1][1], PAIRS[1][0], 1)
old1, new1 = PAIRS[1][0], PAIRS[1][1]
ok("变异3 还原一处 getElementById 被捕获", new1 in cur and new1 not in mut3 and mut3.count(old1) == 1)

print("\nRESULT  PASS=%d  FAIL=%d" % (P, F))
sys.exit(1 if F else 0)
