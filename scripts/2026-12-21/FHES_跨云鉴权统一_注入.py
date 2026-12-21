# -*- coding: utf-8 -*-
"""FHES 跨云鉴权统一 - relay server.js 字节级注入（纯CRLF保真）"""
import hashlib, sys

SRV = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js'
BASE = r'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.crosscloud_auth_fix_baseline_20261220/relay/server.js'

def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()[:8]

def main():
    if md5(SRV) != '0b8cdf39':
        print('ABORT: source md5 != 0b8cdf39, got', md5(SRV)); sys.exit(1)
    if md5(BASE) != '0b8cdf39':
        print('ABORT: baseline md5 != 0b8cdf39'); sys.exit(1)

    d = open(SRV, 'rb').read()
    crlf_before = d.count(b'\r\n')
    bare_lf = d.replace(b'\r\n', b'').count(b'\n')
    bare_cr = d.replace(b'\r\n', b'').count(b'\r')
    if bare_lf or bare_cr:
        print('ABORT: source not pure CRLF', bare_lf, bare_cr); sys.exit(1)

    # ---- 注入1：常量定义（在 CLOUD_ENDPOINT_2 常量行之前插入 CLI 云常量）----
    a1 = b"const CLOUD_ENDPOINT_2 = 'https://xunyibao-family-health.app.workbuddy.host';"
    assert d.count(a1) == 1, ('a1 count', d.count(a1))
    const_block = (
        b"const CLI_CLOUD_ENDPOINT = process.env.CLI_CLOUD_ENDPOINT || 'https://xunyibao-advisor-workbench.app.workbuddy.host';\r\n"
        b"const CLI_CLOUD_KEY = process.env.CLI_CLOUD_KEY || 'wbpk_lrDReXkYidh0zgWetbmYVG_e043KRaQ9iuHZ3R6cMfo1vZeRgnrZQ7r';\r\n"
    )
    d = d.replace(a1, const_block + a1, 1)

    # ---- 注入2：verifyUserSession 插入 lrDReX 通道（在 allowSecondCloud 判断之前）----
    a2 = (
        b"  if (r && r.ok) return true;\r\n"
        b"  if (allowSecondCloud !== true) return false;\r\n"
        b"  var r2 = null;"
    )
    assert d.count(a2) == 1, ('a2 count', d.count(a2))
    cli_block = (
        b"  if (r && r.ok) return true;\r\n"
        b"  // __FHES_CROSSCLOUD_AUTH_V1__: CLI logins on lrDReX (advisor-workbench); accept that cloud too.\r\n"
        b"  var rc = null;\r\n"
        b"  try { rc = await fetch(CLI_CLOUD_ENDPOINT + '/.cloud/auth/v1/user/me', {\r\n"
        b"      method: 'GET',\r\n"
        b"      headers: { 'Origin': CLI_CLOUD_ENDPOINT, 'Authorization': 'Bearer ' + tok, [CLOUD_HEADER]: CLI_CLOUD_KEY }\r\n"
        b"    }); } catch (e) { rc = null; }\r\n"
        b"  if (rc && rc.ok) return true;\r\n"
        b"  if (allowSecondCloud !== true) return false;\r\n"
        b"  var r2 = null;"
    )
    d = d.replace(a2, cli_block, 1)

    open(SRV, 'wb').write(d)

    # ---- 校验 ----
    d2 = open(SRV, 'rb').read()
    b2 = d2.replace(b'\r\n', b'')
    print('md5', md5(SRV))
    print('size', len(d2))
    print('CLI_CLOUD_ENDPOINT count', d2.count(b'const CLI_CLOUD_ENDPOINT = '))
    print('CROSSCLOUD marker count', d2.count(b'__FHES_CROSSCLOUD_AUTH_V1__'))
    print('old_gap_zero', d2.count(a2))
    print('bare LF', b2.count(b'\n'), 'bare CR', b2.count(b'\r'), 'CRLF', d2.count(b'\r\n'), '(before', crlf_before, ')')

if __name__ == '__main__':
    main()
