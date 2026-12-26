# -*- coding: utf-8 -*-
"""线上运行态只读取证快照（脱敏，不含 uid/手机号/授权明细/密钥）。
产出 online-state/2026-12-27/runtime_snapshot.json 供 GitHub 入库。
"""
import urllib.request, urllib.error, hashlib, http.cookiejar, json, os, re, datetime

WS = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25"
OUT = os.path.join(WS, "online-state", "2026-12-27")
os.makedirs(OUT, exist_ok=True)

CLI_BASE = "https://xunyibao-advisor-workbench.app.workbuddy.host"
ADV_BASE = "https://xunyibao-test.app.workbuddy.host"
MODEL_BASE = "https://fhes-model-svc.app.workbuddy.host"

def session():
    cj = http.cookiejar.CookieJar()
    return cj, urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

def get(op, url, headers=None):
    h = {"Origin": url.split("/", 3)[0] + "//" + url.split("/", 3)[2]}
    if headers: h.update(headers)
    return op.open(urllib.request.Request(url, headers=h), timeout=30)

def md5(b): return hashlib.md5(b).hexdigest()
def sha1(b): return hashlib.sha1(b).hexdigest()
def eol(b):
    crlf = b.count(b"\r\n")
    return {"crlf": crlf, "bare_lf": b.count(b"\n") - crlf, "bare_cr": b.count(b"\r") - crlf}

snap = {
    "captured_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
    "captured_by": "FHES 线上运行态只读取证（星衡）",
    "sensitive_policy": "脱敏：不含 uid / 手机号 / 授权明细 / 模型密钥 / PAT；仅存指纹、字节、版本、行数、HTTP 状态",
    "clouds": {},
}

# ---------- CLI 客户端 ----------
cj, op = session()
cli_url = CLI_BASE + "/?sharecode=VKBTMFSNEY"
r = get(op, cli_url)
b = r.read()
cli_text = b.decode("utf-8", "replace")
disclaimer = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
js_srcs = re.findall(r'<script[^>]+src=["\']([^"\']+\.js[^"\']*)["\']', cli_text)
snap["clouds"]["cli"] = {
    "role": "客户端（静态槽位）",
    "entry": cli_url,
    "appId": "wbapp_lrDReXkYidh0zgWetbmYVG",
    "domainPrefix": "xunyibao-client",
    "entryHtml": "index.html",
    "sandbox": "bf417f7ee2164cf497578ccdce7d7255",
    "http_status": r.status,
    "md5": md5(b)[:8], "md5_full": md5(b), "bytes": len(b),
    "git_blob_sha1": sha1(b"blob " + str(len(b)).encode() + b"\0" + b),
    "eol": eol(b),
    "disclaimer_count": cli_text.count(disclaimer),
    "external_js_count": len(js_srcs),
    "external_js": js_srcs,
    "patch_markers": {
        "__FHES_ACCT_REBIND_V1__": b.count(b"__FHES_ACCT_REBIND_V1__"),
        "__chRolePullFixDone": b.count(b"__chRolePullFixDone"),
    },
}

# ---------- ADV 顾问端 + relay ----------
cj, op = session()
adv_url = ADV_BASE + "/?sharecode=7JURFAAY5E"
r = get(op, adv_url)
b = r.read()
snap["clouds"]["adv_relay"] = {
    "role": "顾问端 + relay（整目录 node 槽位）",
    "entry": adv_url,
    "appId": "wbapp_VTpCS5dkUaWmo6a6m2t7S9",
    "sandbox": "d494650417ac4790bdcaee3b3b25da8a",
    "http_status": r.status,
    "adv_md5": md5(b)[:8], "adv_md5_full": md5(b), "adv_bytes": len(b),
}
# bootinfo
r = get(op, ADV_BASE + "/api/bootinfo")
boot = json.loads(r.read().decode("utf-8", "replace"))
snap["clouds"]["adv_relay"]["bootinfo"] = boot
# /api/users 脱敏摘要（只统计行数与绑定字段存在性，不含 uid/值）
r = get(op, ADV_BASE + "/api/users")
us = json.loads(r.read().decode("utf-8", "replace"))
bound_cnt = sum(1 for v in us.values() if isinstance(v, dict) and v.get("bound_advisor_id"))
snap["clouds"]["adv_relay"]["users_summary"] = {
    "http_status": r.status, "user_count": len(us), "bound_count": bound_cnt,
}
# 匿名 consent 越权拒绝验证
try:
    r = get(op, ADV_BASE + "/api/fhes/consent?customer_key=anonymous&grant_to=anonymous")
    snap["clouds"]["adv_relay"]["anon_consent_status"] = r.status
except urllib.error.HTTPError as e:
    snap["clouds"]["adv_relay"]["anon_consent_status"] = e.code

# 12 个外链 JS 凭 CLI 域 __wb_rsc Cookie 放行核对
cj_c, op_c = session()
get(op_c, cli_url)  # 取 CLI 域 __wb_rsc Cookie
js_checks = []
for s in snap["clouds"]["cli"]["external_js"]:
    path = s.split("?")[0]
    try:
        rr = get(op_c, CLI_BASE + "/" + path)
        jb = rr.read()
        js_checks.append({"path": path, "http": rr.status, "md5": md5(jb)[:8], "bytes": len(jb)})
    except Exception as e:
        js_checks.append({"path": path, "error": str(e)[:80]})
snap["external_js_check"] = {"count": len(js_checks), "ok": sum(1 for x in js_checks if x.get("http") == 200), "items": js_checks}

# ---------- 模型云（近轮零改，注明在线访问策略） ----------
snap["clouds"]["model"] = {
    "role": "模型云（node 独立应用）",
    "entry": MODEL_BASE + "/?sharecode=M4RPGIZME6",
    "appId": "tAnCM5F402F3Ri2f2fqsZG",
    "note": "在线访问需 __wb_rsc Cookie + x-fhes-model-key 头；本轮只读取证不触碰，指纹沿用本地真源与远端逐 blob 全等态",
    "local_source_md5": {
        "server.js": "265771a0", "xyzmap.js": "1497b4f6",
        "concepts.js": "24f45e9b", "actions.js": "d08af67a",
    },
    "github_path": "model-server/",
}

p = os.path.join(OUT, "runtime_snapshot.json")
json.dump(snap, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("SNAPSHOT", p, os.path.getsize(p), "bytes")
print("CLI", snap["clouds"]["cli"]["md5"], snap["clouds"]["cli"]["bytes"], "EOL", snap["clouds"]["cli"]["eol"])
print("ADV", snap["clouds"]["adv_relay"]["adv_md5"], snap["clouds"]["adv_relay"]["adv_bytes"])
print("BOOT", json.dumps(boot, ensure_ascii=False))
print("USERS", json.dumps(snap["clouds"]["adv_relay"]["users_summary"]))
print("ANON_CONSENT", snap["clouds"]["adv_relay"]["anon_consent_status"])
print("EXT_JS", snap["external_js_check"]["ok"], "/", snap["external_js_check"]["count"])
