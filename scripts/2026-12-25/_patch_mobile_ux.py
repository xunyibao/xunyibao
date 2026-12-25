# -*- coding: utf-8 -*-
"""字节安全补丁：移动端三项体验修复（CLI 展示层，零侵入算法/授权/评分主链）"""
import hashlib, os

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.mobileux_baseline_20261225/cli_index.html"
CSS = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_mobile_compact_css.css"
JS  = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_side_energy_fix.js"
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢","深睡减少","下降50%","有效10倍"]

def tail(b):
    c=b.count(b"\r\n"); l=b.count(b"\n"); cr=b.count(b"\r"); return (c,l-c,cr-c)

b0=open(BASE,"rb").read()
cur=open(CLI,"rb").read()
assert hashlib.md5(cur).hexdigest()[:8]=="880b7293", "当前真源非基线态，停止"
assert cur==b0, "当前真源与改前基线不一致，停止"

# —— 修复1：#sixSystemCard 600ms 空转重建 → 幂等守卫（唯一锚点，单行字节替换）——
OLD1=b"    card.outerHTML=cardHtml();\r\n"
NEW1=b"    var _nh=cardHtml();if(window.__sixSysLastHtml!==_nh){window.__sixSysLastHtml=_nh;card.outerHTML=_nh}\r\n"
assert cur.count(OLD1)==1, "修复1锚点不唯一"
b=cur.replace(OLD1,NEW1,1)

# —— 修复2/3：追加移动端紧凑 CSS + 侧栏能量报告专项脚本 ——
css=open(CSS,encoding="utf-8").read().strip()
js=open(JS,encoding="utf-8").read().strip()
css_body="\n".join(css.splitlines()[1:-1])  # 剥离源文件自带 <style>...</style>
js_one=" ".join(js.splitlines())
css_one=" ".join(css_body.splitlines())
css_b=("<style id=\"chMobileCompactCss\">"+css_one+"</style>").encode("utf-8")
js_b=("<script id=\"chSideEnergyFixBlock\">"+js_one+"</script>").encode("utf-8")
ANCHOR=b"</script></html>"
assert b.count(ANCHOR)==1, "插入锚点不唯一"
b=b.replace(ANCHOR, b"</script>"+css_b+js_b+b"</html>", 1)

# —— 断言 ——
assert tail(b)==tail(b0)==(6301,63,96), "行尾漂移 %s vs %s"%(tail(b),tail(b0))
s=b.decode("utf-8"); s0=b0.decode("utf-8")
assert s.count(DISC)==s0.count(DISC)+1, "免责句增量非+1: %d->%d"%(s0.count(DISC),s.count(DISC))
for w in BAD:
    assert s.count(w)<=s0.count(w), "红线词增量 %s %d->%d"%(w,s0.count(w),s.count(w))
assert s.count('id="chMobileCompactCss"')==1
assert s.count('id="chSideEnergyFixBlock"')==1
assert 'window.__sixSysLastHtml' in s and 'card.outerHTML=cardHtml();' not in s

open(CLI,"wb").write(b)
h=hashlib.md5(b).hexdigest()
print("PATCHED SIZE",len(b),"MD5",h[:8],h)
print("TAIL",tail(b),"DISC",s0.count(DISC),"->",s.count(DISC))
