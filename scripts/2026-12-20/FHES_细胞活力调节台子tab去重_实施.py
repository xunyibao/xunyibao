# -*- coding: utf-8 -*-
"""CLI 细胞活力调节台子 tab 去重：bytes 层精确删除 2 处锚点，行尾保真。
锚点1: ebHubHtml defs 数组 {id:5,label:"细胞活力调节台",fn:ebCellHtml},
锚点2: ebHubContent 的 5===n?ebCellHtml(): 分支
"""
import os

PATH = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BAK = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.t8_celltab_fix_baseline_20261220/cli/index.html'

# 编码: 文件为 UTF-8, 中文锚点用 utf-8 编码比对 bytes
A1 = '{id:5,label:"细胞活力调节台",fn:ebCellHtml},'.encode('utf-8')
A2 = '5===n?ebCellHtml():'.encode('utf-8')

raw = open(PATH, 'rb').read()
base = open(BAK, 'rb').read()
assert raw == base, '源 != 回退点基线, 已污染, 停手'

def line_endings(b):
    lf = b.count(b'\n'); crlf = b.count(b'\r\n')
    return (lf - crlf, b.count(b'\r') - crlf, crlf)

before = line_endings(raw)
print('BEFORE bytes=', len(raw), 'bareLF/bareCR/CRLF=', before)

# 锚点唯一性断言
c1 = raw.count(A1); c2 = raw.count(A2)
print('A1 count=', c1, 'A2 count=', c2)
assert c1 == 1, 'A1 非唯一: %d' % c1
assert c2 == 1, 'A2 非唯一: %d' % c2

out = raw.replace(A1, b'').replace(A2, b'')
assert A1 not in out and A2 not in out, '删除后有残留'

after = line_endings(out)
print('AFTER bytes=', len(out), 'bareLF/bareCR/CRLF=', after)
assert after == before, '行尾被污染, 停手'
assert len(raw) - len(out) == len(A1) + len(A2), '字节差不等于锚点和'

open(PATH, 'wb').write(out)
print('WRITTEN', PATH)

# 复核: 从磁盘读回
chk = open(PATH, 'rb').read()
assert chk == out, '写回后不一致'
assert line_endings(chk) == before, '写回后行尾污染'
print('VERIFY bytes=', len(chk), 'removed=', len(raw) - len(chk), '行尾保真 OK')
