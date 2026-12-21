# -*- coding: utf-8 -*-
"""D5 前端轻量版本角标：在既有 ☁云端 角标内追加算法版本号。
纯展示、零算法、复用既有区块。bytes 层替换，绝不 normalize 行尾（CLI 混合行尾保真）。
"""
import os

PAIRS = [
    ('CLI', 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'),
    ('ADV', 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html'),
]
NEEDLE = '>☁云端</span>'.encode('utf-8')
REPL = ">☁云端'+(s.cloudAlgo||s.algo?' · '+(s.cloudAlgo||s.algo):'')+'</span>".encode('utf-8')

for name, path in PAIRS:
    b = open(path, 'rb').read()
    lf = b.count(b'\n'); crlf = b.count(b'\r\n'); barelf = lf - crlf; barecr = b.count(b'\r') - crlf
    cnt = b.count(NEEDLE)
    assert cnt == 1, '%s need %s count=%d' % (name, '☁云端</span>', cnt)
    b2 = b.replace(NEEDLE, REPL)
    open(path, 'wb').write(b2)
    lf2 = b2.count(b'\n'); crlf2 = b2.count(b'\r\n')
    print('%s OK bytes %d -> %d | bareLF %d->%d bareCR %d->%d CRLF %d->%d'
          % (name, len(b), len(b2), barelf, lf2 - crlf2, barecr, b2.count(b'\r') - crlf2, crlf, crlf2))
print('DONE')
