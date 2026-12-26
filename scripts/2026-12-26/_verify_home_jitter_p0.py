# -*- coding: utf-8 -*-
"""P0 首页布局抖动修复 契约/语法/行尾/红线/逆重放 验收（CLI）"""
import hashlib, re, subprocess, sys

CLI  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.home_jitter_baseline_20261225/cli_index.html"
CSS  = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_home_jitter_p0.css"
JS   = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_home_jitter_p0.js"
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
ok(hashlib.md5(base).hexdigest()[:8]=="83c8d321", "基线指纹 83c8d321")
ok(hashlib.md5(out).hexdigest()[:8]=="84619804", "当前指纹 %s"%hashlib.md5(out).hexdigest()[:8])
ok(tail(s)==tail(b)==(6301,63,96), "行尾零漂移 %s"%(tail(s),))
ok(s.count(DISC)==b.count(DISC)==77, "免责尾句恒 77")
for w in BAD:
    ok(s.count(w)<=b.count(w), "禁用词零增 %s (%d→%d)"%(w,b.count(w),s.count(w)))
# CSS 块
mcss=re.search(r'<style id="chHomeJitterP0Css">([\s\S]*?)</style>',s)
ok(bool(mcss), "P0 CSS 块在链")
css_one=" ".join(open(CSS,encoding="utf-8").read().strip().splitlines())
ok(mcss and mcss.group(1)==css_one, "CSS 逐字等于源文件")
for kw in ["html{scrollbar-gutter:stable}","@media(max-width:560px)",".chv3Chips{width:min(100%,330px);margin:0 auto}",".chv3Tools{max-width:276px}"]:
    ok(mcss and kw in mcss.group(1), "CSS 契约 %s"%kw)
# JS 块
mjs=re.search(r'<script id="chHomeJitterP0Block">([\s\S]*?)</script>',s)
ok(bool(mjs), "P0 JS 块在链")
js_one=" ".join(open(JS,encoding="utf-8").read().strip().splitlines())
ok(mjs and mjs.group(1)==js_one, "JS 逐字等于源文件")
eb=mjs.group(1) if mjs else ""
for kw in ["__chHomeJitterP0Done","chv3Chips","syncStatus","Object.getOwnPropertyDescriptor","this.innerHTML===v","__p0Guard"]:
    ok(kw in eb, "JS 契约 %s"%kw)
for w in XBOUND:
    ok(w not in (css_one+js_one), "新增片段零越界 %s"%w)
# 语法：全 script 块
blocks=re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>",s,re.I)
errs=[]
for i,blk in enumerate(blocks):
    code=blk.strip()
    if not code: continue
    r=subprocess.run(["node","--check"],input=code.encode("utf-8"),capture_output=True)
    if r.returncode!=0: errs.append((i,r.stderr.decode("utf-8","replace")[:400]))
ok(len(errs)==0, "%d script 块语法0错 %s"%(len(blocks),errs[:2]))
# 逆重放
s2=s.replace('<style id="chHomeJitterP0Css">'+css_one+'</style>','',1)
s2=s2.replace('<script id="chHomeJitterP0Block">'+js_one+'</script>','',1)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 83c8d321")
print("\nTOTAL PASS=%d FAIL=%d"%(P,F))
sys.exit(0 if F==0 else 1)
