# -*- coding: utf-8 -*-
"""四份快速报告 契约/语法/行尾/红线/逆重放 全量验证"""
import hashlib, json, re, subprocess, sys, os

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.quickradar_baseline_20261224/cli_index.html"
SPEC = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_patch_quick_radar_spec.json"
P = F = 0
def ok(c, m):
    global P, F
    if c: P += 1; print("PASS", m)
    else: F += 1; print("FAIL", m)

out = open(CLI, "rb").read()
base = open(BASE, "rb").read()
s = out.decode("utf-8")
b = base.decode("utf-8")
ok(hashlib.md5(out).hexdigest()[:8] == "551fbbd8", "当前指纹 %s" % hashlib.md5(out).hexdigest()[:8])

def line_tail(x):
    c = x.count("\r\n"); l = x.count("\n"); cr = x.count("\r")
    return (c, l - c, cr - c)
ok(line_tail(s) == line_tail(b) == (6301, 63, 96), "行尾零漂移 %s" % (line_tail(s),))
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
ok(s.count(DISC) == b.count(DISC) == 73, "免责尾句73处不变")

BAD = ["时气形神场空", "三魂七魄", "疗效", "治愈", "处方", "治疗", "好转", "排毒", "瞑眩", "作息规律", "¥", "￥"]
for w in BAD:
    ok(s.count(w) <= b.count(w), "禁用词/价格零增 %s (%d→%d)" % (w, b.count(w), s.count(w)))

# script 块语法
blocks = re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>", s, re.I)
errs = []
for i, blk in enumerate(blocks):
    code = blk.strip()
    if not code: continue
    r = subprocess.run(["node", "--check"], input=code.encode("utf-8"), capture_output=True)
    if r.returncode != 0:
        errs.append((i, r.stderr.decode("utf-8", "replace")[:300]))
ok(len(errs) == 0, "%d script 块语法0错 %s" % (len(blocks), errs[:2]))

# 关键锚点
ANCHORS = [
    ("window.chQuickScoreBar=", 1), ("window.chQuickMoreHtml=", 1),
    ("总分</b>：实测合计", 1), ("<b>还有哪些没测完</b>", 1),
    ("<b>短板如何提升</b>", 1), ("<b>更精确的结论</b>", 1),
    ("每项满分 100 分", 2), ("未测/100", 2), ("待补/100", 1),
    (">100</text>", 2), ("_gv=", 1), ("_sv=", 1),
    ("chQuickScoreBar(_items)", 1), ("chQuickMoreHtml({", 5),
    ("家道六维 6 项已全部测得", 1), ("GATE_TO_PRACTICE", 3),
]
for kw, n in ANCHORS:
    c = s.count(kw)
    ok(c >= n, "锚点 %-28s cnt=%d >= %d" % (kw, c, n))

# 新引入字符串红线扫描（新增片段内不得出现价格/疗效/体系词）
spec = json.load(open(SPEC, encoding="utf-8"))
added = "".join(p["new"] for p in spec["patches"])
for w in ["疗效", "治愈", "处方", "好转", "排毒", "瞑眩", "时气形神场空", "三魂七魄", "作息规律", "¥", "￥", "MC_", "A级", "B级", "C级", "S01", "P01"]:
    ok(w not in added, "新增片段零红线/内部锚点 %s" % w)

# 逆重放：按逆序还原 8 处补丁，逐字节回基线
s2 = s
for p in reversed(spec["patches"]):
    assert s2.count(p["new"]) == 1, "逆重放匹配失败 " + p["name"]
    s2 = s2.replace(p["new"], p["old"], 1)
ok(s2.encode("utf-8") == base, "逆重放逐字节回基线 %s" % hashlib.md5(base).hexdigest()[:8])
if s2.encode("utf-8") != base:
    x = s2.encode("utf-8")
    for k in range(min(len(x), len(base))):
        if x[k] != base[k]:
            print("DIFF @", k, repr(s2[max(0,k-100):k+100]), "EXPECT", repr(b[max(0,k-100):k+100]))
            break

print("TOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(0 if F == 0 else 1)
