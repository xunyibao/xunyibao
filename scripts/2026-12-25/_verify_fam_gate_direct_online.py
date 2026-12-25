# -*- coding: utf-8 -*-
"""线上两轮逐字节 + 12 外链 JS 凭 __wb_rsc Cookie 逐字节全等取证（fdbae396）"""
import urllib.request, http.cookiejar, hashlib, re, sys

URL = "https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY"
DIR = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
lb = open(DIR + "/index.html", "rb").read()
lj = hashlib.md5(lb).hexdigest()[:8]
assert lj == "fdbae396" and len(lb) == 2595957, "本地指纹异常"

P = F = 0
def ok(c, m):
    global P, F
    if c: P += 1; print("PASS", m)
    else: F += 1; print("FAIL", m)

cj = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
r1 = op.open(URL, timeout=30); b1 = r1.read()
r2 = op.open(URL, timeout=30); b2 = r2.read()
ck = [c.name for c in cj]
print("COOKIES", ck)
ok(r1.status == 200 and r2.status == 200, "线上两轮 HTTP200")
ok(b1 == lb and len(b1) == len(lb), "第1轮逐字节 exact %s/%dB" % (hashlib.md5(b1).hexdigest()[:8], len(b1)))
ok(b2 == lb and len(b2) == len(lb), "第2轮逐字节 exact %s/%dB" % (hashlib.md5(b2).hexdigest()[:8], len(b2)))
ok(any("__wb_rsc" in c for c in ck), "__wb_rsc Cookie 下发")

refs = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', lb.decode("utf-8"))
ok(len(refs) == 12, "12 外链 JS 引用")
for ref in refs:
    fn = ref.split("?")[0]
    local = open(DIR + "/" + fn, "rb").read()
    u = "https://xunyibao-advisor-workbench.app.workbuddy.host/" + ref
    rr = op.open(u, timeout=30); rb = rr.read()
    ok(rr.status == 200 and rb == local, "外链JS exact %s (%dB)" % (fn, len(rb)))

s = lb.decode("utf-8")
c = lb.count(b"\r\n"); lf = lb.count(b"\n") - c; cr = lb.count(b"\r") - c
ok((c, lf, cr) == (6301, 63, 96), "行尾 (6301,63,96) -> (%d,%d,%d)" % (c, lf, cr))
ok(s.count("仅为生活方式自我观察参考，不构成医学或心理诊断。") == 77, "免责尾句恒 77")
ok('id="chConsentMgmtFix"' in s and s.count("chConsentMgmtFix") == 3, "chFamGateDirectFix 在链")

print("\nTOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(0 if F == 0 else 1)
