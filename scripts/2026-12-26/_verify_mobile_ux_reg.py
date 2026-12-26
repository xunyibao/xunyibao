# -*- coding: utf-8 -*-
"""移动端三项体验修复 契约/语法/行尾/红线/逆重放 验收（CLI）"""
import hashlib, re, subprocess, sys

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.mobileux_baseline_20261225/cli_index.html"
CSS  = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_mobile_compact_css.css"
JS   = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_side_energy_fix.js"
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢","深睡减少","下降50%","有效10倍"]
XBOUND = ["PRODUCTS", "POST_SHEETS", "fetch(", "XMLHttpRequest"]
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"

P=F=0
def ok(c,m):
    global P,F
    if c: P+=1; print("PASS",m)
    else: F+=1; print("FAIL",m)

if len(sys.argv)>1: CLI=sys.argv[1]
out=open(CLI,"rb").read(); base=open(BASE,"rb").read()
s=out.decode("utf-8"); b=base.decode("utf-8")
def tail(x):
    c=x.count("\r\n");l=x.count("\n");cr=x.count("\r");return (c,l-c,cr-c)
ok(hashlib.md5(base).hexdigest()[:8]=="880b7293", "基线指纹 880b7293")
ok(hashlib.md5(out).hexdigest()[:8]in ("83c8d321","84619804","b3044317","6ad68332","8c96597f","74a099f8","916dd298","9b2fb038","c4981e02","fca18dc7","0637d3b0","fdbae396","0e554ee9","84fb2b3e", "0116f04e", "532474f7", "47119b48", "5ad8d4f6", "034db870", "50d8a141", "5b8b0fd3", "9cc97e45"), "当前指纹 %s"%hashlib.md5(out).hexdigest()[:8])
ok(tail(s)==tail(b)==(6301,63,96), "行尾零漂移 %s"%(tail(s),))
ok(s.count(DISC)==b.count(DISC)+1, "免责尾句 %d→%d (+1)"%(b.count(DISC),s.count(DISC)))
for w in BAD:
    ok(s.count(w)<=b.count(w), "禁用词零增 %s (%d→%d)"%(w,b.count(w),s.count(w)))
# 语法：全 script 块
blocks=re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>",s,re.I)
errs=[]
for i,blk in enumerate(blocks):
    code=blk.strip()
    if not code: continue
    r=subprocess.run(["node","--check"],input=code.encode("utf-8"),capture_output=True)
    if r.returncode!=0: errs.append((i,r.stderr.decode("utf-8","replace")[:400]))
ok(len(errs)==0, "%d script 块语法0错 %s"%(len(blocks),errs[:2]))
# 修复1：幂等守卫
ok("var _nh=cardHtml();if(window.__sixSysLastHtml!==_nh){window.__sixSysLastHtml=_nh;card.outerHTML=_nh}" in s, "修复1 600ms 幂等守卫在链")
ok("card.outerHTML=cardHtml();" not in s, "修复1 旧无条件重建已消除")
# 修复2：CSS 块
mcss=re.search(r'<style id="chMobileCompactCss">([\s\S]*?)</style>',s)
ok(bool(mcss), "修复2 移动端紧凑 CSS 块在链")
css_src=open(CSS,encoding="utf-8").read().strip()
css_body="\n".join(css_src.splitlines()[1:-1])
css_one=" ".join(css_body.splitlines())
ok(mcss and mcss.group(1)==css_one, "CSS 块逐字等于源文件")
for kw in ["@media(max-width:560px)","button[onclick^=\"twSubSet\"]","button[onclick^=\"app4StartEntry\"]","min-height:44px"]:
    ok(mcss and kw in mcss.group(1), "CSS 契约 %s"%kw)
# 修复3：JS 块
mjs=re.search(r'<script id="chSideEnergyFixBlock">([\s\S]*?)</script>',s)
ok(bool(mjs), "修复3 侧栏能量报告脚本块在链")
js_src=open(JS,encoding="utf-8").read().strip()
js_one=" ".join(js_src.splitlines())
ok(mjs and mjs.group(1)==js_one, "JS 块逐字等于源文件")
eb=mjs.group(1) if mjs else ""
for kw in ["chEnergyReportOpen","chEnergyReportAll","chFamilyChiefGuide","chRptRenderHubQuick",
           "chRptHubOpen('fiveLayer')","chRptHubOpen('sixRoot')","chRptHubOpen('tenDim')",
           "chRptHubOpen('familyField')","openRoleIntentQuiz()","chFamGo('gate')","chRptHubSixPick",
           "chatHomeMe()","chV2Scores"]:
    ok(kw in eb, "JS 契约 %s"%kw)
for w in XBOUND:
    ok(w not in eb, "新增片段零越界 %s"%w)
# 逆重放：逐字节回基线
s2=s.replace('<style id="chMobileCompactCss">'+css_one+'</style>','',1)
s2=s2.replace('<script id="chSideEnergyFixBlock">'+js_one+'</script>','',1)
import re as _re
s2=_re.sub(r'<style id="chHomeJitterP0Css">[\s\S]*?</style>','',s2,count=1)
s2=_re.sub(r'<script id="chHomeJitterP0Block">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<style id="chVhBaseP1Css">[\s\S]*?</style>','',s2,count=1)
s2=_re.sub(r'<style id="chVhBaseP2Css">[\s\S]*?</style>','',s2,count=1)
s2=_re.sub(r'<script id="chCopyrightLayerFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chReportRouteFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chRptHubTestFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chRptHubGateFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chFamReportLinksFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chConsentMgmtFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chFamGateDirectFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chFamPermEntryFix">[\s\S]*?</script>','',s2,count=1)
s2=_re.sub(r'<script id="chChiefKeyEntryFix">[\s\S]*?</script>','',s2,count=1)
s2=s2.replace("    var _nh=cardHtml();if(window.__sixSysLastHtml!==_nh){window.__sixSysLastHtml=_nh;card.outerHTML=_nh}\r\n",
              "    card.outerHTML=cardHtml();\r\n",1)
s2=re.sub(r'<style id="chMobileScrollSideCss">[\s\S]*?</style>','',s2,count=1)
s2=re.sub(r'<script id="chMobileScrollSideFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRegConfirmNeedFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chNeedOrderFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chNotifLayerFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chWendaoGuideFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRptSimplifyFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRptOverviewFix">[\s\S]*?</script>','',s2,count=1)
s2=re.sub(r'<script id="chRolePullFix">[\s\S]*?</script>','',s2,count=1)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 880b7293")
print("\nTOTAL PASS=%d FAIL=%d"%(P,F))
sys.exit(0 if F==0 else 1)
