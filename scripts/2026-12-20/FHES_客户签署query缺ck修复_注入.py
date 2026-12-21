# -*- coding: utf-8 -*-
"""方案A：CLI grant()/revoke() 把 customer_key 拼进 URL query。
bytes 层替换，不 normalize 行尾；改前 md5=bfaecba1，回退点已 cp -p。"""
import hashlib, os, sys

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'

A1_OLD = b"return post('/api/fhes/consent',body);"
A1_NEW = b"return post('/api/fhes/consent?customer_key='+encodeURIComponent(body.customer_key),body);"

A2_OLD = b"return post('/api/fhes/consent/revoke',Object.assign({},opt||{},{customer_key:(opt&&opt.customer_key)||uid()}));"
A2_NEW = b"var b=Object.assign({},opt||{},{customer_key:(opt&&opt.customer_key)||uid()}); return post('/api/fhes/consent/revoke?customer_key='+encodeURIComponent(b.customer_key),b);"

def md5(b):
    return hashlib.md5(b).hexdigest()[:8]

def line_ends(b):
    body = b.replace(b'\r\n', b'')
    return (body.count(b'\n'), body.count(b'\r'), b.count(b'\r\n'))

raw = open(CLI, 'rb').read()
before = (md5(raw), len(raw), line_ends(raw))
print('BEFORE', before)

assert raw.count(A1_OLD) == 1, 'A1 anchor count != 1: %d' % raw.count(A1_OLD)
assert raw.count(A2_OLD) == 1, 'A2 anchor count != 1: %d' % raw.count(A2_OLD)

out = raw.replace(A1_OLD, A1_NEW, 1).replace(A2_OLD, A2_NEW, 1)
after = (md5(out), len(out), line_ends(out))
print('AFTER ', after)

# 行尾必须完全保真
assert after[2] == before[2], 'line endings changed'
assert len(out) > len(raw), 'size should grow'

open(CLI, 'wb').write(out)
print('WRITTEN', CLI)
