# -*- coding: utf-8 -*-
"""34项自查按钮点不动 + 前置只出3题 修复：bytes 层唯一锚点注入，保真行尾。"""
import hashlib

SRC = '.cli_ring1fix.html'
OUT = '.cli_selfcheckfix.html'
BASE = '.selfcheck_fix_baseline_20261221/index.html'
MARK = b'/*FHES_SELFCHECK_FIX_V1*/'

b = open(SRC, 'rb').read()
base = open(BASE, 'rb').read()
assert b == base, '源与回退点不一致，拒绝注入'

def lineend(x):
    return (x.count(b'\n') - x.count(b'\r\n'),
            x.count(b'\r') - x.count(b'\r\n'),
            x.count(b'\r\n'))
before = lineend(b)
print('before md5=%s size=%d lineend=%s' % (hashlib.md5(b).hexdigest(), len(b), before))

repls = []
# A. 三函数入口补 switchTab("quiz")
repls.append((
    b'function specReview(sid){',
    b'function specReview(sid){switchTab("quiz");' + MARK,
    'A1 specReview 切tab'))
repls.append((
    b'function startPost(sid,fromChain){',
    b'function startPost(sid,fromChain){switchTab("quiz");' + MARK,
    'A2 startPost 切tab'))
repls.append((
    b'function startSpecSheet(sid,chain){',
    b'function startSpecSheet(sid,chain){switchTab("quiz");' + MARK,
    'A3 startSpecSheet 切tab'))
# B. 废弃核心快筛
repls.append((
    b'function specCoreCount(sheet){var n=sheet&&sheet.qs?sheet.qs.length:0;return n>5?Math.min(SPEC_CORE_N,n-1):0}',
    b'function specCoreCount(sheet){return 0}' + MARK,
    'B 废弃核心快筛'))

# C. 配套文案（从 "每项先答" 到 "</div>\"" 整段，结尾引号由 " 改 ' 保持拼接合法）
old_copy = ('每项先答 \'+SPEC_CORE_N+" 道核心确认题：若均无关注项即判定该卷无风险、直接结束；'
            '仅当有提示时才展开完整问卷，且本次最多深入 "+SPEC_FULL_CAP+" 项（当前还可深入 '
            '"+Math.max(0,SPEC_FULL_CAP-specFullCount(mid))+" 项）。</div>"').encode('utf-8')
new_copy = ('每项专项问卷需完整作答全部题目，逐项确认身体主观感受；可分次完成、进度自动保存，'
            '完成后进入该项后置六本源核查。</div>\'').encode('utf-8')
repls.append((old_copy, new_copy + MARK, 'C 配套文案'))

for old, new, label in repls:
    c = b.count(old)
    assert c == 1, '[%s] 锚点不唯一 count=%d' % (label, c)
    b = b.replace(old, new, 1)
    print('  applied:', label)

after = lineend(b)
assert after[0] == before[0] and after[1] == before[1], '裸LF/裸CR 保真失败 %s != %s' % (before, after)
assert b.count(MARK) == 5, '标记数错误 %d' % b.count(MARK)
open(OUT, 'wb').write(b)
print('after  md5=%s size=%d lineend=%s delta=%+d' % (
    hashlib.md5(b).hexdigest(), len(b), after, len(b) - len(base)))
print('INJECT_OK')
