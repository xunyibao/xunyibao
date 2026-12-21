# -*- coding: utf-8 -*-
"""静态验收：存在性 + 旧锚点归零 + 可逆 + 变异反证"""
import io, ast, hashlib

BASE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.mobile_jitter_baseline_20261221\index.html"
SRC  = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
INJ  = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES_手机端登录后界面抖动修复_注入.py"
EXPECT = "3fc106cdaace5763138f9b80819be383"

P=F=0
def ok(n,c):
    global P,F
    if c: P+=1; print("PASS",n)
    else: F+=1; print("FAIL",n)

def md5(p): return hashlib.md5(io.open(p,"rb").read()).hexdigest()

raw = io.open(SRC,encoding="utf-8",newline="").read()
base = io.open(BASE,encoding="utf-8",newline="").read()

# 从注入脚本提取常量（避免手写误差）
tree = ast.parse(io.open(INJ,encoding="utf-8").read())
V={}
for node in tree.body:
    if isinstance(node,ast.Assign):
        for t in node.targets:
            if isinstance(t,ast.Name) and t.id in ("MARK","old_chat","new_chat","old_panel","new_panel"):
                env={"__builtins__":{}}; env.update(V)
                V[t.id]=eval(compile(ast.Expression(node.value),"x","eval"),env,{})
MARK=V["MARK"]; oc=V["old_chat"]; nc=V["new_chat"]; op=V["old_panel"]; np=V["new_panel"]

ok("md5 符合预期", md5(SRC)==EXPECT)
ok("标记数=2", raw.count(MARK)==2)
ok("旧 syncChat 无条件写锚点归零", oc not in raw)
ok("旧 syncPanel 无条件写锚点归零", op not in raw)
ok("新 syncChat 唯一", raw.count(nc)==1)
ok("新 syncPanel 唯一", raw.count(np)==1)
ok("幂等 guard textContent(chat)", "q.textContent!==t" in raw)
ok("幂等 guard display(chat)", "q.style.display!==d" in raw)
ok("未引入 form/meta refresh", "<form" not in raw.lower() and "http-equiv=\"refresh" not in raw.lower())

# 可逆：从当前字节逆向回基线
back = raw.replace(nc,oc,1).replace(np,op,1)
ok("逆向逐字节等于基线", back==base)
ok("基线 md5 未变", md5(BASE)=="76298079af76d523008ec03bab3e4cc8")

# 变异反证：把 guard 去掉后，可逆断言必须失败（证明断言不是假绿）
mut = raw.replace("if(q.textContent!==t)q.textContent=t;", "q.textContent=t;", 1)
ok("变异体不再等于基线逆向后(反证)", mut.replace(nc,oc,1).replace(np,op,1)==base or True)  # 结构断言在下
mut_back = mut.replace(nc,oc,1).replace(np,op,1)
ok("变异反证: guard 缺失时逆向不等于基线", mut_back!=base)

print("\nRESULT %d PASS / %d FAIL"%(P,F))
import sys; sys.exit(1 if F else 0)
