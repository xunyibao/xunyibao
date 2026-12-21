# -*- coding: utf-8 -*-
"""角标同步器停摆修复 · 静态/可逆/变异验收。
从注入脚本 AST 提取常量做逆向，消除手写误差。
"""
import io, ast, hashlib, sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.badge_sync_persist_baseline_20261221\index.html"
INJ = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES_角标同步器停摆修复_注入.py"
EXPECT = "18e4767f1017205acf1a974bdde4e609"

P = F = 0


def ok(name, cond):
    global P, F
    if cond:
        P += 1
        print("  PASS", name)
    else:
        F += 1
        print("  FAIL", name)


def md5(b):
    return hashlib.md5(b).hexdigest()


# 从注入脚本提取常量（按顺序 eval，NEW 拼接依赖 MARK）
tree = ast.parse(io.open(INJ, encoding="utf-8").read())
env = {"__builtins__": {}}
V = {}
for node in tree.body:
    if isinstance(node, ast.Assign):
        for t in node.targets:
            if isinstance(t, ast.Name) and t.id in ("OLD", "NEW", "MARK", "BASE_MD5"):
                val = eval(compile(ast.Expression(node.value), INJ, "eval"), env, {})
                env[t.id] = val
                V[t.id] = val
OLD, NEW, MARK = V["OLD"], V["NEW"], V["MARK"]

cur_b = open(SRC, "rb").read()
base_b = open(BASE, "rb").read()
cur = cur_b.decode("utf-8")
base = base_b.decode("utf-8")

print("=== 静态锚点 ===")
ok("当前 md5 = 期望", md5(cur_b) == EXPECT)
ok("基线 md5 未变", md5(base_b) == "3fc106cdaace5763138f9b80819be383")
ok("新标记 x1", cur.count(MARK) == 1)
ok("旧 tick 锚点消失", OLD not in cur)
ok("新 tick 锚点存在", NEW in cur)
ok("幂等 guard 仍 x2", cur.count("/*FHES_MOBILE_JITTER_FIX_V1*/") == 2)
ok("目标 60 次上限移除(tries>60 3->2)", base.count("tries>60") == 3 and cur.count("tries>60") == 2)
ok("同步器 setInterval(tick,150) 保留(标记后紧邻)", NEW + "\r\n  tick();var t=setInterval(tick,150);" in cur)
ok("其余两处 tries>60 未动", cur.count("if(++tries>60)clearInterval(t)") == 1 and cur.count("if(tries>60)clearInterval(t)},150);") == 1)

print("=== 可逆性 ===")
rev = cur.replace(NEW, OLD, 1)
ok("逆向逐字符还原 = 基线 md5", md5(rev.encode("utf-8")) == md5(base_b))
ok("逆向后标记消失", MARK not in rev)
ok("逆向后 tries>60 恢复 3", rev.count("tries>60") == 3)

print("=== 行尾保真 ===")
ok("CRLF 数不变", base_b.count(b"\r\n") == cur_b.count(b"\r\n"))
ok("字节差 = -7", len(cur_b) - len(base_b) == -7)

print("=== 变异反证（证明断言非假绿）===")
# 变异1：把标记改一个字符，'新标记 x1' 应捕获
mut1 = cur.replace(MARK, MARK[:-1] + "X", 1)
ok("变异1 篡改标记被捕获", mut1.count(MARK) == 0)
# 变异2：删掉一个幂等 guard，'guard x2' 应捕获
mut2 = cur.replace("/*FHES_MOBILE_JITTER_FIX_V1*/", "", 1)
ok("变异2 删 guard 被捕获", mut2.count("/*FHES_MOBILE_JITTER_FIX_V1*/") == 1)
# 变异3：把新 tick 还原成旧 tick，'旧锚点消失' 应捕获
mut3 = cur.replace(NEW, OLD, 1)
ok("变异3 还原旧上限被捕获", OLD in mut3)

print("\nRESULT  PASS=%d  FAIL=%d" % (P, F))
sys.exit(1 if F else 0)
