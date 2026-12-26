# -*- coding: utf-8 -*-
"""CLI 静态部署后：线上两轮逐字节 + 12 外链 JS（sharecode Cookie 场景）核验。"""
import hashlib
import http.cookiejar
import re
import urllib.request

CLI_DIR = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
LOCAL_HTML = CLI_DIR + "/index.html"
BASE = "https://xunyibao-advisor-workbench.app.workbuddy.host"
ENTRY = BASE + "/?sharecode=VKBTMFSNEY"


def md5(b):
    return hashlib.md5(b).hexdigest()[:8]


def fetch(cj, url):
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with op.open(req, timeout=60) as r:
        return r.status, r.read()


local = open(LOCAL_HTML, "rb").read()
print("LOCAL: %s / %dB" % (md5(local), len(local)))

cj = http.cookiejar.CookieJar()
s1, b1 = fetch(cj, ENTRY)
print("ROUND1: HTTP %s / %s / %dB / exact=%s" % (s1, md5(b1), len(b1), b1 == local))
cookies = {c.name: c.value for c in cj}
print("COOKIE: " + ", ".join("%s=%s" % (k, ("<set>" if v else "<empty>")) for k, v in cookies.items()))

cj2 = http.cookiejar.CookieJar()
s2, b2 = fetch(cj2, ENTRY)
print("ROUND2: HTTP %s / %s / %dB / exact=%s" % (s2, md5(b2), len(b2), b2 == local))

body = b2.decode("utf-8", "replace")
srcs = re.findall(r'<script[^>]+src="([^"]+)"', body)
print("SCRIPT_SRC_COUNT: %d" % len(srcs))

# 用主页面 sharecode 换发的 Cookie 裸取（不加 sharecode 参数，浏览器真实场景）
cj3 = http.cookiejar.CookieJar()
fetch(cj3, ENTRY)
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj3))

all_ok = True
for i, src in enumerate(srcs, 1):
    fname = src.split("?")[0].lstrip("/")
    url = BASE + "/" + src
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with op.open(req, timeout=60) as r:
        st = r.status
        ob = r.read()
    lp = CLI_DIR + "/" + fname
    try:
        lb = open(lp, "rb").read()
        exact = ob == lb
        ltag = "%s/%dB" % (md5(lb), len(lb))
    except FileNotFoundError:
        exact = False
        ltag = "MISSING"
    ok = (st == 200) and exact
    all_ok = all_ok and ok
    print("%2d | %-45s | HTTP %s | online %s/%dB | local %s | exact=%s" % (
        i, fname, st, md5(ob), len(ob), ltag, exact))

crlf = local.count(b"\r\n")
lf = local.count(b"\n")
cr = local.count(b"\r")
disc = local.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8"))
print("LINE_END: CRLF%d bareLF%d bareCR%d | DISCLAIMER=%d" % (crlf, lf - crlf, cr - crlf, disc))
print("TWO_ROUND_EXACT=%s | ALL_12_VIA_SHARECODE_COOKIE_EXACT=%s" % (
    (b1 == local and b2 == local), all_ok))
