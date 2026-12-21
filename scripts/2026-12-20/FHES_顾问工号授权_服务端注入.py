# -*- coding: utf-8 -*-
"""顾问工号授权 · relay server.js bytes 层注入（全 CRLF 保真）
复用 /api/advisor/bind 的云端 profiles 查码 + ADVISOR_UID_ALLOWLIST 白名单，
新增 __p3ResolveAdvisorCode(to, ck)：仅 6 位工号格式才解析为顾问 UID；UID/self/me 原样返回。
consent POST / revoke / GET 三处入参经该函数后再走既有 key 匹配逻辑；授权校验链零改。
"""
import sys

P = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js'
b = open(P, 'rb').read()
orig_len = len(b)

def B(s):
    return s.encode('utf-8')

def rep(old, new, tag):
    global b
    c = b.count(old)
    if c != 1:
        print('FAIL anchor %s count=%d' % (tag, c)); sys.exit(1)
    b = b.replace(old, new, 1)
    print('OK  anchor %s (+%d B)' % (tag, len(new) - len(old)))

# ---- 1) 新增解析 helper（插在 __p3Hash 之后）----
anchor_hash = B('function __p3Hash(v) { return __phiHash(v); }\r\n')
helper_lines = [
    'function __p3Hash(v) { return __phiHash(v); }',
    '// ===== __FHES_ADVISOR_STAFF_V1__ 顾问工号(6位 consultant_code) -> 顾问 UID 解析 =====',
    '// 复用 /api/advisor/bind 的权威查码口径：云端 profiles consultant_code + role 双过滤、limit=2、恰好1行；',
    '// 再经 ADVISOR_UID_ALLOWLIST 白名单纵深防御。非 6 位工号格式一律原样返回（兼容历史直接填 UID / self / me）。',
    'async function __p3ResolveAdvisorCode(to, ck) {',
    "  var s = String(to == null ? '' : to).trim();",
    "  if (s === 'self' || s === 'me' || !/^[A-Z0-9]{6}$/.test(s)) return { to: s };",
    '  var rows = null;',
    '  try {',
    "    rows = await cloudReq('profiles?select=id,role,consultant_code&consultant_code=eq.' + encodeURIComponent(s) + '&role=eq.consultant&limit=2', 'GET');",
    '  } catch (e) {',
    "    __p3Audit('advisor_code_lookup_failed', ck, ck, { code_hash: __p3Hash(s), err: String(e && e.message || e).slice(0, 120) });",
    "    return { err: 'advisor_code_lookup_failed', status: 502 };",
    '  }',
    '  if (!Array.isArray(rows)) rows = [];',
    "  if (rows.length === 0) { __p3Audit('advisor_code_invalid', ck, ck, { code_hash: __p3Hash(s) }); return { err: 'invalid_advisor_code', status: 400 }; }",
    "  if (rows.length >= 2) { __p3Audit('advisor_code_ambiguous', ck, ck, { code_hash: __p3Hash(s) }); return { err: 'ambiguous_advisor_code', status: 409 }; }",
    '  var uid = rows[0] && rows[0].id;',
    "  if (!uid) { __p3Audit('advisor_code_invalid', ck, ck, { code_hash: __p3Hash(s) }); return { err: 'invalid_advisor_code', status: 400 }; }",
    '  if (ADVISOR_UID_ALLOWLIST && ADVISOR_UID_ALLOWLIST.indexOf(String(uid)) < 0) {',
    "    __p3Audit('advisor_code_not_allowlisted', ck, ck, { code_hash: __p3Hash(s) });",
    "    return { err: 'advisor_not_allowlisted', status: 403 };",
    '  }',
    "  __p3Audit('advisor_code_resolved', ck, ck, { code_hash: __p3Hash(s) });",
    '  return { to: String(uid) };',
    '}',
]
helper = B('\r\n'.join(helper_lines) + '\r\n')
rep(anchor_hash, helper, 'helper')

# ---- 2) POST consent：回调改 async + to 解析 ----
old_post = B('\r\n'.join([
    '    readBody(req, function(body){',
    '        try {',
    '          body = body || {};',
    '          var v = __p3ConsentBody(body, false);',
    "          if (v.err) { send(res, 400, { ok: 0, err: v.err }); resolve(); return; }",
    '          var to = v.to;',
    "          if (to === 'self' || to === 'me') to = String(ck);",
    '          var key = __p3Key(ck, to);',
]))
new_post = B('\r\n'.join([
    '    readBody(req, async function(body){',
    '        try {',
    '          body = body || {};',
    '          var v = __p3ConsentBody(body, false);',
    "          if (v.err) { send(res, 400, { ok: 0, err: v.err }); resolve(); return; }",
    '          var to = v.to;',
    "          if (to === 'self' || to === 'me') to = String(ck);",
    '          var _rr = await __p3ResolveAdvisorCode(to, ck);',
    '          if (_rr.err) { send(res, _rr.status || 400, { ok: 0, err: _rr.err }); resolve(); return; }',
    '          to = _rr.to;',
    '          var key = __p3Key(ck, to);',
]))
rep(old_post, new_post, 'post_consent')

# ---- 3) revoke：回调改 async + to 解析 ----
old_rev = B('\r\n'.join([
    '    readBody(req, function(body){',
    '        try {',
    '          body = body || {};',
    '          var to = body.grant_to || body.consent_to || String(ck);',
    "          if (to === 'self' || to === 'me') to = String(ck);",
    '          var key = __p3Key(ck, to);',
]))
new_rev = B('\r\n'.join([
    '    readBody(req, async function(body){',
    '        try {',
    '          body = body || {};',
    '          var to = body.grant_to || body.consent_to || String(ck);',
    "          if (to === 'self' || to === 'me') to = String(ck);",
    '          var _rr = await __p3ResolveAdvisorCode(to, ck);',
    '          if (_rr.err) { send(res, _rr.status || 400, { ok: 0, err: _rr.err }); resolve(); return; }',
    '          to = _rr.to;',
    '          var key = __p3Key(ck, to);',
]))
rep(old_rev, new_rev, 'revoke')

# ---- 4) GET consent：to 解析（__p3Route 本身是 async，直接 await）----
old_get = B('\r\n'.join([
    '    var to = (query && query.grant_to) || String(caller);',
    '    var c = __p3LoadConsent(ck, to);',
]))
new_get = B('\r\n'.join([
    '    var to = (query && query.grant_to) || String(caller);',
    '    var _rr = await __p3ResolveAdvisorCode(to, ck);',
    '    if (_rr.err) { send(res, _rr.status || 400, { ok: 0, err: _rr.err }); return; }',
    '    to = _rr.to;',
    '    var c = __p3LoadConsent(ck, to);',
]))
rep(old_get, new_get, 'get_consent')

# ---- 行尾与语法自检 ----
crlf = b.count(b'\r\n'); lf = b.count(b'\n') - crlf; cr = b.count(b'\r') - crlf
print('LINE_END CRLF=%d loneLF=%d loneCR=%d' % (crlf, lf, cr))
if lf != 0 or cr != 0:
    print('FAIL line ending polluted'); sys.exit(1)

open(P, 'wb').write(b)
print('WROTE %s : %d -> %d B (+%d)' % (P, orig_len, len(b), len(b) - orig_len))
