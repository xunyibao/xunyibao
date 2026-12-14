# -*- coding: utf-8 -*-
"""品牌印章商标修正：单字 询 -> 询祐，二进制安全替换，保留 CRLF/编码。"""
import sys, hashlib

CLI = sys.argv[1]
ADV = sys.argv[2]

def md5(b):
    return hashlib.md5(b).hexdigest()

def apply(path, rules):
    raw = open(path, 'rb').read()
    before = md5(raw)
    out = raw
    for tag, old, new, expect in rules:
        ob, nb = old.encode('utf-8'), new.encode('utf-8')
        cnt = out.count(ob)
        if cnt != expect:
            raise SystemExit('FAIL %s %s: expect %d, got %d' % (path, tag, expect, cnt))
        out = out.replace(ob, nb)
        print('  OK %-22s %d -> %d' % (tag, cnt, out.count(nb)))
    open(path, 'wb').write(out)
    print('  %s  %s -> %s  (%d -> %d bytes)' % (path, before[:8], md5(out)[:8], len(raw), len(out)))

# CLI：侧边栏品牌区 1 处 + 顶栏印章 1 处 + 顶栏 seal CSS 1 处
cli_rules = [
    ('cli_side_mark', '<span class="chSvMark">询</span>', '<span class="chSvMark">询祐</span>', 1),
    ('cli_top_seal', '<span class="seal">询</span>', '<span class="seal">询祐</span>', 1),
    ('cli_seal_css',
     '.seal{width:22px!important;height:22px!important;border-radius:8px!important;background:#0E7C71!important;color:#fff!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-size:12px!important;font-weight:700!important}',
     '.seal{width:30px!important;height:30px!important;border-radius:9px!important;background:#0E7C71!important;color:#fff!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-size:11px!important;font-weight:700!important}', 1),
]

# ADV：顶栏印章 1 处 + seal CSS 1 处
adv_rules = [
    ('adv_top_seal', '<span class="seal">询</span>', '<span class="seal">询祐</span>', 1),
    ('adv_seal_css',
     '.seal{width:20px!important;height:20px!important;border-radius:7px!important;background:#0E7C71!important;color:#fff!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-size:11px!important;font-weight:700!important}',
     '.seal{width:28px!important;height:28px!important;border-radius:8px!important;background:#0E7C71!important;color:#fff!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-size:10px!important;font-weight:700!important}', 1),
]

print('=== CLI ===')
apply(CLI, cli_rules)
print('=== ADV ===')
apply(ADV, adv_rules)
