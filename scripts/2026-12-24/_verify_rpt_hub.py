# -*- coding: utf-8 -*-
"""报告中心模块化重构 契约/语法/行尾/红线/逆重放 全量验证"""
import hashlib, json, re, subprocess, sys

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.rpt_hub_baseline_20261224/cli_index.html"
SPEC = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_patch_rpt_hub_spec.json"
P = F = 0
def ok(c, m):
    global P, F
    if c: P += 1; print("PASS", m)
    else: F += 1; print("FAIL", m)

out = open(CLI, "rb").read(); base = open(BASE, "rb").read()
s = out.decode("utf-8"); b = base.decode("utf-8")
ok(hashlib.md5(out).hexdigest()[:8] == "f6e502fa", "当前指纹 %s" % hashlib.md5(out).hexdigest()[:8])
def tail(x):
    c = x.count("\r\n"); l = x.count("\n"); cr = x.count("\r"); return (c, l-c, cr-c)
ok(tail(s) == tail(b) == (6301, 63, 96), "行尾零漂移 %s" % (tail(s),))
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
ok(s.count(DISC) == b.count(DISC) == 73, "免责尾句73处不变")
BAD = ["时气形神场空", "三魂七魄", "疗效", "治愈", "处方", "治疗", "好转", "排毒", "瞑眩", "作息规律", "¥", "￥"]
for w in BAD:
    ok(s.count(w) <= b.count(w), "禁用词/价格零增 %s (%d→%d)" % (w, b.count(w), s.count(w)))
blocks = re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>", s, re.I)
errs = []
for i, blk in enumerate(blocks):
    code = blk.strip()
    if not code: continue
    r = subprocess.run(["node", "--check"], input=code.encode("utf-8"), capture_output=True)
    if r.returncode != 0: errs.append((i, r.stderr.decode("utf-8","replace")[:400]))
ok(len(errs) == 0, "%d script 块语法0错 %s" % (len(blocks), errs[:2]))

# 模块目录契约
spec = json.load(open(SPEC, encoding="utf-8"))
hub = json.loads(re.search(r"var CH_RPT_HUB=(\[.*?\]);function chRptHubStat", s, re.S).group(1))
grp = json.loads(re.search(r"var CH_RPT_HUB_GROUPS=(\[.*?\]);var CH_RPT_HUB=", s, re.S).group(1))
ok(len(hub) == 29, "模块卡片 %d 张（>=28覆盖全报告）" % len(hub))
ok(len(grp) == 5, "分组 %d 组 %s" % (len(grp), grp))
keys = set(m[0] for m in hub)
need = ["liugen18","tanwei36","fiveLayer","sixRoot","tenDim","awareness","gate","familyWeekly",
        "familyField","homeSix","wendao","wdRetest","renzhai","weiyisheng","personalSix","careerSix",
        "startup","ownerCheck","advisorCheck","consultant","annual","elder","spec34","client","anomaly"]
ok(all(k in keys for k in need), "主理人列举全部报告均有模块卡")
ok(len(keys) == len(hub), "模块 key 唯一")
for kw,n in [("function chRptHubHtml",1),("function chRptHubPick",1),("function chRptHubOpen",1),
             ("function chRptHubStat",1),("chRptHubOpen(\\'fiveLayer\\')",1),
             ("chRptHubOpen(\\'sixRoot\\')",1),("chRptHubOpen(\\'tenDim\\')",1),
             ("chRptHubOpen(\\'familyField\\')",1),("这里是全部子报告与总报告的汇总地",1)]:
    c = s.count(kw); ok(c >= n, "锚点 %-40s cnt=%d" % (kw, c))
added = "".join(p["new"] for p in spec["patches"])
for w in ["疗效","治愈","处方","好转","排毒","瞑眩","时气形神场空","三魂七魄","作息规律","¥","￥","MC_","A级","B级","C级","S01","P01"]:
    ok(w not in added, "新增片段零红线/内部锚点 %s" % w)
s2 = s
for p in reversed(spec["patches"]):
    assert s2.count(p["new"]) == 1, "逆重放匹配失败 " + p["name"]
    s2 = s2.replace(p["new"], p["old"], 1)
ok(s2.encode("utf-8") == base, "逆重放逐字节回基线 %s" % hashlib.md5(base).hexdigest()[:8])
print("TOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(0 if F == 0 else 1)
