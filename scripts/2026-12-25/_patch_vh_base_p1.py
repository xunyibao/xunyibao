# -*- coding: utf-8 -*-
"""字节安全注入 P1 视口基准稳态 CSS（单行纯追加，零改既有代码/行尾）。"""
import hashlib, sys

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
CSS = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_vh_base_p1.css"

def md5(b): return hashlib.md5(b).hexdigest()[:8]

raw = open(CLI, "rb").read()
css_one = " ".join(open(CSS, encoding="utf-8").read().strip().splitlines())
blk = '<style id="chVhBaseP1Css">' + css_one + '</style>'
s = raw.decode("utf-8")

assert s.count(blk) == 0, "P1 块已在链，拒绝重复注入"
assert 'id="chVhBaseP1Css"' not in s, "P1 id 已存在"
pos = s.rfind("</html>")
assert pos > 2000000, "末尾 </html> 定位异常"
out = s[:pos] + blk + s[pos:]
ob = out.encode("utf-8")

# 行尾零漂移断言
def le(b):
    crlf = b.count(b"\r\n"); lf = b.count(b"\n"); cr = b.count(b"\r")
    return (crlf, lf - crlf, cr - crlf)
assert le(ob) == le(raw), "行尾漂移 %s -> %s" % (le(raw), le(ob))
disc = "仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")
assert ob.count(disc) == raw.count(disc), "免责计数漂移"

open(CLI, "wb").write(ob)
print("BEFORE", md5(raw), len(raw))
print("AFTER ", md5(ob), len(ob), "+%dB" % (len(ob) - len(raw)))
print("LINE_END", le(ob), "DISCLAIMER", ob.count(disc))
print("BLOCK", blk)
