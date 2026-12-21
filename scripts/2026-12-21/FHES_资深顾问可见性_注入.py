# -*- coding: utf-8 -*-
"""前端门禁+入口、服务端 senior 分级鉴权与归属过滤。CRLF 保真，唯一锚点，逐字节可逆。"""
import hashlib

BASE = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud"

def E(s): return s.encode("utf-8")

# ================= 服务端 =================
sp = BASE + "/server.js"
raw = open(sp, "rb").read()
assert raw.count(b"\r\n") == raw.count(b"\n"), "server not pure CRLF"
s = raw.decode("utf-8").replace("\r\n", "\n")

start = s.find("// ===== __FHES_ADVISOR_ROSTER_V1__")
end = s.find("  if (method === 'POST' && url === '/api/assess/clear') {", start)
assert start > 0 and end > start, "roster block anchors"
old_block = s[start:end]
assert old_block.count("__FHES_SENIOR_SCOPE_V1__") == 0

new_block = """// ===== __FHES_ADVISOR_ROSTER_V1__ + __FHES_SENIOR_SCOPE_V1__ 顾问名册只读聚合（admin 看全部；senior 看 consultant_parent 归属名下；匿名/普通顾问 403）=====
  if (method === 'GET' && url === '/api/advisor/roster') {
    var _agR = await adminGate(req);
    var _scope = 'all', _viewer = '', _qTok = _agR.ok ? _agR.token : '';
    if (!_agR.ok) {
      // senior 通道：有效会话 +（user_roles role=senior active 或 consultant_parent 中作为 parent_uid）
      var _vTok = clientJwtFromReq(req);
      if (!_vTok) { send(res, 403, { ok: 0, err: 'forbidden' }); return; }
      if (!(await verifyUserSession(req, true))) { send(res, 403, { ok: 0, err: 'forbidden' }); return; }
      var _vSub = decodeJwtSub(_vTok);
      if (!_vSub) { send(res, 403, { ok: 0, err: 'forbidden' }); return; }
      var _isSenior = false;
      try {
        var _qr = 'user_roles?select=user_id,role,status&user_id=eq.' + encodeURIComponent(String(_vSub)) + '&status=eq.active';
        var _rr = await w3CloudReq(_qr, 'GET', undefined, _vTok);
        if (_rr && _rr.ok) {
          var _rowsR = null; try { _rowsR = JSON.parse(_rr.text); } catch (e) { _rowsR = null; }
          if (Array.isArray(_rowsR)) _isSenior = _rowsR.some(function (x) { return x && String(x.user_id) === String(_vSub) && x.role === 'senior'; });
        }
      } catch (e) {}
      if (!_isSenior) {
        Object.keys(DB.consultant_parent || {}).forEach(function (_ch) {
          var _pv = DB.consultant_parent[_ch];
          if (_pv && String(_pv.parent_uid) === String(_vSub)) _isSenior = true;
        });
      }
      if (!_isSenior) { send(res, 403, { ok: 0, err: 'forbidden' }); return; }
      _scope = 'managed'; _viewer = String(_vSub); _qTok = _vTok;
    }
    var _advMap = {};
    // 云端 profiles：顾问身份权威名册（anon publishableKey 可读，client-JWT 代理增强）
    var _profOk = false;
    try {
      var _pr = await w3CloudReq('profiles?select=id,role,consultant_code,phone&limit=200', 'GET', undefined, _qTok);
      if (_pr && _pr.ok) {
        var _rows = null; try { _rows = JSON.parse(_pr.text); } catch (e) { _rows = null; }
        if (Array.isArray(_rows)) {
          _rows.forEach(function (p) {
            if (!p || !p.id) return;
            _advMap[String(p.id)] = {
              uid: String(p.id), code: String(p.consultant_code || ''),
              role: String(p.role || 'consultant'), phone: String(p.phone || ''),
              name: '', status: 'active', boundClients: 0, whitelisted: false, src: 'profiles'
            };
          });
          _profOk = true;
        }
      }
    } catch (e) {}
    // 本地账号镜像补充 name/status/role（profiles 无这些字段）
    Object.keys(DB.consultant_accounts || {}).forEach(function (k) {
      var a = DB.consultant_accounts[k] || {}; var uid = String(a.uid || a.id || k);
      if (!_advMap[uid]) _advMap[uid] = { uid: uid, code: String(a.consultant_code || ''),
        role: String(a.role || 'consultant'), phone: String(a.phone || ''), name: '', status: 'active',
        boundClients: 0, whitelisted: false, src: 'local' };
      var m = _advMap[uid];
      m.name = String(a.name || a.username || m.name || '');
      m.status = String(a.status || m.status || 'active');
      if (a.phone) m.phone = String(a.phone);
      if (a.role && a.role !== 'consultant') m.role = String(a.role);
    });
    // 绑定客户统计：advisor_of[客户uid].advisor === 顾问uid
    Object.keys(DB.advisor_of || {}).forEach(function (ck) {
      var a = DB.advisor_of[ck] || {}; var adv = String(a.advisor || '');
      if (adv && _advMap[adv]) _advMap[adv].boundClients++;
    });
    // 白名单标记
    Object.keys(_advMap).forEach(function (uid) {
      _advMap[uid].whitelisted = !!(ADVISOR_UID_ALLOWLIST && ADVISOR_UID_ALLOWLIST.indexOf(uid) >= 0);
    });
    var _list = Object.keys(_advMap).map(function (k) { return _advMap[k]; });
    // senior 视图：仅保留 parent_uid === 自己 sub 的归属子顾问
    if (_scope === 'managed') {
      _list = _list.filter(function (a) {
        var _rel = (DB.consultant_parent || {})[String(a.uid)];
        return !!(_rel && String(_rel.parent_uid) === String(_viewer));
      });
    }
    _list.sort(function (a, b) { return String(a.code || a.uid).localeCompare(String(b.code || b.uid)); });
    send(res, 200, { ok: 1, advisors: _list, count: _list.length, scope: _scope, source: _profOk ? 'profiles' : 'local', degraded: !_profOk });
    return;
  }

"""
s = s[:start] + new_block + s[end:]

# 版本戳 1.1.13 -> 1.1.14
v13 = "const RELAY_VERSION = '1.1.13'; // 版本戳（B3 P2 + 授权即绑定 + 顾问名册 roster；关闸态零变化；与 package.json 同为 1.1.13）"
v14 = "const RELAY_VERSION = '1.1.14'; // 版本戳（B3 P2 + 授权即绑定 + 顾问名册 roster + senior 归属可见；关闸态零变化；与 package.json 同为 1.1.14）"
assert s.count(v13) == 1, "version line"
s = s.replace(v13, v14, 1)
open(sp, "wb").write(s.replace("\n", "\r\n").encode("utf-8"))
print("server.js ->", hashlib.md5(open(sp, "rb").read()).hexdigest(), len(open(sp, "rb").read()))

# package.json 版本
pp = BASE + "/package.json"
pb = open(pp, "rb").read()
assert pb.count(E('"version": "1.1.13"')) == 1
open(pp, "wb").write(pb.replace(E('"version": "1.1.13"'), E('"version": "1.1.14"'), 1))
print("package.json ->", hashlib.md5(open(pp, "rb").read()).hexdigest())

# ================= 前端 =================
hp = BASE + "/public/index.html"
raw = open(hp, "rb").read()
assert raw.count(b"\r\n") == raw.count(b"\n"), "html not pure CRLF"
h = raw.decode("utf-8").replace("\r\n", "\n")

edits = []
# 1) PAGE_PERM advisors:2 -> advisors:1
a = "users:2,advisors:2,cmr:0"
assert h.count(a) == 1, "PAGE_PERM anchor"
h = h.replace(a, "users:2,advisors:1,cmr:0", 1); edits.append("perm")

# 2) renderAdvisors 文案
a = "无顾问管理权限（advisors:2 门禁未通过）"
assert h.count(a) == 1, "perm hint anchor"
h = h.replace(a, "无顾问管理权限（advisors:1 门禁未通过，需资深顾问及以上）", 1); edits.append("hint")

# 3) renderAdvisors scope 提示（sync 行）
a = "var list=(j&&j.advisors)||[];if(sync)sync.textContent='数据源：'+(j&&j.source||'?')+(j&&j.degraded?'（云端降级·本地兜底）':'')+' · 共 '+list.length+' 人';"
assert h.count(a) == 1, "sync line anchor"
b = "var list=(j&&j.advisors)||[];if(sync)sync.textContent='数据源：'+(j&&j.source||'?')+(j&&j.degraded?'（云端降级·本地兜底）':'')+' · '+(j&&j.scope==='managed'?'名下顾问':'全部顾问')+' · 共 '+list.length+' 人';"
h = h.replace(a, b, 1); edits.append("scope-text")

# 4) hubWorkHtml 加顾问管理按钮（按权限显示）
a = "h+='<button type=\"button\" onclick=\"window.advHubGo(\\'modelevo\\',this)\">模型进化</button>';"
assert h.count(a) == 1, "hub button anchor"
b = a + "\nif(typeof canAccess==='function'&&canAccess('advisors'))h+='<button type=\"button\" onclick=\"window.advHubGo(\\'advisors\\',this)\">顾问管理</button>'; /* __FHES_ADVISOR_ENTRY_V1__ */"
h = h.replace(a, b, 1); edits.append("hub-btn")

# 5) 折叠区默认展开
a = "det.innerHTML='<summary>更多 · 全部功能导航</summary>';"
assert h.count(a) == 1, "details anchor"
b = a + "\ndet.open=true; /* __FHES_ADVISOR_ENTRY_V1__ 默认展开，原导航全部项可见 */"
h = h.replace(a, b, 1); edits.append("details-open")

open(hp, "wb").write(h.replace("\n", "\r\n").encode("utf-8"))
print("index.html ->", hashlib.md5(open(hp, "rb").read()).hexdigest(), len(open(hp, "rb").read()), "edits:", edits)
