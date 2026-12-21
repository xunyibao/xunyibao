# -*- coding: utf-8 -*-
"""ring1() 答案解包修复：在唯一锚点前插入 v=v.v。bytes 保真 + 全程断言。
输入 .cli_single_nav.html (5764fb10) -> 输出 .cli_ring1fix.html
"""
import hashlib
SRC = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_single_nav.html'
OUT = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_ring1fix.html'
EXPECT = '5764fb106b0326e0e0e560d5e28bddb7'

raw = open(SRC, 'rb').read()
assert hashlib.md5(raw).hexdigest() == EXPECT, 'SRC md5 mismatch'
print('SRC md5=%s bytes=%d' % (EXPECT, len(raw)))

def stats(b):
    crlf = b.count(b'\r\n')
    return crlf, b.count(b'\n') - crlf, b.count(b'\r') - crlf

print('LINEEND before CRLF=%d loneLF=%d loneCR=%d' % stats(raw))

# 唯一锚点：L2005 过滤行（bytes 层）——注意是严格相等 ===，非 ==
ANCHOR = b'if(v==null||v==="")return;'
INSERT = b'        if(v&&typeof v==="object")v=v.v;\r\n'

pos = raw.find(ANCHOR)
assert pos >= 0, 'anchor not found'
assert raw.find(ANCHOR, pos + 1) == -1, 'anchor NOT UNIQUE'
line = raw.count(b'\n', 0, pos) + 1
assert line == 2005, 'unexpected line %d' % line
# 前置上下文断言：确在 ring1 的取值块之后
prefix = raw[max(0, pos-220):pos]
assert b'v=ans[String(q.id)];}' in prefix, 'context mismatch: not ring1 value-resolution block'
assert b'// \xe9\x80\x90\xe9\xa2\x98\xe4\xbd\x9c\xe7\xad\x94' in prefix or b'ans[qi]' in prefix, 'context comment missing'

out = raw[:pos] + INSERT + raw[pos:]

s0, s1 = stats(raw), stats(out)
assert s1[1:] == s0[1:], '裸LF/裸CR变化'
assert s1[0] == s0[0] + 1, 'CRLF应+1'
print('LINEEND after  CRLF=%d loneLF=%d loneCR=%d' % s1)
# 可逆证明
assert out.replace(INSERT, b'', 1) == raw, '可逆还原失败'

# 断言结构与既有资产未受影响
assert out.count(b'if(v&&typeof v==="object")v=v.v;') == 1
assert out.count(b'var a=ans[qid],v=(a&&typeof a==="object")?a.v:a;') >= 1 or \
       out.count(b'(a&&typeof a==="object")?a.v:a') >= 1, 'L1789 范式行丢失'
assert out.count(b'FHES_SINGLE_NAV_V1: top tabNav removed') == 1
assert out.count(b'FHES_SINGLE_NAV_V1: bottomNav removed') == 1
assert out.count(b'id="tabNav"') == 0 and out.count(b'id="bottomNav"') == 0

open(OUT, 'wb').write(out)
print('WROTE %s bytes=%d md5=%s delta=%+d' %
      (OUT, len(out), hashlib.md5(out).hexdigest(), len(out)-len(raw)))
