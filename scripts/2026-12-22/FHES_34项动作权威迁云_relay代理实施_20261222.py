# -*- coding: utf-8 -*-
"""relay 加 /api/actions/version 与 /api/actions/cases 只读代理。锚点唯一，CRLF 保真。"""
import hashlib
S = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js'
b = open(S,'rb').read()
assert hashlib.md5(b).hexdigest() == '0eb18aab98b3389a4ff7204e65c3bc75'

anchor = "      // —— W3 新云服务端辅助建号 /api/w3/enroll ——"
ab = anchor.replace('\n','\r\n').encode('utf-8')
assert b.count(ab) == 1, b.count(ab)

new = """      // __FHES_ACTIONS_PROXY_V1__ 34项动作权威只读代理：客户端 JWT 守卫 -> 回源模型云 -> cases 投影去 source。
      // 动作是公开生活化知识（无 PII），但沿用 client-ai 同构守卫；幂等只读，不写任何云库。
      if (url === '/api/actions/version' || url === '/api/actions/cases') {
        (async function () {
          var _tok = clientJwtFromReq(req);
          if (!_tok) { send(res, 401, { ok: 0, err: 'unauthorized: missing x-fhes-user-token' }); return; }
          var _authed = await verifyUserSession(req, true);
          if (!_authed) { send(res, 401, { ok: 0, err: 'unauthorized: invalid session' }); return; }
          var _isCases = (url === '/api/actions/cases');
          var _g = await fhesModelGet(_isCases ? '/v1/actions/cases' : '/v1/actions/version');
          if (!_g || _g.degraded || !_g.ok || !_g.data) { send(res, 200, { ok: 0, degraded: true, reason: (_g && _g.reason) || 'model unavailable' }); return; }
          var _d = _g.data;
          if (_isCases) {
            var _cases = Array.isArray(_d.cases) ? _d.cases.map(function(c) {
              var o = {}; Object.keys(c || {}).forEach(function(k){ if (k !== 'source') o[k] = c[k]; }); return o;
            }) : [];
            var _rules = Array.isArray(_d.rules) ? _d.rules.map(function(r) {
              var o = {}; Object.keys(r || {}).forEach(function(k){ if (k !== 'source') o[k] = r[k]; }); return o;
            }) : [];
            send(res, 200, { ok: 1, cases: _cases, rules: _rules, actionsVersion: _d.actionsVersion || '', digest: _d.digest || '', source: 'cloud' });
          } else {
            send(res, 200, { ok: 1, actionsVersion: _d.actionsVersion || '', digest: _d.digest || '', caseCount: _d.caseCount || 0, ruleCount: _d.ruleCount || 0, evidence: _d.evidence || {}, source: 'cloud' });
          }
        })();
        return;
      }
"""
nb = new.replace('\n','\r\n').encode('utf-8')
b = b.replace(ab, nb + ab, 1)
open(S,'wb').write(b)
print('relay written', len(b), 'md5', hashlib.md5(b).hexdigest())
d = open(S,'rb').read()
print('CRLF', d.count(b'\r\n'), 'bareLF', d.count(b'\n')-d.count(b'\r\n'))
