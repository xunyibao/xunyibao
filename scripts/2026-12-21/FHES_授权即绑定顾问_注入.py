# -*- coding: utf-8 -*-
"""授权即绑定顾问 — bytes 层注入（服务端单文件 server.js，CRLF 保真）"""
import sys

P = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\server.js"
MARK = "FHES_CONSENT_BIND_V1"

# 唯一锚点：consent 成功分支的 consent_granted 审计行（CRLF 行尾）
ANCHOR = (
    b"          __p3Audit('consent_granted', caller, ck, { to_hash: __p3Hash(to), scope: v.scope, version: ver, consent_id: rec.consent_id, traceId: rec.traceId });\r\n"
)

# 注入块（服务端 JS，缩进对齐；内部行尾先写 \n，末尾统一转 CRLF）
ADDON_LF = """          /* ===== __FHES_CONSENT_BIND_V1__ 授权即绑定：签署成功且授予对象为在册唯一顾问时顺带写绑定关系 ===== */
          try {
            if (ADVISOR_UID_ALLOWLIST && ADVISOR_UID_ALLOWLIST.indexOf(String(to)) >= 0) {
              var _cbUid = String(ck), _cbAdv = String(to), _cbTok = clientJwtFromReq(req);
              try {
                DB.users[_cbUid] = DB.users[_cbUid] || {};
                DB.users[_cbUid].bound_advisor_id = _cbAdv;
                pUpsert('users', _cbUid, DB.users[_cbUid]);
                var _cbAof = { advisor: _cbAdv, advisorCode: String(v.to || ''), boundAt: Date.now(), src: 'consent_auto_bind' };
                DB.advisor_of = DB.advisor_of || {};
                DB.advisor_of[_cbUid] = _cbAof;
                pUpsert('advisor_of', _cbUid, _cbAof);
              } catch (e) {}
              if (_cbTok) {
                try {
                  var _cbWr = w3CloudReq('profiles?id=eq.' + encodeURIComponent(_cbUid), 'PATCH', { bound_consultant_id: _cbAdv }, _cbTok);
                  if (_cbWr && typeof _cbWr.catch === 'function') _cbWr.catch(function(){});
                } catch (e) {}
              }
              try { __p3Audit('consent_auto_bind', caller, ck, { advisor_hash: __p3Hash(_cbAdv), version: ver, consent_id: rec.consent_id }); } catch (e) {}
            }
          } catch (e) {}
"""
ADDON = ADDON_LF.replace("\n", "\r\n").encode("utf-8")


def main():
    raw = open(P, "rb").read()
    if raw.count(ANCHOR) != 1:
        sys.exit("ABORT: 锚点不唯一，count=%d" % raw.count(ANCHOR))
    if MARK.encode() in raw:
        sys.exit("ABORT: 标记已存在，拒绝重复注入")
    out = raw.replace(ANCHOR, ANCHOR + ADDON, 1)
    if out.count(MARK.encode()) != 1:
        sys.exit("ABORT: 注入后标记数异常")
    if ANCHOR not in out:
        sys.exit("ABORT: 锚点丢失")
    open(P, "wb").write(out)
    print("OK injected. +%d bytes" % (len(out) - len(raw)))


if __name__ == "__main__":
    main()
