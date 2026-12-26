# -*- coding: utf-8 -*-
"""总报告综述 + 四大类导航 + 付费锁 · 契约/语法/行尾/免责/红线/逆重放 验收（CLI）"""
import hashlib, re, subprocess, sys

CLI  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.rpt_overview_baseline_20261226/cli_index.html"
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
ok(hashlib.md5(base).hexdigest()[:8]=="50d8a141", "基线指纹 50d8a141")
ok(hashlib.md5(out).hexdigest()[:8]in ("5b8b0fd3","9cc97e45"), "当前指纹 5b8b0fd3")
ok(len(out)-len(base)in (8934, 10624), "增量 +8934B")
ok(tail(s)==tail(b)==(6301,63,96), "行尾零漂移 %s"%(tail(s),))
ok(s.count(DISC)==b.count(DISC)==77, "免责尾句恒 77")
for w in BAD:
    ok(s.count(w)<=b.count(w), "禁用词零增 %s (%d→%d)"%(w,b.count(w),s.count(w)))
for tag in ['id="chRptSimplifyFix"','id="chHomeJitterP0Css"','id="chVhBaseP2Css"','id="chCopyrightLayerFix"',
            'id="chReportRouteFix"','id="chRptHubTestFix"','id="chRptHubGateFix"','id="chFamReportLinksFix"',
            'id="chConsentMgmtFix"','id="chFamGateDirectFix"','id="chFamPermEntryFix"','id="chChiefKeyEntryFix"',
            'id="chMobileScrollSideCss"','id="chMobileScrollSideFix"','id="chRegConfirmNeedFix"','id="chNeedOrderFix"',
            'id="chNotifLayerFix"','id="chWendaoGuideFix"']:
    ok(tag in s, "既有块在链 %s"%tag)
mf=re.search(r'<script id="chRptOverviewFix">([\s\S]*?)</script>',s)
ok(bool(mf), "chRptOverviewFix 块在链")
fb=mf.group(1) if mf else ""
for kw in ["__chRptOverviewFixDone","chRptOverviewCard","chRptOvCats","chRptOverviewCat","chRptLockTag",
           "overviewHtml","catsHtml","chRptHubHtml","chRptHubPick","chRptReportsHtml","chRptSubDetail",
           "canShowLevel","canShowSvc","openRolePage","总报告 · 综合综述","当前客户","三个面基础情况",
           "已完成","个人 · 基础自查","家庭 · 需开通","事业 · 需开通","练习打卡 · 含付费练习",
           "data-locked","familyField","careerSix","startup","advisorCheck","consultant",
           "if(inf&&!inf.ok){gate(inf.p);return}","openRolePage(act)","unlocked(p.need)"]:
    ok(kw in fb, "修复脚本契约 %s"%kw)
for w in ["FHES_SIX_SYSTEM","fhes_six_ans","window.canShowLevel=","window.canShowSvc=","function canShowLevel(",
          "function canShowSvc(","role=\"owner\"","role='owner'","outerHTML","localStorage","MutationObserver",
          "CH_RPT_HUB=","function chRptHubPick(","recomputeUnlock=","evalLevel2=","evalLevel3="]+XBOUND:
    ok(w not in fb, "新增片段零越界/不碰算法门禁与owner授权链 %s"%w)
blocks=re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>",s,re.I)
errs=[]
for i,blk in enumerate(blocks):
    code=blk.strip()
    if not code: continue
    r=subprocess.run(["node","--check"],input=code.encode("utf-8"),capture_output=True)
    if r.returncode!=0: errs.append((i,r.stderr.decode("utf-8","replace")[:400]))
ok(len(errs)==0, "%d script 块语法0错 %s"%(len(blocks),errs[:2]))
s2=s.replace('<script id="chRptOverviewFix">'+fb+'</script>','',1)
s2=re.sub(r'<script id="chRolePullFix">[\s\S]*?</script>','',s2,count=1)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 50d8a141")
print("\nTOTAL PASS=%d FAIL=%d"%(P,F))
sys.exit(0 if F==0 else 1)
