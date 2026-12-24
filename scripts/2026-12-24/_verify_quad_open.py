# -*- coding: utf-8 -*-
"""四象限开通+使用前告知 契约/语法/行尾/红线/逆重放全量验证"""
import hashlib, re, subprocess, sys

CLI = sys.argv[1] if len(sys.argv) > 1 else r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.quadopen_baseline_20261224/cli_index.html"
JS = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_quad_open_block.js"
P = F = 0
def ok(c, m):
    global P, F
    if c: P += 1; print("PASS", m)
    else: F += 1; print("FAIL", m)

out = open(CLI, "rb").read(); base = open(BASE, "rb").read()
s = out.decode("utf-8"); b = base.decode("utf-8")
cur = hashlib.md5(out).hexdigest()[:8]
ok(cur == "368392d9", "当前指纹 %s" % cur)
def tail(x):
    c = x.count("\r\n"); l = x.count("\n"); cr = x.count("\r"); return (c, l-c, cr-c)
ok(tail(s) == tail(b) == (6301, 63, 96), "行尾零漂移 %s" % (tail(s),))
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
ok(s.count(DISC) == b.count(DISC) + 1, "免责尾句 %d→%d (+1 告知块自带)" % (b.count(DISC), s.count(DISC)))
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

# 独立追加块契约
m = re.search(r'<script id="fhesQuadOpenBlock">([\s\S]*?)</script>', s)
ok(bool(m), "独立追加块 fhesQuadOpenBlock 在链")
eb = m.group(1) if m else ""
js_src = open(JS, encoding="utf-8").read()
ok(" ".join(js_src.splitlines()) == eb, "新增块逐字等于源文件")
for kw in ['FQ_DISCLAIM','fhes_quad_notice_','window.fhesQuadAck','fqNoticeHtml',
           'window.renderHumanQuadView=function','已暂停四象限整合建议',
           'window.fhesMedicalRed=function(){return false}','window.fhesFamilyRed=function(){return false}',
           'finally{window.fhesMedicalRed=_origMed;window.fhesFamilyRed=_origFam}',
           '使用前告知','自行判断并承担使用责任','我已了解，仅作参考','呼叫真人顾问']:
    ok(kw in eb, "追加块契约 %s" % kw)
# 主逻辑锚点保留 + guardrail 定义零改
for kw in ['function humanQuadGuardrail','function fhesMedicalRed','function fhesFamilyRed',
           'function renderHumanQuadView','id="l3dHumanQuad"','id="l3dEnergy" open>','id="fhesEnergyBody"']:
    ok(s.count(kw) >= 1, "既有锚点保留 %s" % kw)
ok(s.count('function humanQuadGuardrail') == b.count('function humanQuadGuardrail'), "guardrail 定义零改")
ok(s.count('function fhesMedicalRed') == b.count('function fhesMedicalRed'), "fhesMedicalRed 定义零改")
ok(s.count('function fhesFamilyRed') == b.count('function fhesFamilyRed'), "fhesFamilyRed 定义零改")
# 红线：新增片段不得引用业务真值键/主链/支付
for w in ["evalsnap", "evalSnapOf", "quantOf", "FHES_SIX", "memberSpec", "fhes_six_ans_",
          "P4", "SKU", "PRODUCTS", "POST_SHEETS", "fetch(", "XMLHttpRequest", "outerHTML"]:
    ok(w not in eb, "新增片段零越界 %s" % w)
# 逆重放逐字节回基线
s2 = s.replace('<script id="fhesQuadOpenBlock">' + eb + '</script>', '', 1)
ok(s2.encode("utf-8") == base, "逆重放逐字节回基线 %s" % hashlib.md5(base).hexdigest()[:8])
print("TOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(0 if F == 0 else 1)
