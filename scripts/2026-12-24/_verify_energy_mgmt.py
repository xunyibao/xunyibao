# -*- coding: utf-8 -*-
"""创业者工作台调整 契约/语法/行尾/红线/逆重放 全量验证"""
import hashlib, re, subprocess, sys

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.energy_baseline_20261224/cli_index.html"
JS = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_energy_block.js"
P = F = 0
def ok(c, m):
    global P, F
    if c: P += 1; print("PASS", m)
    else: F += 1; print("FAIL", m)

out = open(CLI, "rb").read(); base = open(BASE, "rb").read()
s = out.decode("utf-8"); b = base.decode("utf-8")
cur = hashlib.md5(out).hexdigest()[:8]
ok(cur == "8f0ad751", "当前指纹 %s" % cur)
def tail(x):
    c = x.count("\r\n"); l = x.count("\n"); cr = x.count("\r"); return (c, l-c, cr-c)
ok(tail(s) == tail(b) == (6301, 63, 96), "行尾零漂移 %s" % (tail(s),))
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
ok(s.count(DISC) == b.count(DISC) + 1, "免责尾句 %d→%d (+1)" % (b.count(DISC), s.count(DISC)))
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢","深睡减少","下降50%","有效10倍"]
for w in BAD:
    ok(s.count(w) <= b.count(w), "禁用词/机制词零增 %s (%d→%d)" % (w, b.count(w), s.count(w)))

# 脚本块语法
blocks = re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>", s, re.I)
errs = []
for i, blk in enumerate(blocks):
    code = blk.strip()
    if not code: continue
    r = subprocess.run(["node", "--check"], input=code.encode("utf-8"), capture_output=True)
    if r.returncode != 0: errs.append((i, r.stderr.decode("utf-8","replace")[:400]))
ok(len(errs) == 0, "%d script 块语法0错 %s" % (len(blocks), errs[:2]))

# 追加块契约
m = re.search(r'<script id="fhesEnergyMgmtBlock">([\s\S]*?)</script>', s)
ok(bool(m), "独立追加块 fhesEnergyMgmtBlock 在链")
eb = m.group(1) if m else ""
js_src = open(JS, encoding="utf-8").read()
ok(" ".join(js_src.splitlines()) == eb, "新增块逐字等于源文件")
for kw in ['id="l3dHumanQuad" open>', 'id="l3dEnergy" open>', 'id="fhesEnergyBody"',
           'window.fhesEnergyAct', 'window.renderL3WorkbenchTab=function',
           'fhes_energy_mgmt_', 'FE_DISCLAIM', 'FE_BATT', 'FE_DRAIN', 'FE_QUAD',
           'FE_CURVE', 'FE_WK', 'FE_SCENE', 'FE_SOS', 'FE_SCORE', 'FE_METRIC']:
    ok(kw in eb, "追加块契约 %s" % kw)
for kw, n in [('function renderL3WorkbenchTab', 1), ('l3Drawer("l3dHumanQuad"', 1)]:
    ok(s.count(kw) >= n, "既有锚点保留 %s cnt=%d" % (kw, s.count(kw)))
# 红线：新增片段不得引用业务真值键/主链/支付
for w in ["evalsnap", "evalSnapOf", "quantOf", "FHES_SIX", "memberSpec", "fhes_six_ans_",
          "P4", "SKU", "PRODUCTS", "POST_SHEETS", "fetch(", "XMLHttpRequest", "outerHTML"]:
    ok(w not in eb, "新增片段零越界 %s" % w)
# 逆重放逐字节回基线
s2 = s.replace('<script id="fhesEnergyMgmtBlock">' + eb + '</script>', '', 1)
ok(s2.encode("utf-8") == base, "逆重放逐字节回基线 %s" % hashlib.md5(base).hexdigest()[:8])
print("TOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(0 if F == 0 else 1)
