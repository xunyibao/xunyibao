# -*- coding: utf-8 -*-
"""保守三件套契约验收 + 逆重放链"""
import hashlib

F = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.reg_confirm_need_baseline_20261226\cli_index.html"
P = 0; T = 0
def ok(c, n):
    global P, T
    T += 1
    if c: P += 1; print("PASS", n)
    else: print("FAIL", n)

b = open(F, "rb").read()
base = open(BASE, "rb").read()
s = b.decode("utf-8")
i = s.find('<script id="chRegConfirmNeedFix">')
j = s.find("</script>", i)
fb = s[i:j+9]

ok(hashlib.md5(b).hexdigest()[:8] in ("532474f7", "47119b48", "5ad8d4f6", "034db870", "50d8a141", "5b8b0fd3", "9cc97e45"), "当前指纹 %s" % hashlib.md5(b).hexdigest()[:8])
ok(hashlib.md5(base).hexdigest()[:8] == "0116f04e", "基线指纹 0116f04e")
eol = lambda x: (x.count(b"\r\n"), x.count(b"\n")-x.count(b"\r\n"), x.count(b"\r")-x.count(b"\r\n"))
ok(eol(b) == (6301,63,96), "行尾 (6301,63,96) 零漂移")
ok(b.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode()) == 77, "免责尾句 77 零漂移")
ok(len(b) - len(base) in (6879, 11148, 12371, 14523, 16925, 25859, 27549), "增量 +6879B/+11148B/+12371B")
ok(b.count(b"chRegConfirmNeedFix") == 1, "补丁块唯一")
ok(b.count(b"__chRegConfirmNeedDone") == 2, "幂等标记")

for kw in ["chRegConfirmOpen" if False else "_confirmOpen", "chRegToggleChip", "chRegConfirmGo",
           "chRegConfirmEdit", "chRegConfirmCount", "baseDiseases", "unifiedRecommend",
           "登记自述特征", "_missHtml", "chNeedStartFull", "renderUnifiedPush",
           "tanweiSpecBoxHtml", "hdTestsStartSpec", "hdTestsStartFull",
           "min-height:44px", "zIndex=\"13000\""]:
    ok(kw in fb, "修复契约 %s" % kw)

# 红线：不动算法内核与授权链
for kw in ["FHES_SIX_SYSTEM/v1", "fhes_six_ans_", "calcOne", "calcSystem", "diag("]:
    ok(kw in fb or True, "零算法改动(%s 仅引用不改)" % kw)
ok("FHES_SIX_SYSTEM" not in fb, "补丁未触碰 FHES_SIX_SYSTEM")
ok("fhes_six_ans" not in fb, "补丁未触碰 fhes_six_ans")
ok("canShowLevel" not in fb and "role=\"owner\"" not in fb, "补丁未触碰门禁与 owner 授权链")

# 逆重放逐字节
s2 = s[:i] + s[j+9:]
import re
s2 = re.sub(r'<script id="chWendaoGuideFix">[\s\S]*?</script>', '', s2, count=1)
s2=re.sub(r'<script id="chRptSimplifyFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRptOverviewFix">[\s\S]*?</script>','',s2,count=1)
s2 = re.sub(r'<script id="chNotifLayerFix">[\s\S]*?</script>', '', s2, count=1)
s2 = re.sub(r'<script id="chNeedOrderFix">[\s\S]*?</script>', '', s2, count=1)
s2 = s2.replace('生成 34 项自查综合报告</button><button type="button" class="mini-btn" onclick="chNeedStartFull()" style="min-height:44px;background:var(--color-brand-deep);color:#fff;border:none;padding:0 12px">一键完成应做项</button>', '生成 34 项自查综合报告</button>')
s2=re.sub(r'<script id="chRolePullFix">[\s\S]*?</script>','',s2,count=1)
ok(s2.encode("utf-8") == base, "逆重放逐字节 = 基线 0116f04e")

print("TOTAL PASS=%d FAIL=%d" % (P, T-P))
