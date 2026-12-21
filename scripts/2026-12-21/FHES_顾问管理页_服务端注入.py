# -*- coding: utf-8 -*-
"""FHES 顾问管理页 · 服务端注入：新增 GET /api/advisor/roster 只读聚合接口。CRLF 保真，唯一锚点。"""
import sys, hashlib

SERVER = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js"

MARK = "__FHES_ADVISOR_ROSTER_V1__"

# 注入块：插在 /api/admin/accounts 端点结束（assess/clear 之前）。
# 用 adminGate 鉴权；云端 profiles 权威名册 + 本地 consultant_accounts 补充 + advisor_of 统计。
BLOCK = (
"  // ===== " + MARK + " 顾问名册只读聚合（管理查看；adminGate 保护，匿名 403 不泄露存在性）=====\r\n"
"  if (method === 'GET' && url === '/api/advisor/roster') {\r\n"
"    var _agR = await adminGate(req);\r\n"
"    if (!_agR.ok) { send(res, 403, { ok: 0, err: 'forbidden' }); return; }\r\n"
"    var _advMap = {};\r\n"
"    // 云端 profiles：顾问身份权威名册（anon publishableKey 可读，client-JWT 代理增强）\r\n"
"    var _profOk = false;\r\n"
"    try {\r\n"
"      var _pr = await w3CloudReq('profiles?select=id,role,consultant_code,phone&limit=200', 'GET', undefined, _agR.token);\r\n"
"      if (_pr && _pr.ok) {\r\n"
"        var _rows = null; try { _rows = JSON.parse(_pr.text); } catch (e) { _rows = null; }\r\n"
"        if (Array.isArray(_rows)) {\r\n"
"          _rows.forEach(function (p) {\r\n"
"            if (!p || !p.id) return;\r\n"
"            _advMap[String(p.id)] = {\r\n"
"              uid: String(p.id), code: String(p.consultant_code || ''),\r\n"
"              role: String(p.role || 'consultant'), phone: String(p.phone || ''),\r\n"
"              name: '', status: 'active', boundClients: 0, whitelisted: false, src: 'profiles'\r\n"
"            };\r\n"
"          });\r\n"
"          _profOk = true;\r\n"
"        }\r\n"
"      }\r\n"
"    } catch (e) {}\r\n"
"    // 本地账号镜像补充 name/status/role（profiles 无这些字段）\r\n"
"    Object.keys(DB.consultant_accounts || {}).forEach(function (k) {\r\n"
"      var a = DB.consultant_accounts[k] || {}; var uid = String(a.uid || a.id || k);\r\n"
"      if (!_advMap[uid]) _advMap[uid] = { uid: uid, code: String(a.consultant_code || ''),\r\n"
"        role: String(a.role || 'consultant'), phone: String(a.phone || ''), name: '', status: 'active',\r\n"
"        boundClients: 0, whitelisted: false, src: 'local' };\r\n"
"      var m = _advMap[uid];\r\n"
"      m.name = String(a.name || a.username || m.name || '');\r\n"
"      m.status = String(a.status || m.status || 'active');\r\n"
"      if (a.phone) m.phone = String(a.phone);\r\n"
"      if (a.role && a.role !== 'consultant') m.role = String(a.role);\r\n"
"    });\r\n"
"    // 绑定客户统计：advisor_of[客户uid].advisor === 顾问uid\r\n"
"    Object.keys(DB.advisor_of || {}).forEach(function (ck) {\r\n"
"      var a = DB.advisor_of[ck] || {}; var adv = String(a.advisor || '');\r\n"
"      if (adv && _advMap[adv]) _advMap[adv].boundClients++;\r\n"
"    });\r\n"
"    // 白名单标记\r\n"
"    Object.keys(_advMap).forEach(function (uid) {\r\n"
"      _advMap[uid].whitelisted = !!(ADVISOR_UID_ALLOWLIST && ADVISOR_UID_ALLOWLIST.indexOf(uid) >= 0);\r\n"
"    });\r\n"
"    var _list = Object.keys(_advMap).map(function (k) { return _advMap[k]; });\r\n"
"    _list.sort(function (a, b) { return String(a.code || a.uid).localeCompare(String(b.code || b.uid)); });\r\n"
"    send(res, 200, { ok: 1, advisors: _list, count: _list.length, source: _profOk ? 'profiles' : 'local', degraded: !_profOk });\r\n"
"    return;\r\n"
"  }\r\n"
"\r\n"
)

ANCHOR = "  if (method === 'POST' && url === '/api/assess/clear') {"

def main():
    b = open(SERVER, "rb").read()
    if b.count(MARK.encode()) >= 1:
        print("ALREADY_INJECTED; abort"); sys.exit(2)
    a = ANCHOR.encode()
    if b.count(a) != 1:
        print("ANCHOR_NOT_UNIQUE count=%d; abort" % b.count(a)); sys.exit(3)
    nb = b.replace(a, BLOCK.encode() + a, 1)
    open(SERVER, "wb").write(nb)
    print("INJECTED", MARK)
    print("md5", hashlib.md5(nb).hexdigest(), "bytes", len(nb))

if __name__ == "__main__":
    main()
