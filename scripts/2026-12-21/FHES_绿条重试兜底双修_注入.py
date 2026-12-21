# -*- coding: utf-8 -*-
"""FHES 绿条重试兜底双修 · bytes 层四处注入（仅 CLI）。
改动1 gate 兜底 / 改动2 diag 兜底 / 改动3 重试改 force / 改动4 暴露 force 入口。
行尾保真：CRLF +1（改动4 新增 1 行），裸LF/裸CR 不变。唯一锚点，写盘前全断言。
"""
import hashlib, os

SRC = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
CRLF = b"\r\n"

raw = open(SRC, "rb").read()
before_md5 = hashlib.md5(raw).hexdigest()[:8]
def le(b):
    c = b.count(CRLF)
    return (b.count(b"\n") - c, b.count(b"\r") - c, c)
before_le = le(raw)
assert before_md5 == "3e36f33c", "source fingerprint changed: " + before_md5

# ---- 改动1：__FHES_SCORE_GATE 查缓存兜底 ----
a1_old = b"var a=(window.__FHES_MODEL_AUTHORITATIVE||{})[key];"
a1_new = b"var a=(window.__FHES_MODEL_AUTHORITATIVE||{})[key]||(window.__FHES_MODEL_SHADOW||{})[key]; // __FHES_GATE_SHADOW_FALLBACK_V1__"
# ---- 改动2：包装 diag 查缓存兜底 ----
a2_old = b"var a=window.__FHES_MODEL_AUTHORITATIVE[[system,mid,model].join('~')];"
a2_new = b"var a=window.__FHES_MODEL_AUTHORITATIVE[[system,mid,model].join('~')]||(window.__FHES_MODEL_SHADOW||{})[[system,mid,model].join('~')]; // __FHES_DIAG_SHADOW_FALLBACK_V1__"
# ---- 改动3：重试按钮改调 force ----
a3_old = b"if(typeof window.__fhesModelShadow==='function')window.__fhesModelShadow('personal','me','A');"
a3_new = b"if(typeof window.__fhesModelShadowForce==='function')window.__fhesModelShadowForce('personal','me','A');"
# ---- 改动4：暴露 force 入口（新增 1 行 CRLF）----
a4_old = b"  window.__fhesModelShadow=shadow;" + CRLF
a4_new = (b"  window.__fhesModelShadow=shadow;" + CRLF +
          b"  window.__fhesModelShadowForce=function(s,m,x){ var k=[s,m||'me',x||'A'].join('~'); delete done[k]; return shadow(s,m,x); }; // __FHES_SHADOW_FORCE_V1__" + CRLF)

for name, old in [("a1", a1_old), ("a2", a2_old), ("a3", a3_old), ("a4", a4_old)]:
    cnt = raw.count(old)
    assert cnt == 1, "%s anchor count != 1: %d" % (name, cnt)

out = raw
for old, new in [(a1_old, a1_new), (a2_old, a2_new), (a3_old, a3_new), (a4_old, a4_new)]:
    assert out.count(old) == 1, "anchor lost after prior replacement"
    out = out.replace(old, new, 1)

# 行尾保真：裸LF/裸CR 不变，CRLF 精确 +1（改动4）
after_le = le(out)
assert after_le[0] == before_le[0], "bareLF changed: %s -> %s" % (before_le, after_le)
assert after_le[1] == before_le[1], "bareCR changed: %s -> %s" % (before_le, after_le)
assert after_le[2] == before_le[2] + 1, "CRLF should +1: %s -> %s" % (before_le, after_le)

# 四处标记在线
for marker in [b"__FHES_GATE_SHADOW_FALLBACK_V1__", b"__FHES_DIAG_SHADOW_FALLBACK_V1__",
               b"__FHES_SHADOW_FORCE_V1__"]:
    assert out.count(marker) == 1, "marker missing: " + marker.decode()
assert out.count(b"window.__fhesModelShadowForce('personal','me','A')") == 1

tmp = SRC + ".tmp_inject"
open(tmp, "wb").write(out)
os.replace(tmp, SRC)

print("INJECT_OK")
print("md5 %s -> %s" % (before_md5, hashlib.md5(out).hexdigest()[:8]))
print("size %d -> %d (+%d)" % (len(raw), len(out), len(out) - len(raw)))
print("line endings bareLF/bareCR/CRLF %s -> %s" % (before_le, after_le))
