# -*- coding: utf-8 -*-
"""P0 首页 chips/工具行布局抖动修复：纯追加双单行块，字节安全、逆重放可回基线。"""
import hashlib

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.home_jitter_baseline_20261225/cli_index.html"
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢","深睡减少","下降50%","有效10倍"]

CSS_SRC = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_home_jitter_p0.css"
JS_SRC  = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_home_jitter_p0.js"

def tail(x):
    c=x.count("\r\n");l=x.count("\n");cr=x.count("\r");return (c,l-c,cr-c)

base = open(BASE,"rb").read()
cur  = open(CLI,"rb").read()
assert hashlib.md5(base).hexdigest()[:8]=="83c8d321", "基线非 83c8d321"
assert cur == base, "当前真源非基线态，拒绝叠加补丁"
s = cur.decode("utf-8")
b = base.decode("utf-8")
assert tail(s)==tail(b)==(6301,63,96), "行尾非目标态 %s"%(tail(s),)

css_one = " ".join(open(CSS_SRC,encoding="utf-8").read().strip().splitlines())
js_one  = " ".join(open(JS_SRC,encoding="utf-8").read().strip().splitlines())
assert "\r" not in css_one and "\n" not in css_one, "CSS 非单行"
assert "\r" not in js_one  and "\n" not in js_one,  "JS 非单行"

css_blk = '<style id="chHomeJitterP0Css">'+css_one+'</style>'
js_blk  = '<script id="chHomeJitterP0Block">'+js_one+'</script>'
assert s.count(css_blk)==0 and s.count(js_blk)==0, "补丁已在链，拒绝重复注入"
assert s.endswith("</html>\r"), "末尾非 </html>+\\r"
assert s.rfind("</html>")==len(s)-len("</html>\r"), "末尾 </html> 非最末"

# 字节级纯追加在最末 </html> 之前，不触碰任何换行符
pos = cur.rfind(b"</html>")
assert pos==len(cur)-len(b"</html>\r"), "字节级末尾 </html> 定位异常"
ob = cur[:pos] + (css_blk+js_blk).encode("utf-8") + cur[pos:]
out = ob.decode("utf-8")
assert tail(out)==tail(b)==(6301,63,96), "行尾漂移 %s"%(tail(out),)
assert out.count(DISC)==b.count(DISC)==77, "免责计数变化"
for w in BAD:
    assert out.count(w)<=b.count(w), "禁用词增 %s"%w
for w in ["PRODUCTS","POST_SHEETS","fetch(","XMLHttpRequest"]:
    assert w not in (css_one+js_one), "新增片段越界 %s"%w
# 逆重放
rev = out.replace(css_blk,"",1).replace(js_blk,"",1)
assert rev.encode("utf-8")==base, "逆重放未逐字节回基线"

open(CLI,"wb").write(ob)
print("PATCHED", hashlib.md5(ob).hexdigest()[:8], len(ob), "B", "tail", tail(out), "DISC", out.count(DISC))
