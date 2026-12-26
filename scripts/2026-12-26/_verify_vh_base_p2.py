# -*- coding: utf-8 -*-
"""P2 一行品牌区 + 切断外层滚动条占宽抖动 契约/语法/行尾/红线/逆重放 验收（CLI）"""
import hashlib, re, subprocess, sys

CLI  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.vhbase_p2_baseline_20261225/cli_index.html"
CSS  = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_vh_base_p2.css"
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢","深睡减少","下降50%","有效10倍"]
XBOUND = ["PRODUCTS", "POST_SHEETS", "fetch(", "XMLHttpRequest"]
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"

P=F=0
def ok(c,m):
    global P,F
    if c: P+=1; print("PASS",m)
    else: F+=1; print("FAIL",m)

out=open(CLI,"rb").read(); base=open(BASE,"rb").read()
s=out.decode("utf-8"); b=base.decode("utf-8")
def tail(x):
    c=x.count("\r\n");l=x.count("\n");cr=x.count("\r");return (c,l-c,cr-c)
ok(hashlib.md5(base).hexdigest()[:8]=="b3044317", "基线指纹 b3044317")
ok(hashlib.md5(out).hexdigest()[:8] in ("6ad68332","8c96597f","74a099f8","916dd298","9b2fb038","c4981e02","fca18dc7","0637d3b0","fdbae396","0e554ee9","84fb2b3e", "0116f04e", "532474f7", "47119b48", "5ad8d4f6", "034db870", "50d8a141", "5b8b0fd3", "9cc97e45"), "当前指纹 %s"%hashlib.md5(out).hexdigest()[:8])
ok(tail(s)==tail(b)==(6301,63,96), "行尾零漂移 %s"%(tail(s),))
ok(s.count(DISC)==b.count(DISC)==77, "免责尾句恒 77")
for w in BAD:
    ok(s.count(w)<=b.count(w), "禁用词零增 %s (%d→%d)"%(w,b.count(w),s.count(w)))
ok('id="chHomeJitterP0Css"' in s and 'id="chHomeJitterP0Block"' in s, "P0 双块仍在链")
ok('id="chVhBaseP1Css"' in s, "P1 CSS 仍在链")
mcss=re.search(r'<style id="chVhBaseP2Css">([\s\S]*?)</style>',s)
ok(bool(mcss), "P2 CSS 块在链")
css_one=" ".join(open(CSS,encoding="utf-8").read().strip().splitlines())
ok(mcss and mcss.group(1)==css_one, "CSS 逐字等于源文件")
for kw in ["@media(max-width:560px)","html,body{overflow:hidden!important}","#chatHome.ch{width:100%!important}","#v16BrandSeal .nm{white-space:nowrap!important;flex:0 0 auto!important}",".chTopSlogan{white-space:nowrap!important;font-size:10px!important;flex:0 0 auto!important}"]:
    ok(mcss and kw in mcss.group(1), "CSS 契约 %s"%kw)
for w in XBOUND:
    ok(w not in css_one, "新增片段零越界 %s"%w)
blocks=re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>",s,re.I)
errs=[]
for i,blk in enumerate(blocks):
    code=blk.strip()
    if not code: continue
    r=subprocess.run(["node","--check"],input=code.encode("utf-8"),capture_output=True)
    if r.returncode!=0: errs.append((i,r.stderr.decode("utf-8","replace")[:400]))
ok(len(errs)==0, "%d script 块语法0错 %s"%(len(blocks),errs[:2]))
s2=s.replace('<style id="chVhBaseP2Css">'+css_one+'</style>','',1)
s2=re.sub(r'<script id="chCopyrightLayerFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chReportRouteFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRptHubTestFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRptHubGateFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chFamReportLinksFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chConsentMgmtFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chFamGateDirectFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chFamPermEntryFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chChiefKeyEntryFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<style id="chMobileScrollSideCss">[\s\S]*?</style>','',s2,count=1)
s2=re.sub(r'<script id="chMobileScrollSideFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRegConfirmNeedFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chNeedOrderFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chNotifLayerFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chWendaoGuideFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRptSimplifyFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRptOverviewFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRolePullFix">[\s\S]*?</script>','',s2,count=1)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 b3044317")
print("\nTOTAL PASS=%d FAIL=%d"%(P,F))
sys.exit(0 if F==0 else 1)
