# -*- coding: utf-8 -*-
"""阶段A补丁2：sanitizeDeid 异常须返回400而非崩溃进程。幂等。"""
import io
P = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\fhes-model-svc\server.js"
MARK = "__FHES_DEID_TRYCATCH_V1__"
with io.open(P, "r", encoding="utf-8", newline="") as f: s = f.read()
EOL = "\r\n" if s.count("\r\n") > (s.count("\n") - s.count("\r\n")) else "\n"
if MARK in s:
    print("already patched, skip"); raise SystemExit(0)
old = EOL.join([
    "    // __FHES_DEID_PROMPT_V1__：脱敏画像第2层校验 + 纳入缓存指纹",
    "    var deid = sanitizeDeid(body.deidProfile || null);",
    "    body.__deidNorm = deid.norm ? deidHash(deid.norm) : '';"
])
assert old in s, "anchor missing"
new = EOL.join([
    "    // " + MARK + "：脱敏画像第2层校验（异常须返回400，不得崩溃进程）",
    "    var deid;",
    "    try {",
    "      deid = sanitizeDeid(body.deidProfile || null);",
    "      body.__deidNorm = deid.norm ? deidHash(deid.norm) : '';",
    "    } catch(_de) {",
    "      send(res, 400, err('BAD_DEID_PROFILE', String(_de && _de.message || _de), tid)); return;",
    "    }"
])
s = s.replace(old, new, 1)
with io.open(P, "w", encoding="utf-8", newline="") as f: f.write(s)
print("patched; CRLF=%d bareLF=%d" % (s.count("\r\n"), s.count("\n") - s.count("\r\n")))
