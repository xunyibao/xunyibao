# -*- coding: utf-8 -*-
"""线上取证：CLI 两轮逐字节 EXACT + 12外链JS Cookie + 免责/禁用词零漂移"""
import urllib.request, http.cookiejar, hashlib, re, os

BASE = "https://xunyibao-advisor-workbench.app.workbuddy.host"
URL = BASE + "/?sharecode=VKBTMFSNEY"
LOCAL = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
EXPECT_MD5 = "a445faea"
EXPECT_LEN = 2636369

cj = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
P = F = 0
def ok(c, n):
    global P, F
    if c: P += 1
    else: F += 1; print("FAIL:", n)

loc = open(LOCAL, "rb").read()
ok(hashlib.md5(loc).hexdigest()[:8] == EXPECT_MD5, "local md5")
ok(len(loc) == EXPECT_LEN, "local len")

for rnd in (1, 2):
    b = op.open(urllib.request.Request(URL, headers={"Origin": BASE}), timeout=30).read()
    ok(hashlib.md5(b).hexdigest()[:8] == EXPECT_MD5, "online round%d md5" % rnd)
    ok(len(b) == EXPECT_LEN, "online round%d len" % rnd)
    ok(b == loc, "online round%d EXACT" % rnd)
    ok(b.count(b"__FHES_ACCT_REBIND_V1__") == 3, "online round%d marker x3" % rnd)
    if rnd == 1:
        html = b.decode("utf-8", "replace")
        srcs = re.findall(r'<script[^>]+src="([^"]+)"', html)
        ok(len(srcs) == 12, "12 external scripts (got %d)" % len(srcs))
        # Cookie 核对：带 __wb_rsc 逐条取外链 JS
        cookies = {c.name for c in cj}
        ok("__wb_rsc" in cookies, "__wb_rsc cookie present")
        passed = 0
        for s in srcs:
            u = s if s.startswith("http") else BASE + "/" + s.lstrip("/")
            try:
                rb = op.open(urllib.request.Request(u, headers={"Origin": BASE}), timeout=20).read()
                if len(rb) > 0: passed += 1
            except Exception as e:
                print("  JS FETCH ERR", u[:80], e)
        ok(passed == 12, "12 external scripts fetch ok (%d/12)" % passed)
        DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
        ok(b.count(DISC.encode("utf-8")) == 77, "disclaimer 77")
        # 禁用词零增（与基线同口径）
        base = open("C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.acct_rebind_baseline_20261226/cli_index.html", "rb").read()
        for w in ["好转", "排毒", "瞑眩", "治愈", "疗效承诺", "诊断结果"]:
            ok(b.count(w.encode("utf-8")) == base.count(w.encode("utf-8")), "banned word zero drift: " + w)

print("ONLINE %d/%d" % (P, F))
