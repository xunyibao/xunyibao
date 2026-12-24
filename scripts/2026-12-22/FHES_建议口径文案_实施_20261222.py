# -*- coding: utf-8 -*-
"""客户端动作展示明确"建议"口径 · 实施（两处单行内字符串替换，不碰行尾）
基线 1faabbab -> 新指纹。表头不动、引擎/案例/规则零改。
"""
import hashlib

P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = '1faabbab97b59c3c02042098c98707bf'
b = open(P, 'rb').read()
assert hashlib.md5(b).hexdigest() == BASE, 'source not at 1faabbab'

def rep(old, new, label):
    global b
    c = b.count(old)
    assert c == 1, '%s anchor count=%d' % (label, c)
    b = b.replace(old, new, 1)
    print('OK', label)

rep('候选动作（自评命中 · 生活化参考）'.encode('utf-8'),
    '生活化建议（自评命中 · 仅供参考）'.encode('utf-8'), 'title')
rep('候选动作仅供生活方式自我观察参考，不构成医学或心理诊断；C 级候选证据待验证、仅作生活化参考；顾问终审发布后以顾问意见为准。'.encode('utf-8'),
    '以上均为生活化建议，仅供参考。候选动作仅供生活方式自我观察参考，不构成医学或心理诊断；C 级候选证据待验证、仅作生活化参考；顾问终审发布后以顾问意见为准。'.encode('utf-8'), 'note')

open(P, 'wb').write(b)
md5 = hashlib.md5(b).hexdigest()
print('NEW MD5=', md5, 'bytes=', len(b))
print('line endings: CRLF=%d LF=%d CR=%d bareLF=%d' % (
    b.count(b'\r\n'), b.count(b'\n'), b.count(b'\r'), b.count(b'\n') - b.count(b'\r\n')))
