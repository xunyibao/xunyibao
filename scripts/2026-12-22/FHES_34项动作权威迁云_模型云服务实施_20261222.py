# -*- coding: utf-8 -*-
"""模型云 server.js + manifest 增量实施：动作模块端点、版本、admin 热更新。锚点唯一，CRLF 保真。"""
import hashlib, os

S = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/fhes-model-svc/server.js'
M = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/fhes-model-svc/model-manifest.json'
b = open(S, 'rb').read()
orig_md5 = hashlib.md5(b).hexdigest()
assert orig_md5 == 'c203d674f56e44cec9b7db722ddbb130', orig_md5

def CRLF(s):
    return s.replace('\r\n', '\n').replace('\n', '\r\n').encode('utf-8')

def rep(old, new, expect=1):
    global b
    ob = old.replace('\n','\r\n').encode('utf-8')
    cnt = b.count(ob)
    assert cnt == expect, ('anchor count', cnt, expect, old[:60])
    b = b.replace(ob, new.replace('\n','\r\n').encode('utf-8'), expect)

# 1) require actions
rep("let temp8 = require('./temp8-core'); // __FHES_TEMP8_CLOUD_V1__ 8点温度算法权威（逐字同源两端）\n",
    "let temp8 = require('./temp8-core'); // __FHES_TEMP8_CLOUD_V1__ 8点温度算法权威（逐字同源两端）\n"
    "let actions = require('./actions'); // __FHES_ACTIONS_CLOUD_V1__ 34项动作推荐唯一权威\n")

# 2) modelPaths 加 actions
rep("    manifest:{file:'model-manifest.json', verKey:'svcVer'}\n",
    "    manifest:{file:'model-manifest.json', verKey:'svcVer'},\n"
    "    actions: {file:'actions.js',       verKey:'actionsVer'}\n")

# 3) BAD_PART 消息
rep("if (!p) return {ok:false, code:'BAD_PART', msg:'part must be surveys|prompts|manifest'};",
    "if (!p) return {ok:false, code:'BAD_PART', msg:'part must be surveys|prompts|manifest|actions'};")

# 4) validateApply actions 分支（插在 manifest 通用校验之前）
anchor = "  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {ok:false, code:'BAD_PAYLOAD', msg:'manifest payload must be object'};"
rep(anchor,
    "  if (part === 'actions'){\n"
    "    if (typeof payload !== 'string' || !payload) return {ok:false, code:'BAD_PAYLOAD', msg:'actions payload must be JS source string'};\n"
    "    let am = {exports:{}};\n"
    "    try { new Function('module','exports', payload)(am, am.exports); }\n"
    "    catch(e){ return {ok:false, code:'BAD_JS', msg:'actions source invalid'}; }\n"
    "    const ax = am.exports || {};\n"
    "    if (ax.VERSION !== newVersion) return {ok:false, code:'VERSION_MISMATCH', msg:'VERSION != newVersion'};\n"
    "    if (!Array.isArray(ax.CASES) || ax.CASES.length !== 34) return {ok:false, code:'BAD_ACTIONS', msg:'CASES must be 34'};\n"
    "    if (!Array.isArray(ax.RULES) || ax.RULES.length !== 34) return {ok:false, code:'BAD_ACTIONS', msg:'RULES must be 34'};\n"
    "    const dist={A:0,B:0,C:0}; ax.CASES.forEach(function(c){ if(c&&dist[c.evidence]!==undefined) dist[c.evidence]++; });\n"
    "    if (dist.A!==7||dist.B!==19||dist.C!==8) return {ok:false, code:'BAD_DIST', msg:'evidence dist mismatch'};\n"
    "    const need=['fillActions','candidatesForSid','recommend']; for(let i=0;i<need.length;i++){ if(typeof ax[need[i]]!=='function') return {ok:false,code:'MISSING_EXPORT',msg:'missing '+need[i]}; }\n"
    "    const anchors=['CH_ME_BAN_BOTH','不构成医学或心理诊断']; const src=String(payload);\n"
    "    for(let i=0;i<anchors.length;i++){ if(src.indexOf(anchors[i])<0) return {ok:false,code:'BOUNDARY_SHRINK',msg:'anchor lost: '+anchors[i]}; }\n"
    "    return {ok:true, text:payload};\n"
    "  }\n" + anchor)

# 5) reloadModules 加 actions 热重载
rep("  prompts = require('./prompts');\n",
    "  prompts = require('./prompts');\n"
    "  try { delete require.cache[require.resolve('./actions')]; actions = require('./actions'); } catch(e){}\n")

# 6) version 回显 actionsVersion
rep("ragVersion:MANIFEST.ragVer||'RAG/1.0',channel:'stable'",
    "ragVersion:MANIFEST.ragVer||'RAG/1.0',actionsVersion:actions.VERSION,actionsDigest:actions.DIGEST,channel:'stable'")

# 7) 新端点：插在 version 端点之后、temp8 之前
anchor2 = "  // __FHES_TEMP8_CLOUD_V1__ 8点温度评分权威 + 脱敏会话摘要（模型云侧，纯计算/append-only）"
rep(anchor2,
    "  // __FHES_ACTIONS_CLOUD_V1__ 34项动作推荐权威端点（只读，合规逻辑在 actions.js，非 LLM）\n"
    "  if (method === 'GET' && u === '/v1/actions/version'){\n"
    "    const dist={A:0,B:0,C:0}; actions.CASES.forEach(function(c){ if(c&&dist[c.evidence]!==undefined) dist[c.evidence]++; });\n"
    "    send(res,200,ok({actionsVersion:actions.VERSION,digest:actions.DIGEST,caseCount:actions.CASES.length,ruleCount:actions.RULES.length,evidence:dist})); return;\n"
    "  }\n"
    "  if (method === 'GET' && u === '/v1/actions/cases'){\n"
    "    send(res,200,ok({actionsVersion:actions.VERSION,digest:actions.DIGEST,cases:actions.CASES,rules:actions.RULES})); return;\n"
    "  }\n"
    "  if (method === 'POST' && u === '/v1/actions/recommend'){\n"
    "    const body = await readBody(req);\n"
    "    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }\n"
    "    const abn = Array.isArray(body.abnormal) ? body.abnormal : (Array.isArray(body.sids) ? body.sids.map(function(s){return {id:s};}) : []);\n"
    "    const items = actions.recommend(abn);\n"
    "    send(res,200,ok({items:items,count:items.length,actionsVersion:actions.VERSION})); return;\n"
    "  }\n" + anchor2)

open(S, 'wb').write(b)
print('server.js written', len(b), 'md5', hashlib.md5(b).hexdigest())

# 8) manifest 加 actionsVer
mb = open(M, 'rb').read()
assert b'"promptVer": "IPT/1.2"' in mb
assert b'"actionsVer"' not in mb
mb = mb.replace(b'  "promptVer": "IPT/1.2",\r\n', b'  "promptVer": "IPT/1.2",\r\n  "actionsVer": "ACT/1.0",\r\n', 1)
assert b'"actionsVer": "ACT/1.0"' in mb
open(M, 'wb').write(mb)
print('manifest written', len(mb), 'md5', hashlib.md5(mb).hexdigest())
