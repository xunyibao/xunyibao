# -*- coding: utf-8 -*-
"""FHES 统一导航壳：删除 #tabNav 与 #bottomNav 两块重复导航 DOM。
bytes 层唯一锚点 + div 深度闭合 + CRLF 保真 + 全程断言。
输入 .cli_after_all.html (c59e941e) -> 输出 .cli_single_nav.html
"""
import hashlib
SRC = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_after_all.html'
OUT = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_single_nav.html'
EXPECT_MD5 = 'c59e941e87a169d1a96fa55614b40cd5'

raw = open(SRC, 'rb').read()
md5 = hashlib.md5(raw).hexdigest()
assert md5 == EXPECT_MD5, 'SRC md5 mismatch: %s' % md5
print('SRC md5=%s bytes=%d' % (md5, len(raw)))

def line_end_stats(b):
    crlf = b.count(b'\r\n')
    lone_lf = b.count(b'\n') - crlf
    lone_cr = b.count(b'\r') - crlf
    return crlf, lone_lf, lone_cr

before_stats = line_end_stats(raw)
print('LINEEND before CRLF=%d loneLF=%d loneCR=%d' % before_stats)

def find_block(buf, anchor):
    a = buf.find(anchor)
    assert a >= 0, 'anchor not found: %s' % anchor
    assert buf.find(anchor, a + 1) == -1, 'anchor not unique: %s' % anchor
    depth = 0; i = a; end = None
    n = len(buf)
    while i < n:
        if buf.startswith(b'<div', i) and (i + 4 == n or buf[i+4:i+5] in (b' ', b'>')):
            depth += 1; i += 4
        elif buf.startswith(b'</div>', i):
            depth -= 1; i += 6
            if depth == 0:
                end = i; break
        else:
            i += 1
    assert end is not None, 'no matching </div> for %s' % anchor
    return a, end

ANCHOR_TOP = b'<div class="tab-nav" id="tabNav">'
ANCHOR_BOT = b'<div class="bottom-nav" id="bottomNav">'
MARK_TOP = b'<!-- FHES_SINGLE_NAV_V1: top tabNav removed 20261221 -->'
MARK_BOT = b'<!-- FHES_SINGLE_NAV_V1: bottomNav removed 20261221 -->'

top = find_block(raw, ANCHOR_TOP)
bot = find_block(raw, ANCHOR_BOT)
print('TOP block [%d,%d) len=%d' % (top[0], top[1], top[1]-top[0]))
print('BOT block [%d,%d) len=%d' % (bot[0], bot[1], bot[1]-bot[0]))
# 用字符串偏移复核（与探测脚本 86916/89666、124352/127003 对齐）
assert raw[:top[0]].decode('utf-8').count('\n') + 1 == 157
assert raw[:bot[0]].decode('utf-8').count('\n') + 1 == 673

# 从后往前替换，避免偏移漂移；标记占原块首部，块尾 CRLF 保留
out = raw
for (a, e), mark in sorted([(top, MARK_TOP), (bot, MARK_BOT)], key=lambda x: -x[0][0]):
    out = out[:a] + mark + out[e:]

after_stats = line_end_stats(out)
print('LINEEND after  CRLF=%d loneLF=%d loneCR=%d' % after_stats)
# 保真标准：裸 LF / 裸 CR 计数不变；CRLF 减少量恰等于被删两块内的 CRLF 数
assert after_stats[1:] == before_stats[1:], '裸LF/裸CR 计数变化: %s != %s' % (after_stats, before_stats)
removed_crlf = before_stats[0] - after_stats[0]
expect_removed_crlf = raw[top[0]:top[1]].count(b'\r\n') + raw[bot[0]:bot[1]].count(b'\r\n')
assert removed_crlf == expect_removed_crlf, 'CRLF 减少量异常: %d != %d' % (removed_crlf, expect_removed_crlf)
print('CRLF delta=%d == removed blocks CRLF=%d  OK' % (removed_crlf, expect_removed_crlf))
# 可逆性证明：把标记换回原块，须逐字节还原源文件
restored = out.replace(MARK_TOP, raw[top[0]:top[1]], 1).replace(MARK_BOT, raw[bot[0]:bot[1]], 1)
assert restored == raw, '还原校验失败：删除区外有字节被改动'

# 断言：锚点已消失、标记各 1、功能页容器仍在
assert out.find(ANCHOR_TOP) == -1 and out.find(ANCHOR_BOT) == -1
assert out.count(MARK_TOP) == 1 and out.count(MARK_BOT) == 1
for keep in [b'id="chatHome"', b'id="appContainer"', b'id="tab-dashboard"',
             b'id="tab-quiz"', b'id="chReturnFab"', b'id="chEnt"']:
    assert out.count(keep) == 1, 'keep-token missing/dup: %s' % keep

open(OUT, 'wb').write(out)
print('WROTE %s bytes=%d md5=%s' % (OUT, len(out), hashlib.md5(out).hexdigest()))
print('DELTA bytes=%d (expect ~ %.0f)' % (len(raw) - len(out),
      (top[1]-top[0]) + (bot[1]-bot[0]) - len(MARK_TOP) - len(MARK_BOT)))
