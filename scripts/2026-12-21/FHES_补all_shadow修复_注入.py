# -*- coding: utf-8 -*-
"""FHES 补 all shadow 修复 · bytes 层单点注入（仅 CLI）。
在页面加载的 shadow 自动跑处补 shadow('all',mid,'A')，写 all~me~A 权威缓存。
锚点唯一，行尾保真（原地增词：裸LF/裸CR/CRLF 均不变），写盘前全断言。"""
import hashlib, os

SRC = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
raw = open(SRC, "rb").read()
before_md5 = hashlib.md5(raw).hexdigest()[:8]
def le(b):
    c = b.count(b"\r\n")
    return (b.count(b"\n") - c, b.count(b"\r") - c, c)
before_le = le(raw)
assert before_md5 == "1ada4a5c", "source fingerprint changed: " + before_md5

old = b"if(h){ try{var mid=(typeof algoCurMid==='function')?algoCurMid():'me'; shadow('personal',mid,'A');}catch(e){} clearInterval(t); }"
new = b"if(h){ try{var mid=(typeof algoCurMid==='function')?algoCurMid():'me'; shadow('personal',mid,'A'); shadow('all',mid,'A');}catch(e){} clearInterval(t); }"
assert raw.count(old) == 1, "anchor count != 1: %d" % raw.count(old)
assert raw.count(new) == 0, "already injected"

out = raw.replace(old, new, 1)

# 行尾保真：原地增词，三类行尾计数全不变
after_le = le(out)
assert after_le == before_le, "line endings changed: %s -> %s" % (before_le, after_le)
assert out.count(b"shadow('all',mid,'A')") == 1

tmp = SRC + ".tmp_inject"
open(tmp, "wb").write(out)
os.replace(tmp, SRC)

print("INJECT_OK")
print("md5 %s -> %s" % (before_md5, hashlib.md5(out).hexdigest()[:8]))
print("size %d -> %d (+%d)" % (len(raw), len(out), len(out) - len(raw)))
print("line endings (bareLF,bareCR,CRLF) %s -> %s" % (before_le, after_le))
