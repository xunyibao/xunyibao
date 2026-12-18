# -*- coding: utf-8 -*-
"""FHES 阶段A：脱敏特征向量入云。精确注入，保真行尾，幂等，锚点校验。"""
import io, os, sys, hashlib

ROOT = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包"
RELAY = os.path.join(ROOT, "_publish_relay_newcloud", "server.js")
MSRV  = os.path.join(ROOT, "fhes-model-svc", "server.js")
MPRO  = os.path.join(ROOT, "fhes-model-svc", "prompts.js")

MARK = {
    "relay_helper": "__FHES_DEID_RELAY_V1__",
    "relay_recommend": "__FHES_DEID_RECOMMEND_V1__",
    "model_sanitize": "__FHES_DEID_SANITIZE_V1__",
    "model_cache": "__FHES_DEID_CACHE_V1__",
    "model_prompt": "__FHES_DEID_PROMPT_V1__",
}

def rd(p):
    with io.open(p, "r", encoding="utf-8", newline="") as f: return f.read()
def wr(p, s):
    with io.open(p, "w", encoding="utf-8", newline="") as f: f.write(s)
def nl_of(s):
    crlf = s.count("\r\n"); lf = s.count("\n") - crlf
    return "CRLF" if crlf and not lf else ("LF" if lf and not crlf else "MIX(CRLF=%d,LF=%d)" % (crlf, lf))
def EOL(s): return "\r\n" if s.count("\r\n") > (s.count("\n") - s.count("\r\n")) else "\n"

# ---------- 1. model server.js ----------
ms = rd(MSRV); ms_eol = EOL(ms); ms_nl = nl_of(ms)
if MARK["model_sanitize"] in ms and MARK["model_cache"] in ms:
    print("[model server] already injected, skip")
else:
    assert "function stableAnswers(body){ return body.answers || {}; }" in ms, "anchor stableAnswers missing"
    sanitize_block = ms_eol.join([
        "",
        "// ===== FHES 脱敏画像校验（阶段A, "+MARK["model_sanitize"]+") ====",
        "// 纵深防御第2层：白名单字段 + 字符串截断 + 枚举钳制；白名单外字段整体拒绝，绝不入提示词/缓存。",
        "var DEID_TOPLVL = {schema:1,purpose:1,assess:1,features:1,disease:1,journey:1};",
        "var DEID_STR_MAX = 120;",
        "function _deidStr(v){ return String(v == null ? '' : v).slice(0, DEID_STR_MAX); }",
        "function _deidNum(v){ var n = Number(v); return isFinite(n) ? Math.round(n) : 0; }",
        "function _deidArr(a, fields, cap){",
        "  if (!Array.isArray(a)) return [];",
        "  var capn = Math.min(a.length, cap || 50), out = [];",
        "  for (var i = 0; i < capn; i++){",
        "    var it = a[i] || {}, o = {};",
        "    for (var k = 0; k < fields.length; k++){",
        "      var f = fields[k]; if (!(f in it)) continue;",
        "      var v = it[f];",
        "      if (f === 'verified') o[f] = !!v;",
        "      else if (f === 'score' || f === 'created_at') o[f] = _deidNum(v);",
        "      else if (Array.isArray(v)) o[f] = v.slice(0, 20).map(_deidStr);",
        "      else o[f] = _deidStr(v);",
        "    }",
        "    out.push(o);",
        "  }",
        "  return out;",
        "}",
        "function sanitizeDeid(obj){",
        "  if (obj == null) return { ok:true, profile:null, norm:'' };",
        "  if (typeof obj !== 'object' || Array.isArray(obj)) throw new Error('BAD_DEID_PROFILE type');",
        "  Object.keys(obj).forEach(function(k){ if (!DEID_TOPLVL[k]) throw new Error('BAD_DEID_PROFILE field:' + k); });",
        "  var p = { schema:'FHES_DEID_PROFILE/1', purpose: obj.purpose === 'improvement' ? 'improvement' : 'conclusion' };",
        "  if (obj.assess   != null) p.assess   = _deidArr(obj.assess,   ['test_id','score','tier','action','created_at'], 50);",
        "  if (obj.features != null) p.features = _deidArr(obj.features, ['code','dim','rule'], 50);",
        "  if (obj.disease  != null) p.disease  = _deidArr(obj.disease,  ['source','verified','bound_dims','bound_features'], 30);",
        "  if (obj.journey  != null) p.journey  = _deidArr(obj.journey,  ['action','status','outcome'], 30);",
        "  return { ok:true, profile:p, norm:JSON.stringify(p) };",
        "}",
        "function deidHash(s){ var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h).toString(36); }",
        ""
    ])
    ms = ms.replace("function stableAnswers(body){ return body.answers || {}; }",
                    "function stableAnswers(body){ return body.answers || {}; }" + sanitize_block, 1)
    # cacheKey: append deidNorm
    old_cache = "    d.mid, d.model, d.system, body.role||'self', body.audience||'client', norm].join('~');"
    assert old_cache in ms, "anchor cacheKey return missing"
    new_cache = "    d.mid, d.model, d.system, body.role||'self', body.audience||'client', norm, body.__deidNorm||''].join('~'); // " + MARK["model_cache"]
    ms = ms.replace(old_cache, new_cache, 1)
    # interpret: sanitize + inject into prompt
    old_role = "    const role   = body.role === 'consultant' ? 'consultant' : 'self';\r\n".replace("\r\n", ms_eol)
    old_role = "    const role   = body.role === 'consultant' ? 'consultant' : 'self';" + ms_eol + \
               "    const audience = body.audience === 'internal' ? 'internal' : 'client';"
    assert old_role in ms, "anchor role/audience missing"
    new_role = old_role + ms_eol + ms_eol.join([
        "    // "+MARK["model_prompt"]+"：脱敏画像第2层校验 + 纳入缓存指纹",
        "    var deid = sanitizeDeid(body.deidProfile || null);",
        "    body.__deidNorm = deid.norm ? deidHash(deid.norm) : '';"
    ])
    ms = ms.replace(old_role, new_role, 1)
    old_prompt = "      const p = prompts.buildInterpretPrompt(d, report, {role:role, audience:audience});"
    assert old_prompt in ms, "anchor buildInterpretPrompt missing"
    new_prompt = "      const p = prompts.buildInterpretPrompt(d, report, {role:role, audience:audience, deidProfile:deid.profile});"
    ms = ms.replace(old_prompt, new_prompt, 1)
    wr(MSRV, ms)
    print("[model server] injected, nl=%s -> %s" % (ms_nl, nl_of(ms)))

# ---------- 2. model prompts.js ----------
mp = rd(MPRO); mp_eol = EOL(mp); mp_nl = nl_of(mp)
if MARK["model_prompt"] in mp:
    print("[model prompts] already injected, skip")
else:
    assert "var PROMPT_VERSION = 'IPT/1.0';" in mp, "anchor PROMPT_VERSION missing"
    mp = mp.replace("var PROMPT_VERSION = 'IPT/1.0';", "var PROMPT_VERSION = 'IPT/1.1'; // " + MARK["model_prompt"], 1)
    old_ret = mp_eol.join([
        "  return {",
        "    version: PROMPT_VERSION,",
        "    role: role,",
        "    audience: audience,",
        "    messages: [",
        "      { role: 'system', content: SYSTEM_PROMPT + focus + privacy },",
        "      { role: 'user', content: '请解读以下 FHES 结构化评估结果，输出温和、具体、可执行的中文解读：\\n' + JSON.stringify(data) }",
        "    ]",
        "  };"
    ])
    assert old_ret in mp, "anchor prompt return missing"
    new_ret = mp_eol.join([
        "  var deid = opts.deidProfile || null;",
        "  var uc = '请解读以下 FHES 结构化评估结果，输出温和、具体、可执行的中文解读：\\n' + JSON.stringify(data);",
        "  if (deid) {",
        "    uc += '\\n\\n以下是该客户经脱敏的健康画像摘要（仅作生活方式观察，不含任何身份与原始作答信息）：\\n' + JSON.stringify(deid);",
        "    uc += '\\n请结合这些画像给出更贴合其个人情况的、温和具体可执行的建议；不得据此作诊断、不承诺疗效。';",
        "  }",
        "  return {",
        "    version: PROMPT_VERSION,",
        "    role: role,",
        "    audience: audience,",
        "    deidUsed: !!deid,",
        "    messages: [",
        "      { role: 'system', content: SYSTEM_PROMPT + focus + privacy },",
        "      { role: 'user', content: uc }",
        "    ]",
        "  };"
    ])
    mp = mp.replace(old_ret, new_ret, 1)
    wr(MPRO, mp)
    print("[model prompts] injected, nl=%s -> %s" % (mp_nl, nl_of(mp)))

# ---------- 3. relay server.js ----------
rs = rd(RELAY); rs_eol = EOL(rs); rs_nl = nl_of(rs)
if MARK["relay_helper"] in rs and MARK["relay_recommend"] in rs:
    print("[relay] already injected, skip")
else:
    anchor = "function __p3Hash(v) { return __phiHash(v); }"
    assert anchor in rs, "anchor __p3Hash missing"
    helper = rs_eol.join([
        "",
        "// ===== FHES 脱敏画像 relay 侧过滤（阶段A, "+MARK["relay_helper"]+") ====",
        "// 纵深防御第1层：白名单字段 + 截断 + 钳制，原始 ans/PII 零出域。",
        "function __deidStrRelay(v){ return String(v == null ? '' : v).slice(0, 120); }",
        "function __deidNumRelay(v){ var n = Number(v); return isFinite(n) ? Math.round(n) : 0; }",
        "function __sanitizeDeidRelay(p){",
        "  var SUB = { assess:['test_id','s','score','n','tier','s','action','s','created_at','n'],",
        "    features:['code','s','dim','s','rule','s'],",
        "    disease:['source','s','verified','b','bound_dims','a','bound_features','a'],",
        "    journey:['action','s','status','s','outcome','s'] };",
        "  var out = { schema:'FHES_DEID_PROFILE/1', purpose:(p && p.purpose === 'improvement') ? 'improvement' : 'conclusion' };",
        "  try {",
        "    ['assess','features','disease','journey'].forEach(function(k){",
        "      var arr = p && p[k]; out[k] = [];",
        "      if (!Array.isArray(arr)) return;",
        "      arr.slice(0, 50).forEach(function(it){",
        "        if (!it || typeof it !== 'object') return;",
        "        var o = {}, spec = SUB[k] || [];",
        "        for (var i = 0; i < spec.length; i += 2){",
        "          var f = spec[i], t = spec[i+1]; if (!(f in it)) continue;",
        "          var v = it[f];",
        "          if (t === 'b') o[f] = !!v;",
        "          else if (t === 'n') o[f] = __deidNumRelay(v);",
        "          else if (t === 'a') o[f] = Array.isArray(v) ? v.slice(0,20).map(__deidStrRelay) : [];",
        "          else o[f] = __deidStrRelay(v);",
        "        }",
        "        out[k].push(o);",
        "      });",
        "    });",
        "  } catch(e) {}",
        "  return out;",
        "}",
        ""
    ])
    rs = rs.replace(anchor, anchor + helper, 1)
    old_call = "            var modelOut = await fhesModelProxy('/v1/interpret', { system: body.system || 'personal', answers: {}," + rs_eol + \
                "              mid: body.mid || 'me', model: body.model || 'A', role: body.role || 'advisor', audience: body.audience || 'advisor' });"
    assert old_call in rs, "anchor recommend modelOut call missing"
    new_block = rs_eol.join([
        "            // "+MARK["relay_recommend"]+"：构建脱敏画像替代空作答（原始 ans/PII 零出域）",
        "            var deidProfile = {",
        "              schema: 'FHES_DEID_PROFILE/1', purpose: purpose,",
        "              assess: __p3Rows('assess_timeline', ck).map(function(r){ return { test_id:r.test_id, score:r.score, tier:r.tier, action:r.action, created_at:r.created_at }; }),",
        "              features: (function(){ var a=[]; __p3Rows('features', ck).forEach(function(r){ (r.features||[]).forEach(function(f){ if(f && f.anomaly) a.push({code:f.code, dim:f.dim, rule:f.rule||''}); }); }); return a; })(),",
        "              disease: binds.map(function(b){ return { source:b.source||'unknown', verified:!!b.verified, bound_dims:b.bound_dims||[], bound_features:b.bound_features||[] }; }),",
        "              journey: (purpose === 'improvement') ? __p3Rows('improvement', ck).map(function(r){ return { action:r.action, status:(r.journey||[]).map(function(j){return j.status;}).join(','), outcome:r.outcome||'' }; }) : []",
        "            };",
        "            deidProfile = __sanitizeDeidRelay(deidProfile);",
        "            var modelOut = await fhesModelProxy('/v1/interpret', { system: body.system || 'personal', answers: {},",
        "              mid: 'p3_' + __p3Hash(ck).slice(0,12), model: body.model || 'A', role: body.role || 'advisor', audience: body.audience || 'advisor', deidProfile: deidProfile });"
    ])
    rs = rs.replace(old_call, new_block, 1)
    # audit append deid flag
    old_audit = "            __p3Audit('recommend_done', caller, ck, { purpose: purpose, consent_id: c.consent_id || ''," + rs_eol + \
                "              disease_sources: sources, degraded: degraded, traceId: traceId });"
    assert old_audit in rs, "anchor recommend audit missing"
    new_audit = "            __p3Audit('recommend_done', caller, ck, { purpose: purpose, consent_id: c.consent_id || ''," + rs_eol + \
                "              disease_sources: sources, degraded: degraded, deid:true, deidFields:Object.keys(deidProfile||{}), traceId: traceId });"
    rs = rs.replace(old_audit, new_audit, 1)
    wr(RELAY, rs)
    print("[relay] injected, nl=%s -> %s" % (rs_nl, nl_of(rs)))

print("DONE")
