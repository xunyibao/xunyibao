# -*- coding: utf-8 -*-
"""报告中心收敛 · 契约/语法/行尾/免责/红线/逆重放 验收（CLI）"""
import hashlib, re, subprocess, sys

CLI  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.rpt_simplify_baseline_20261226/cli_index.html"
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
ok(hashlib.md5(base).hexdigest()[:8]=="034db870", "基线指纹 034db870")
ok(hashlib.md5(out).hexdigest()[:8] in ("50d8a141","5b8b0fd3", "9cc97e45"), "当前指纹 50d8a141/5b8b0fd3")
ok(len(out)-len(base) in (2402,11336, 13026), "增量 +2402B/+11336B")
ok(tail(s)==tail(b)==(6301,63,96), "行尾零漂移 %s"%(tail(s),))
ok(s.count(DISC)==b.count(DISC)==77, "免责尾句恒 77")
for w in BAD:
    ok(s.count(w)<=b.count(w), "禁用词零增 %s (%d→%d)"%(w,b.count(w),s.count(w)))
for tag in ['id="chHomeJitterP0Css"','id="chVhBaseP1Css"','id="chVhBaseP2Css"','id="chCopyrightLayerFix"',
            'id="chReportRouteFix"','id="chRptHubTestFix"','id="chRptHubGateFix"','id="chFamReportLinksFix"',
            'id="chConsentMgmtFix"','id="chFamGateDirectFix"','id="chFamPermEntryFix"','id="chChiefKeyEntryFix"',
            'id="chMobileScrollSideCss"','id="chMobileScrollSideFix"','id="chRegConfirmNeedFix"','id="chNeedOrderFix"',
            'id="chNotifLayerFix"','id="chWendaoGuideFix"']:
    ok(tag in s, "既有块在链 %s"%tag)
mf=re.search(r'<script id="chRptSimplifyFix">([\s\S]*?)</script>',s)
ok(bool(mf), "chRptSimplifyFix 块在链")
fb=mf.group(1) if mf else ""
for kw in ["__chRptSimplifyFixDone","chRptReportsHtml","chRptHub","chRptBody","chRptFoot",
           "chRptTotalCard","chRptSubDetail","chRptSimplifySubToggle","rptPersonalReportHtml","chRptMid()",
           "chRptHubOpen","总报告 · 个人测评汇总","查看子项详细（共 29 项 · 点击展开）","_orig.slice"]:
    ok(kw in fb, "修复脚本契约 %s"%kw)
for w in ["FHES_SIX_SYSTEM","fhes_six_ans","canShowLevel","role=\"owner\"","role='owner'","outerHTML","localStorage",
          "MutationObserver","CH_RPT_HUB=","chRptHubPick="]+XBOUND:
    ok(w not in fb, "新增片段零越界/不碰算法门禁与owner授权链 %s"%w)
blocks=re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>",s,re.I)
errs=[]
for i,blk in enumerate(blocks):
    code=blk.strip()
    if not code: continue
    r=subprocess.run(["node","--check"],input=code.encode("utf-8"),capture_output=True)
    if r.returncode!=0: errs.append((i,r.stderr.decode("utf-8","replace")[:400]))
ok(len(errs)==0, "%d script 块语法0错 %s"%(len(blocks),errs[:2]))
mo=re.search(r'<script id="chRptOverviewFix">([\s\S]*?)</script>',s)
s2=s.replace('<script id="chRptOverviewFix">'+(mo.group(1) if mo else '')+'</script>','',1)
s2=s2.replace('<script id="chRptSimplifyFix">'+fb+'</script>','',1)
s2=re.sub(r'<script id="chRolePullFix">[\s\S]*?</script>','',s2,count=1)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 034db870")
print("\nTOTAL PASS=%d FAIL=%d"%(P,F))
sys.exit(0 if F==0 else 1)
