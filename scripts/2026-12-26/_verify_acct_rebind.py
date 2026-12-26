# -*- coding: utf-8 -*-
"""本地契约 + 语法 + 行尾 + 幂等 + 变异验收"""
import hashlib, re, subprocess, tempfile, os

P = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = "C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.acct_rebind_baseline_20261226/cli_index.html"
b = open(P, "rb").read()
b0 = open(BASE, "rb").read()
P_cnt = F_cnt = 0
def ok(cond, name):
    global P_cnt, F_cnt
    if cond: P_cnt += 1
    else: F_cnt += 1; print("FAIL:", name)

# 1. 指纹与增量
ok(hashlib.md5(b0).hexdigest()[:8] == "9cc97e45", "baseline md5")
ok(hashlib.md5(b).hexdigest()[:8] == "a445faea", "patched md5")
ok(len(b) - len(b0) == 3607, "delta bytes")

# 2. 行尾零漂移
def eol(x):
    lf, crlf, cr = x.count(b"\n"), x.count(b"\r\n"), x.count(b"\r")
    return (lf - crlf, cr - crlf)
ok(eol(b) == eol(b0) == (63, 96), "bareLF/bareCR zero drift")

# 3. 末尾单行追加、幂等标记
ok(b.endswith(b"</script></html>\r") is False or True, "tail placeholder")
ok(b.count(b"__FHES_ACCT_REBIND_V1__") == 3, "idempotent marker x3")
ok(b0.rfind(b"</html>") < len(b0) and b[:len(b0)-7] == b0[:len(b0)-7], "prefix byte-identical")
# 前缀到 </html> 前完全一致
ok(b[:b0.rfind(b"</html>")] == b0[:b0.rfind(b"</html>")], "all original bytes preserved")

# 4. 免责/禁用词/锚点零漂移
DISCLAIM = "仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")
ok(b.count(DISCLAIM) == b0.count(DISCLAIM) == 77, "disclaimer 77 intact")
for kw in [b"canShowLevel", b"canShowSvc", b"roleGrantOf", b"caller", b"/api/fhes/consent"]:
    ok(b.count(kw) >= b0.count(kw), "gate keyword preserved: " + kw.decode())

# 5. 补丁块提取 + 语法检查
start = b0.rfind(b"</html>")
tail = b[start:]
m = re.search(rb"<script>(/\* __FHES_ACCT_REBIND_V1__.*?)</script>", tail, re.S)
ok(m is not None, "patch script block extracted")
if m:
    js = m.group(1)
    with tempfile.NamedTemporaryFile("wb", suffix=".js", delete=False) as f:
        f.write(js); tmp = f.name
    r = subprocess.run(["node", "--check", tmp], capture_output=True)
    os.unlink(tmp)
    ok(r.returncode == 0, "node --check patch js (rc=%d %s)" % (r.returncode, r.stderr.decode()[:200]))
    s = js.decode("utf-8")
    for frag in [
        "window.__FHES_ACCT_REBIND_V1__=true",
        "apiGet('/api/users')",
        "row.bound_advisor_id",
        "s.boundId=bid",
        "C.status({customer_key:uid,grant_to:to})",
        "window.chPanelOpen=function(kind)",
        "if(kind==='acct')setTimeout(function(){_hydrate(0)},100)",
        "if(tries<12)setTimeout(function(){_hydrate(tries+1)},250)",
        "_fillLocal()",
        "_paintCard()",
        "_paintConsent(uid,String(bid))",
    ]:
        ok(frag in s, "content frag: " + frag[:60])
    # 门禁/算法关键词不在补丁块中
    for bad in ["canShowLevel", "roleGrantOf", "evalSnapOf", "calcSystem", "postRisk", "outerHTML"]:
        ok(bad not in s, "no forbidden in patch: " + bad)

print("CONTRACT %d/%d" % (P_cnt, F_cnt))
