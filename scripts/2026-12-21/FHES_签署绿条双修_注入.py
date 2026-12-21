# -*- coding: utf-8 -*-
"""签署 not_self + 绿条残留 双修：CLI bytes 层注入，行尾保真。
基线 md5=63f1184c / 2418742B / CRLF5743 bareLF60 bareCR76。
改动仅 CLI index.html；ADV/relay/model/灰度 零改。"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'

CRLF = b'\r\n'

# ---- A: consent uid() 让 cloudUid() 优先（行重排，字节 delta=0）----
def block(order):
    lines = [
        b"  function uid(){",
        b"    try{ if(typeof window.cloudUid==='function'){var k=window.cloudUid(); if(k)return String(k);} }catch(e){}",
        b"    try{ if(typeof window.curUid==='function'){var u=window.curUid(); if(u)return String(u);} }catch(e){}",
        b"    try{ if(typeof window.curUser==='function'){var c=window.curUser(); if(c&&c.id)return String(c.id);} }catch(e){}",
        b"    return '';",
        b"  }",
    ]
    return CRLF.join(order(lines))

def a_old(ls):
    # 原顺序：uid, curUid, curUser, cloudUid, return, }
    return [ls[0], ls[2], ls[3], ls[1], ls[4], ls[5]]

def a_new(ls):
    # 新顺序：uid, cloudUid, curUid, curUser, return, }
    return [ls[0], ls[1], ls[2], ls[3], ls[4], ls[5]]

A1_OLD = block(a_old)
A1_NEW = block(a_new)

# ---- B: shadow() 成功写缓存后移除绿条 ----
B_OLD = CRLF.join([
    b"        if(c.grayHit===true){",
    b"          window.__FHES_MODEL_AUTHORITATIVE[key]=c.data;",
    b"          _st.auth=true; renderBadge();",
    b"        }",
])
B_NEW = CRLF.join([
    b"        if(c.grayHit===true){",
    b"          window.__FHES_MODEL_AUTHORITATIVE[key]=c.data;",
    b"          try{var _g=D.getElementById('fhesModelGate'); if(_g&&_g.parentNode)_g.parentNode.removeChild(_g);}catch(e){}",
    b"          _st.auth=true; renderBadge();",
    b"        }",
])

def md5(b):
    return hashlib.md5(b).hexdigest()[:8]

def line_ends(b):
    crlf = b.count(b'\r\n')
    return (b.count(b'\n') - crlf, b.count(b'\r') - crlf, crlf)

raw = open(CLI, 'rb').read()
before = (md5(raw), len(raw), line_ends(raw))
print('BEFORE', before)
assert before[0] == '63f1184c', 'baseline md5 mismatch: %s' % before[0]

for name, needle in [('A1_OLD', A1_OLD), ('B_OLD', B_OLD)]:
    c = raw.count(needle)
    print(name, 'count =', c)
    assert c == 1, '%s anchor count != 1: %d' % (name, c)

out = raw.replace(A1_OLD, A1_NEW, 1).replace(B_OLD, B_NEW, 1)
after = (md5(out), len(out), line_ends(out))
print('AFTER ', after)

# 行尾保真：裸LF、裸CR 数量必须不变；CRLF 因 B 新增一行恰好 +1；A 行重排不改变行尾
assert after[2][0] == before[2][0], 'bare LF changed: %s -> %s' % (before[2], after[2])
assert after[2][1] == before[2][1], 'bare CR changed: %s -> %s' % (before[2], after[2])
assert after[2][2] == before[2][2] + 1, 'CRLF should grow exactly by 1 (B insertion): %s -> %s' % (before[2], after[2])
assert len(out) > len(raw), 'size should grow by B insertion'

open(CLI, 'wb').write(out)
print('WRITTEN', CLI)
print('DELTA_BYTES', len(out) - len(raw))
