# -*- coding: utf-8 -*-
"""创业者工作台调整（2026-12-24）：
1) 人生四象限融合视图默认打开并应用（包装 renderL3WorkbenchTab，将 l3dHumanQuad 抽屉置 open）
2) 依附件《FHES 精力管理手册 v1.0》合规转译，新增「精力管理」独立追加块（默认打开）。
字节安全：单次 read-bytes -> 精确 replace -> write-bytes；新增脚本单行，行尾零漂移。
纯本地 localStorage 单键 fhes_energy_mgmt_<mid>，不进主链/不改算法/不写业务真值键/不接支付/不露价。
"""
import hashlib

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.energy_baseline_20261224/cli_index.html"
JS = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_energy_block.js"
raw = open(BASE, "rb").read()
s = raw.decode("utf-8")
base_md5 = hashlib.md5(raw).hexdigest()[:8]
assert base_md5 == "f6e502fa", "基线指纹异常 " + base_md5

js_src = open(JS, "r", encoding="utf-8").read()
js_oneline = " ".join(js_src.splitlines())
assert "\n" not in js_oneline and "\r" not in js_oneline
BLOCK = '<script id="fhesEnergyMgmtBlock">' + js_oneline + '</script>'
assert "\n" not in BLOCK and "\r" not in BLOCK, "新增块含裸换行"

ANCHOR = "</script></html>"
assert s.count(ANCHOR) == 1, "锚点计数异常 " + str(s.count(ANCHOR))
new_s = s.replace(ANCHOR, "</script>" + BLOCK + "</html>", 1)

# 行尾零漂移
assert new_s.count("\r\n") == s.count("\r\n"), "CRLF 漂移"
assert (new_s.count("\n") - new_s.count("\r\n")) == (s.count("\n") - s.count("\r\n")), "裸LF 漂移"
assert (new_s.count("\r") - new_s.count("\r\n")) == (s.count("\r") - s.count("\r\n")), "裸CR 漂移"

# 红线词 / 价格 / 体系词 / 医学机制词 零增
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢"]
for b in BAD:
    d = new_s.count(b) - s.count(b)
    assert d <= 0, "禁用词/机制词增量异常 %s +%d" % (b, d)

out = new_s.encode("utf-8")
open(CLI, "wb").write(out)
print("PATCH OK", base_md5, "->", hashlib.md5(out).hexdigest()[:8], len(out), "DELTA", len(out)-len(raw))
c = new_s.count("\r\n"); l = new_s.count("\n"); cr = new_s.count("\r")
print("CRLF=%d bareLF=%d bareCR=%d DISC=%d" % (c, l-c, cr-c, new_s.count("仅为生活方式自我观察参考，不构成医学或心理诊断。")))
print("BLOCK_BYTES", len(BLOCK.encode("utf-8")))
