# -*- coding: utf-8 -*-
"""FHES CORS 预检 401 根因修复 · bytes 层注入
在 handler 的 `const method = req.method;` 之后前置统一 OPTIONS 204 放行。
唯一锚点 + CRLF 保真 + 写盘前断言。仅改 relay server.js。
"""
import hashlib, os

SRC = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js"

CRLF = b"\r\n"
ANCHOR = b"  const method = req.method;" + CRLF
INSERT = (
    b"  if (method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return; } "
    b"// __FHES_CORS_PREFLIGHT_EARLY_V1__" + CRLF
)

def stat(b):
    c = b.count(CRLF)
    return (len(b), b.count(b"\n") - c, b.count(b"\r") - c, c)

with open(SRC, "rb") as f:
    raw = f.read()

before_md5 = hashlib.md5(raw).hexdigest()[:8]
before = stat(raw)

assert before_md5 == "dcfcefa5", "baseline md5 mismatch: " + before_md5
assert raw.count(ANCHOR) == 1, "anchor not unique: %d" % raw.count(ANCHOR)
assert raw.count(b"__FHES_CORS_PREFLIGHT_EARLY_V1__") == 0, "already injected"
assert b"\n" in raw and before[1] == 0 and before[2] == 0, "expected pure CRLF baseline"

# 注入：锚点后插入一行
out = raw.replace(ANCHOR, ANCHOR + INSERT, 1)
after = stat(out)

assert len(out) == len(raw) + len(INSERT), "size delta mismatch"
assert after[1] == before[1] and after[2] == before[2], "bare LF/CR changed"
assert after[3] == before[3] + 1, "CRLF should grow exactly by 1"
assert out.count(b"__FHES_CORS_PREFLIGHT_EARLY_V1__") == 1, "marker count"

with open(SRC, "wb") as f:
    f.write(out)

after_md5 = hashlib.md5(out).hexdigest()[:8]
print("INJECTED %s -> %s" % (before_md5, after_md5))
print("size %d -> %d (+%d)" % (before[0], after[0], len(INSERT)))
print("stat before(md5/size/bareLF/bareCR/CRLF)", before_md5, before)
print("stat after ", after_md5, after)
