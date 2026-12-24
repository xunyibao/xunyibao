# -*- coding: utf-8 -*-
"""E5 G1/G3-G8 + U1 本地验收：行尾/契约/纯追加/红线/零改边界/语法/变异/双向逐字节重放"""
import os, re, subprocess, hashlib

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = '.e5_u1_baseline_20261223/cli_index.html'
KEYS = ['harmony', 'vitality', 'growth', 'abundance', 'insight', 'influence']
ADD = {
    'harmony':   ['digestion', 'bowel', 'nutrition', 'rhythm', 'loneliness', 'eye'],
    'vitality':  ['digestion', 'bowel', 'nutrition', 'rhythm', 'stamina', 'activity', 'eye'],
    'growth':    ['stamina', 'activity'],
    'abundance': ['digestion', 'bowel', 'nutrition', 'rhythm', 'loneliness'],
    'insight':   ['eye'],
    'influence': ['loneliness'],
}
NEW_REASON = ['vitality', 'abundance', 'influence']
OLD_REASON = ['harmony', 'growth', 'insight']


def le(b):
    crlf = b.count(b'\r\n'); lf = b.count(b'\n'); cr = b.count(b'\r')
    return (crlf, lf - crlf, cr - crlf)


def map_of(text, name):
    p = text.find(name + '={')
    assert p >= 0, name + ' 未找到'
    e = text.find('}', p)
    chunk = text[p:e + 1]
    out = {}
    for k in KEYS:
        m = re.search(k + r':\[([^\]]*)\]', chunk)
        assert m, name + '.' + k + ' 未找到'
        out[k] = re.findall(r'"([^"]+)"', m.group(1))
    return out


def rebuild_table(text, name, add):
    """按 add 对六键纯追加去重，返回新表串"""
    old = text[text.find(name + '={'):text.find('}', text.find(name + '={')) + 1]
    cur = map_of(text, name)
    new = name + '={'
    for ki, k in enumerate(KEYS):
        lst = list(cur[k])
        for sid in add.get(k, []):
            if sid not in lst:
                lst.append(sid)
        new += k + ':[' + ','.join('"' + x + '"' for x in lst) + ']' + (',' if ki < 5 else '')
    return old, new + '}'


cur = open(SRC, 'rb').read()
bas = open(BASE, 'rb').read()
print('CUR', len(cur), hashlib.md5(cur).hexdigest()[:8], 'LE', le(cur))
print('BASE', len(bas), hashlib.md5(bas).hexdigest()[:8], 'LE', le(bas))
assert hashlib.md5(bas).hexdigest()[:8] == 'afefb954', '回退点基线不符'
assert le(cur) == le(bas) == (6301, 63, 96), '行尾漂移!'
print('[PASS] 行尾零漂移 (6301,63,96)')

s = cur.decode('utf-8'); b = bas.decode('utf-8')

# 1) 契约：8 项 E5 缺口按 E1 落入两表，且为纯追加（既有前缀逐键全等、顺序不变）
for name in ['QW_TO_SPEC_TRUTH', 'QW_TO_SPEC']:
    bm, am = map_of(b, name), map_of(s, name)
    for k in KEYS:
        assert am[k][:len(bm[k])] == bm[k], '%s.%s 既有锚点/顺序被改' % (name, k)
        exp = list(bm[k])
        for sid in ADD.get(k, []):
            if sid not in exp:
                exp.append(sid)
        assert am[k] == exp, '%s.%s 追加结果与 E1 聚合不符: %s' % (name, k, am[k])
print('[PASS] QW_TO_SPEC_TRUTH / QW_TO_SPEC 契约：8 缺口项按 E1 纯追加 + 既有锚点/顺序零改')

# 2) QW_REASON：新增 3 键扩写 + 既有 3 键保持，红线词0
qp = s.find('QW_REASON={'); qe = s.find('}', qp)
bp = b.find('QW_REASON={'); be = b.find('}', bp)
qr_s, qr_b = s[qp:qe + 1], b[bp:be + 1]
for k in NEW_REASON + OLD_REASON:
    assert '可按需完成相关前置自查' in qr_s.split(k + ':')[1][:200], 'QW_REASON.' + k + ' 未含前置自查'
for ban in ['疗效', '治愈', '诊断', '治疗', '好转', '排毒', '瞑眩', '六维', '五层', '时气形神场空']:
    assert ban not in qr_s, 'QW_REASON 红线词: ' + ban
assert qr_s.replace('，可按需完成相关前置自查', '') == qr_b.replace('，可按需完成相关前置自查', ''), 'QW_REASON 非最小扩写'
print('[PASS] QW_REASON 六键保守扩写一致 + 红线词0 + 最小改动')

# 3) 零改边界：算法/评分内核/三轴主映射/免责尾句/S15S29/既有 A/B 规则逐字全等
for keep in ['var TW_SPEC_TRUTH=twSpecTruthMap()', 'function twSpecTruthMap()', 'HUNPO_34_MAP={',
             'function specSeverity(mid,sid)', 'function quickHealth5(score)',
             'LIUGEN_MAP={eye:', 'CHAIN6=', 'FHES_SIX_SYSTEM/v1',
             '仅为生活方式自我观察参考，不构成医学或心理诊断。', 'CH_MODEL_RULES_SEED']:
    assert (keep in b) == (keep in s), '零改锚点变化: ' + keep

# 除 QW_TO_SPEC_TRUTH / QW_TO_SPEC / QW_REASON 三表外，全文其余完全一致
def blank_three(text):
    out = text
    for name in ['QW_TO_SPEC_TRUTH', 'QW_TO_SPEC', 'QW_REASON']:
        p = out.find(name + '={'); e = out.find('}', p) + 1
        out = out[:p] + name + '={}' + out[e:]
    return out
assert blank_three(s) == blank_three(b), '三表之外存在非预期改动!'
print('[PASS] 三表之外全文逐字零改（算法/内核/主映射/免责/S15S29/既有规则）')

# 4) script 块语法隔离
blocks = re.findall(r'<script(?:\s[^>]*)?>([\s\S]*?)</script>', s)
errs = []; tmp = '_u1_script_check.js'
for i, blk in enumerate(blocks):
    if not blk.strip():
        continue
    open(tmp, 'w', encoding='utf-8').write(blk)
    r = subprocess.run(['node', '--check', tmp], capture_output=True, text=True)
    if r.returncode != 0:
        errs.append((i, r.stderr[:300]))
print('[INFO] script 块', len(blocks), '错', len(errs))
assert not errs, 'JS 语法错: ' + str(errs[:2])
print('[PASS] script 块语法隔离全通过')

# 5) 变异反证：抹掉某缺口项后断言必须 FAIL
mut = s.replace('insight:["cognition","motivation","addiction","substance","eye"]',
                'insight:["cognition","motivation","addiction","substance"]', 1)
try:
    assert 'eye' in map_of(mut, 'QW_TO_SPEC')['insight']
    raise AssertionError('变异反证失效：断言未捕获回退')
except AssertionError as e:
    assert '变异反证失效' not in str(e)
print('[PASS] 变异反证：断言捕获真实回退（非假绿）')

# 6) 逆向重放逐字节回基线 afefb954（逐键移除 ADD 新增项）
rev = s
for name in ['QW_TO_SPEC_TRUTH', 'QW_TO_SPEC']:
    o = rev[rev.find(name + '={'):rev.find('}', rev.find(name + '={')) + 1]
    curmap = map_of(rev, name)
    n = name + '={'
    for ki, k in enumerate(KEYS):
        lst = list(curmap[k])
        for sid in reversed(ADD.get(k, [])):
            assert lst and lst[-1] == sid, '非纯追加尾项，无法逆向: ' + name + '.' + k + ' ' + sid
            lst.pop()
        n += k + ':[' + ','.join('"' + x + '"' for x in lst) + ']' + (',' if ki < 5 else '')
    n += '}'
    assert rev.count(o) == 1
    rev = rev.replace(o, n, 1)
# QW_REASON 段整体逆回基线段（三表之外零改已独立验证）
rp = rev.find('QW_REASON={'); re_ = rev.find('}', rp) + 1
rev = rev[:rp] + b[bp:be + 1] + rev[re_:]
assert rev.encode('utf-8') == bas, '逆向重放未逐字节回基线'
print('[PASS] 逆向重放逐字节回基线 afefb954')

# 7) 正向重放逐字节得当前态
fwd = b
for name in ['QW_TO_SPEC_TRUTH', 'QW_TO_SPEC']:
    o, n = rebuild_table(fwd, name, ADD)
    assert fwd.count(o) == 1
    fwd = fwd.replace(o, n, 1)
for oldtail, newtail in [
    ('建议完成睡眠与精力专项调查"', '建议完成睡眠与精力专项调查，可按需完成相关前置自查"'),
    ('建议了解社交和家庭关系方面的具体情况"', '建议了解社交和家庭关系方面的具体情况，可按需完成相关前置自查"'),
    ('建议了解人际关系和社交方面的具体情况"', '建议了解人际关系和社交方面的具体情况，可按需完成相关前置自查"'),
]:
    assert fwd.count(oldtail) == 1
    fwd = fwd.replace(oldtail, newtail, 1)
assert fwd.encode('utf-8') == cur, '正向重放未逐字节得当前态'
print('[PASS] 正向重放逐字节得当前态 b49de4f1')

os.remove(tmp) if os.path.exists(tmp) else None
print('=== E5 U1 本地验收全绿 ===')
