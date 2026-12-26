# -*- coding: utf-8 -*-
"""线上两轮逐字节 + 12 外链 JS 凭 __wb_rsc Cookie 逐字节全等取证（9cc97e45）"""
import urllib.request, http.cookiejar, hashlib, re, sys

URL = "https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY"
DIR = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.role_pull_baseline_20261226/cli_index.html"
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢","深睡减少","下降50%","有效10倍"]
lb = open(DIR + "/index.html", "rb").read()
lj = hashlib.md5(lb).hexdigest()[:8]
assert lj == "9cc97e45" and len(lb) == 2632762, "本地指纹异常 %s/%d" % (lj, len(lb))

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
ok(b1 == b2, "两轮逐字节全等")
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
base = open(BASE, "rb").read()
bs = base.decode("utf-8")
c = lb.count(b"\r\n"); lf = lb.count(b"\n") - c; cr = lb.count(b"\r") - c
ok((c, lf, cr) == (6301, 63, 96), "行尾 (6301,63,96) -> (%d,%d,%d)" % (c, lf, cr))
ok(s.count(DISC) == bs.count(DISC) == 77, "免责尾句恒 77")
for w in BAD:
    ok(s.count(w) <= bs.count(w), "禁用词零增 %s (%d→%d)" % (w, bs.count(w), s.count(w)))

m = re.search(r'<script id="chRolePullFix">([\s\S]*?)</script>', s)
ok(bool(m), "chRolePullFix 块在链")
fb = m.group(1) if m else ""
for k, v in [('id="chRolePullFix"', 1), ("__chRolePullFixDone", 2),
             ('id="chRptOverviewFix"', 1), ("__chRptOverviewFixDone", 2),
             ('id="chRptSimplifyFix"', 1), ("__chRptSimplifyFixDone", 2),
             ('id="chWendaoGuideFix"', 1), ("__chWendaoGuideFixDone", 2),
             ("__chNotifLayerFixDone", 2), ("__chNeedOrderFixDone", 2)]:
    ok(s.count(k) == v, "锚点 %s = %d" % (k, v))
for kw in ['roleGrantPull(!0)','qtAcctBoot()','_rpTry(6','_rpTry(4','__chRolePullFixDone=1','_rpRepaintRole',
           'window.enterApp=function(){var r=_rpEnter.apply(this,arguments);try{_rpTry(6)}catch(e){}return r}',
           'if("role"===arguments[0]&&_rpUid()&&!(typeof ROLE_GRANT_MEM!=="undefined"&&ROLE_GRANT_MEM&&!0===ROLE_GRANT_MEM.confirmed))_rpTry(4,_rpRepaintRole)',
           'if(b&&d&&"function"==typeof d.render&&window.CH_PANEL_CUR==="role")b.innerHTML=d.render("role")||""']:
    ok(kw in fb, "修复脚本契约 %s" % kw[:56])
ok("总报告 · 个人测评汇总" in s and "chRptOverviewCard" in s, "上层报告中心补丁契约在链")

print("\nTOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(0 if F == 0 else 1)
