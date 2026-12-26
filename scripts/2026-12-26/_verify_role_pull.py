# -*- coding: utf-8 -*-
"""A 方案角色授权拉取修复 · 契约/语法/行尾/免责/红线/逆重放 验收（CLI）"""
import hashlib, re, subprocess, sys

CLI  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.role_pull_baseline_20261226/cli_index.html"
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
ok(hashlib.md5(base).hexdigest()[:8]=="5b8b0fd3", "基线指纹 5b8b0fd3")
ok(hashlib.md5(out).hexdigest()[:8]=="9cc97e45", "当前指纹 9cc97e45")
ok(len(out)-len(base)==1690, "增量 +1690B")
ok(tail(s)==tail(b)==(6301,63,96), "行尾零漂移 %s"%(tail(s),))
ok(s.count(DISC)==b.count(DISC)==77, "免责尾句恒 77")
for w in BAD:
    ok(s.count(w)<=b.count(w), "禁用词零增 %s (%d→%d)"%(w,b.count(w),s.count(w)))
for tag in ['id="chRolePullFix"','id="chRptOverviewFix"','id="chRptSimplifyFix"',
            'id="chWendaoGuideFix"','id="chNotifLayerFix"','id="chNeedOrderFix"']:
    ok(s.count(tag)==1, "锚点唯一 %s"%tag)
ok(s.count('__chRolePullFixDone')==2, "幂等标记 2 处")
for w in ["FHES_SIX_SYSTEM","fhes_six_ans","canShowLevel=function","canShowSvc=function","role=\"owner\"","role='owner'",
          "outerHTML","localStorage","MutationObserver","CH_RPT_HUB=","chRptHubPick=function",
          "recomputeUnlock=","evalLevel2=","evalLevel3="]+XBOUND:
    ok(s.count(w)<=b.count(w), "红线/内核不增 %s (%d→%d)"%(w,b.count(w),s.count(w)))
for fn in ['function canShowLevel','function canShowSvc','function roleGrantOf','function roleMirrorApply',
           'function roleMirrorReset','function roleGateBoot','function roleGrantPull','function enterApp',
           'function qtAcctBoot','function chPanelOpen']:
    ok(s.count(fn)==b.count(fn)==1, "门禁/启动函数本体未改 %s"%fn)
for kw in ['roleGrantPull(!0)','qtAcctBoot()','_rpTry(6','_rpTry(4','__chRolePullFixDone=1','_rpRepaintRole',
           'window.enterApp=function(){var r=_rpEnter.apply(this,arguments);try{_rpTry(6)}catch(e){}return r}',
           'if("role"===arguments[0]&&_rpUid()&&!(typeof ROLE_GRANT_MEM!=="undefined"&&ROLE_GRANT_MEM&&!0===ROLE_GRANT_MEM.confirmed))_rpTry(4,_rpRepaintRole)',
           'if(b&&d&&"function"==typeof d.render&&window.CH_PANEL_CUR==="role")b.innerHTML=d.render("role")||""']:
    ok(kw in s, "补丁关键片段 %s"%kw[:56])

# 逆重放：剥离末尾 chRolePullFix 单行块，逐字节回基线
pat=r'<script id="chRolePullFix">[\s\S]*?</script>'
s2=re.sub(pat,'',s)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 5b8b0fd3")

# 语法检查：所有 script 块 node --check
blocks=re.findall(r'<script(?:\s[^>]*)?>([\s\S]*?)</script>',s,re.I)
bad=[]
for i,code in enumerate(blocks):
    t=code.strip()
    if not t: continue
    r=subprocess.run(['node','--check'],input=t.encode('utf-8'),capture_output=True)
    if r.returncode!=0: bad.append((i,r.stderr.decode('utf-8','replace')[:160]))
ok(len(bad)==0, "script 块语法 0 错 (共 %d 块, 错=%s)"%(len(blocks),bad[:2]))

print("TOTAL %d/%d"%(P,F))
sys.exit(0 if F==0 else 1)
