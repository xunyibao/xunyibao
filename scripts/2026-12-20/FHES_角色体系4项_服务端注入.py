# -*- coding: utf-8 -*-
"""角色体系4项落地 · relay server.js 服务端注入（第1项 admin<=3 硬闸 + 第2项 parent_id 归属）
bytes 层精确注入，CRLF 保真，唯一锚点。支持 RELAY_SRC_OVERRIDE 指向临时副本做变异/验证。"""
import os, sys, hashlib

P = os.environ.get('RELAY_SRC_OVERRIDE') or r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\server.js'
EXPECT_MD5 = os.environ.get('RELAY_EXPECT_MD5') or '343b5644d5668eda209f6d01b49077ed'

def E(s):
    return s.encode('utf-8')

def md5(b):
    return hashlib.md5(b).hexdigest()

orig = open(P, 'rb').read()
assert md5(orig) == EXPECT_MD5, 'unexpected source md5: ' + md5(orig)

def rep(b, anchor, new, label, count=1):
    n = b.count(E(anchor))
    assert n == count, '%s anchor count=%d (expect %d)' % (label, n, count)
    return b.replace(E(anchor), E(new), count)

b = orig

# ---------- 第2项-A：freshDB 加 consultant_parent 空集合 ----------
b = rep(b,
    "consultant_accounts: {}, user_login_map: {} };",
    "consultant_accounts: {}, user_login_map: {}, consultant_parent: {} };",
    'freshDB')

# ---------- 第2项-B：reloadModules 启动回载 ----------
b = rep(b,
    "else if (r.collection === 'user_login_map') DB.user_login_map[r.key] = r.data;",
    "else if (r.collection === 'user_login_map') DB.user_login_map[r.key] = r.data;\r\n"
    "    else if (r.collection === 'consultant_parent') DB.consultant_parent[r.key] = r.data;",
    'reload')

# ---------- 第2项-C：启动兜底数组（两处）----------
b = rep(b,
    "['advisor_of', 'cid_uid_map', 'consultant_accounts', 'user_login_map'].forEach(function (k) { if (DB[k] == null) DB[k] = {}; });",
    "['advisor_of', 'cid_uid_map', 'consultant_accounts', 'user_login_map', 'consultant_parent'].forEach(function (k) { if (DB[k] == null) DB[k] = {}; });",
    'fallback', count=1)

# ---------- 第2项-D：管辖 helper（插在 b3CallerOwns 函数之后）----------
anchor_owns = ("function b3CallerOwns(callerUid, ownerUid) {\r\n"
    "  if (!callerUid || !ownerUid) return false;\r\n"
    "  if (String(callerUid) === String(ownerUid)) return true;\r\n"
    "  var a = b3AdvisorOf(ownerUid);\r\n"
    "  return !!(a && String(a.advisor) === String(callerUid));\r\n"
    "}")
helper = [
    "",
    "// ===== \u89d2\u8272\u4f53\u7cfb4\u9879 \u00b7 \u7b2c2\u9879\uff1a\u8d44\u6df1\u987e\u95ee\u7ba1\u987e\u95ee\uff08\u4e59\u65b9\u6848 parent_uid \u5f52\u5c5e\uff09 __FHES_ADVISOR_PARENT_V1__ =====",
    "// \u5f52\u5c5e\u5173\u7cfb\u843d relay \u672c\u5730 DB.consultant_parent\uff1b\u4e91\u7aef users \u8868\u65e0 UPDATE \u7b56\u7565\uff0c\u4e91\u7aef\u8eab\u4efd\u8868\u96f6\u6539\u3002",
    "// \u542b\u4e49\uff1a\u8d44\u6df1\u987e\u95ee\u76d1\u7763\u5e15\u4e0b\u987e\u95ee\uff1b\u987e\u95ee\u53ea\u770b\u81ea\u5df1\u5ba2\u6237\uff1badmin \u5168\u91cf\u3002",
    "function advisorManagedBy(childUid, seniorUid) {",
    "  var _p = (DB.consultant_parent || {})[String(childUid)];",
    "  return !!(_p && String(_p.parent_uid) === String(seniorUid));",
    "}",
    "// \u53ef\u89c1\u5ba2\u6237 uid\uff1a\u672c\u4eba\u7ed1\u5b9a\u5ba2\u6237 + \u5168\u90e8\u5e15\u4e0b\u987e\u95ee\u540d\u4e0b\u5ba2\u6237\uff1b\u65e0\u4eba\u6570\u4e0a\u9650\u3002",
    "function visibleCustomerUids(callerUid) {",
    "  var out = {};",
    "  Object.keys(DB.users || {}).forEach(function (uid) {",
    "    var t = DB.users[uid];",
    "    if (t && t.bound_advisor_id && String(t.bound_advisor_id) === String(callerUid)) out[uid] = 1;",
    "  });",
    "  Object.keys(DB.consultant_parent || {}).forEach(function (childUid) {",
    "    if (!advisorManagedBy(childUid, callerUid)) return;",
    "    Object.keys(DB.users || {}).forEach(function (uid) {",
    "      var t = DB.users[uid];",
    "      if (t && t.bound_advisor_id && String(t.bound_advisor_id) === String(childUid)) out[uid] = 1;",
    "    });",
    "  });",
    "  return Object.keys(out);",
    "}",
]
b = rep(b, anchor_owns, anchor_owns + ''.join('\r\n' + x for x in helper), 'helper')

# ---------- 第2项-E：parent 管理端点（插在 /api/users GET 之前）----------
users_get = "if (method === 'GET' && url === '/api/users') { send(res, 200, DB.users); return; }"
# GET 端点（get/mine）插在 GET 区域 /api/users 之前
ep_get = [
    "",
    "// ===== \u89d2\u8272\u4f53\u7cfb4\u9879 \u00b7 \u7b2c2\u9879 parent \u8bfb\u7aef\u70b9 __FHES_ADVISOR_PARENT_V1__ =====",
    "if (url === '/api/advisor/parent/get' && method === 'GET') {",
    "  var _agG = await adminGate(req);",
    "  if (!_agG.ok) { send(res, 403, {ok:0, err:'forbidden'}); return; }",
    "  send(res, 200, {ok:1, relations: DB.consultant_parent || {}}); return;",
    "}",
    "if (url === '/api/advisor/parent/mine' && method === 'GET') {",
    "  if (!(await verifyUserSession(req, true))) { send(res, 401, {err:'unauthorized'}); return; }",
    "  var _tokM = clientJwtFromReq(req); var _subM = _tokM ? decodeJwtSub(_tokM) : '';",
    "  if (!_subM) { send(res, 401, {err:'unauthorized'}); return; }",
    "  var _mine = Object.keys(DB.consultant_parent || {}).filter(function (c) {",
    "    var p = DB.consultant_parent[c]; return p && String(p.parent_uid) === String(_subM);",
    "  });",
    "  send(res, 200, {ok:1, parent_uid:_subM, children:_mine}); return;",
    "}",
]
b = rep(b, users_get, ''.join('\r\n' + x for x in ep_get) + '\r\n' + users_get, 'parent-get-endpoints')

# POST set 端点插在 POST handler 内 role/promote 之前（复用 readBody 的 body 变量）
promote_anchor = "if (url === '/api/admin/role/promote') {"
ep_set = [
    "",
    "// ===== \u89d2\u8272\u4f53\u7cfb4\u9879 \u00b7 \u7b2c2\u9879 parent \u5199\u7aef\u70b9 __FHES_ADVISOR_PARENT_V1__ =====",
    "if (url === '/api/advisor/parent/set') {",
    "  var _agP = await adminGate(req);",
    "  if (!_agP.ok) { send(res, 403, {ok:0, err:'forbidden'}); return; }",
    "  var _pb = body || {};",
    "  var _child = String(_pb.child_uid == null ? '' : _pb.child_uid).trim();",
    "  var _parent = String(_pb.parent_uid == null ? '' : _pb.parent_uid).trim();",
    "  if (!/^\\d+$/.test(_child) || !/^\\d+$/.test(_parent)) { send(res, 400, {ok:0, err:'bad uid'}); return; }",
    "  if (_child === _parent) { send(res, 400, {ok:0, err:'self parent'}); return; }",
    "  var _childOk = !!(DB.consultant_accounts && DB.consultant_accounts[_child]);",
    "  var _parentOk = !!(DB.consultant_accounts && DB.consultant_accounts[_parent]);",
    "  if (!_childOk || !_parentOk) { send(res, 403, {ok:0, err:'not registered', child:_childOk, parent:_parentOk}); return; }",
    "  var _chain = {}, _cur = _parent, _loops = 0;",
    "  while (_cur && _loops++ < 16) {",
    "    if (_cur === _child) { send(res, 400, {ok:0, err:'cycle'}); return; }",
    "    if (_chain[_cur]) break; _chain[_cur] = 1;",
    "    var _pp = (DB.consultant_parent || {})[_cur];",
    "    _cur = _pp ? String(_pp.parent_uid || '') : '';",
    "  }",
    "  var _rec = { child_uid:_child, parent_uid:_parent, assigned_by:_agP.sub, assigned_at:Date.now(), note:String(_pb.note||'') };",
    "  DB.consultant_parent = DB.consultant_parent || {}; DB.consultant_parent[_child] = _rec;",
    "  pUpsert('consultant_parent', _child, _rec);",
    "  pUpsert('advisor_write_audit', _agP.sub + '>' + _child + '::' + Date.now() + '::' + Math.random().toString(36).slice(2,8),",
    "    { sub:_agP.sub, target:_child, endpoint:'/api/advisor/parent/set', at:Date.now(), parent_uid:_parent });",
    "  send(res, 200, {ok:1, child_uid:_child, parent_uid:_parent}); return;",
    "}",
]
b = rep(b, promote_anchor, ''.join('\r\n' + x for x in ep_set) + '\r\n' + promote_anchor, 'parent-set-endpoint')

# ---------- 第2项-F：/api/users?scope=mine（默认行为零回归）----------
new_users = [
    "if (method === 'GET' && (url === '/api/users' || url.indexOf('/api/users?') === 0)) {",
    "  var _uq = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function(kv){ var p=kv.split('='); if(p[0]) _uq[decodeURIComponent(p[0])]=decodeURIComponent(p[1]||''); }); } catch(e){}",
    "  if (_uq.scope === 'mine') {",
    "    if (!(await verifyUserSession(req, true))) { send(res, 401, {err:'unauthorized'}); return; }",
    "    var _tokU = clientJwtFromReq(req); var _subU = _tokU ? decodeJwtSub(_tokU) : '';",
    "    if (!_subU) { send(res, 401, {err:'unauthorized'}); return; }",
    "    var _vis = visibleCustomerUids(_subU), _out = {};",
    "    Object.keys(DB.users||{}).forEach(function(uid){ if(_vis.indexOf(String(uid))>=0) _out[uid]=DB.users[uid]; });",
    "    send(res, 200, _out); return;",
    "  }",
    "  send(res, 200, DB.users); return;",
    "}",
]
# 注意：此时 users_get 原锚点仍存在（前缀被端点块保留为独立行），替换它
b = rep(b, users_get, '\r\n'.join(new_users), 'users-scope')

# ---------- 第1项：admin<=3 硬闸 ----------
guard4 = "if (_tRole !== 'senior' && _tRole !== 'admin') { send(res,400,{ok:0,err:'bad role'}); return; } // " + "\u5b88\u536b4"
quota = [
    "",
    "      // \u5b88\u536b5\uff1aadmin \u540d\u989d\u4e0a\u9650 3\u2014\u2014\u664b\u5347 admin \u65f6\u6570 active admin\uff0c\u5df2\u22653 \u5219\u62d2\uff08senior \u4e0d\u53d7\u9650\uff09 __FHES_ADMIN_QUOTA_V1__",
    "      if (_tRole === 'admin') {",
    "        var _adminQ = 'user_roles?select=user_id&role=eq.admin&status=eq.active';",
    "        var _adminR = await w3CloudReq(_adminQ, 'GET', undefined, _agPromote.token);",
    "        if (!_adminR || !_adminR.ok) { send(res, 502, {ok:0, err:'admin_quota_check_failed'}); return; }",
    "        var _adminRows = null; try { _adminRows = JSON.parse(_adminR.text); } catch(e){ _adminRows = null; }",
    "        if (!Array.isArray(_adminRows)) { send(res, 502, {ok:0, err:'admin_quota_check_failed'}); return; }",
    "        var _adminSet = {};",
    "        _adminRows.forEach(function(r){ if (r && r.user_id) _adminSet[String(r.user_id)] = 1; });",
    "        if (!_adminSet[String(_tUid)]) {",
    "          var _adminCnt = Object.keys(_adminSet).length;",
    "          if (_adminCnt >= 3) { send(res, 409, {ok:0, err:'admin_quota_full', current:_adminCnt, limit:3}); return; }",
    "        }",
    "      }",
]
b = rep(b, guard4, guard4 + ''.join('\r\n' + x for x in quota), 'quota')

open(P, 'wb').write(b)
print('NEW MD5', md5(b), 'BYTES', len(b), 'CRLF', b.count(b'\r\n'), 'bareLF', b.count(b'\n') - b.count(b'\r\n'))
print('MARKERS quota=%d parent=%d' % (b.count(E('__FHES_ADMIN_QUOTA_V1__')), b.count(E('__FHES_ADVISOR_PARENT_V1__'))))
