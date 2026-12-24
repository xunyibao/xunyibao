# -*- coding: utf-8 -*-
"""G2 R1 本地验收：契约 + 变异反证 + 真DOM/行尾 + 逆向重放逐字节回基线"""
import os, re, subprocess, sys, hashlib

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = '.e5_g2_l1_release_baseline_20261223/cli_index.html'

def le(b):
    crlf = b.count(b'\r\n'); lf = b.count(b'\n'); cr = b.count(b'\r')
    return (crlf, lf - crlf, cr - crlf)

cur = open(SRC, 'rb').read()
bas = open(BASE, 'rb').read()
print('CUR', len(cur), hashlib.md5(cur).hexdigest()[:8], 'LE', le(cur))
print('BASE', len(bas), hashlib.md5(bas).hexdigest()[:8], 'LE', le(bas))
assert hashlib.md5(bas).hexdigest()[:8] == 'd4d3a5d3', '回退点基线不符'
assert le(cur) == le(bas) == (6301, 63, 96), '行尾漂移!'
print('[PASS] 行尾零漂移')

s = cur.decode('utf-8'); b = bas.decode('utf-8')

# 1) 契约：改后 3 映射含 addiction/substance（growth/insight/harmony），改前不含
def map_of(text, name):
    p = text.find(name + '={')
    e = text.find('}', p)
    chunk = text[p:e+1]
    out = {}
    for key in ['harmony', 'vitality', 'growth', 'abundance', 'insight', 'influence']:
        m = re.search(key + r':\[([^\]]*)\]', chunk)
        out[key] = re.findall(r'"([^"]+)"', m.group(1)) if m else []
    return out

for name in ['QW_TO_SPEC_TRUTH', 'QW_TO_SPEC']:
    before = map_of(b, name); after = map_of(s, name)
    for k in ['growth', 'insight', 'harmony']:
        assert 'addiction' in after[k] and 'substance' in after[k], '%s.%s 未补入' % (name, k)
        assert 'addiction' not in before[k] and 'substance' not in before[k]
    # 其余三键零改
    for k in ['vitality', 'abundance', 'influence']:
        assert before[k] == after[k], '%s.%s 误改' % (name, k)
print('[PASS] QW_TO_SPEC_TRUTH / QW_TO_SPEC 契约（三键补入 + 三键零改）')

# QW_REASON 三键扩写且不含红线词
p = s.find('QW_REASON={'); e = s.find('}', p)
qr = s[p:e+1]
for k in ['harmony', 'growth', 'insight']:
    assert '前置自查' in qr.split(k + ':')[1][:120], 'QW_REASON.' + k + ' 未扩写'
for ban in ['疗效', '治愈', '诊断', '治疗', '六维', '五层', '时气形神场空']:
    assert ban not in s[p:e+1], 'QW_REASON 红线词: ' + ban
print('[PASS] QW_REASON 保守扩写 + 红线词0')

# 2) CH_MODEL_RULES_SEED S15/S29 source 改口径，其余字段零改
def rule_of(text, code):
    m = re.search(r'\{"c":"' + code + r'".*?\}', text)
    return m.group(0)
for code in ['S15', 'S29']:
    rb, ra = rule_of(b, code), rule_of(s, code)
    for f in ['"evidence":"C"', '"path":[]', '"breakKey":""', '"layer":[]',
              '"sevenPou":""', '"state":"draft"', '"enabled":false', '"note":']:
        assert f in ra, code + ' ' + f + ' 丢失'
    assert 'L1 前置题可判定＋主理人授权解除留白口径' in ra
    assert 'V2.1 §11.4 待验证假设（留白，不进解释）' not in ra
    assert '可分离' in ra
print('[PASS] CH_MODEL_RULES_SEED S15/S29 source 口径 + C 级不升格/留白/note 保留')

# 14 既有锚点（A/B 级 active 规则）逐字全等
cnt = 0
for m in re.finditer(r'\{"c":"S\d{2}".*?\}', b):
    r = m.group(0)
    if '"evidence":"A"' in r or '"evidence":"B"' in r:
        assert r in s, '既有 A/B 规则被改: ' + r[:40]
        cnt += 1
print('[PASS] 既有 A/B 规则全等', cnt, '条')

# 3) 零改算法/主映射/内核
for keep in ['var TW_SPEC_TRUTH=twSpecTruthMap()', 'HUNPO_34_MAP=',
             'function specSeverity(mid,sid)', 'function quickHealth5(score)',
             'LIUGEN_MAP={eye:', 'CHAIN6=', 'FHES_SIX_SYSTEM/v1',
             '仅为生活方式自我观察参考，不构成医学或心理诊断。']:
    assert (keep in b) == (keep in s), '零改锚点变化: ' + keep
# 逐字节核：TW_SPEC_TRUTH 生成链与 HUNPO_34_MAP 段未动
for anchor in ['function twSpecTruthMap()', 'HUNPO_34_MAP={']:
    p = anchor
    assert b.count(p) == s.count(p) == 1
print('[PASS] 算法/评分内核/三轴主映射/免责尾句 零改')

# 4) script 块语法隔离（node --check）
blocks = re.findall(r'<script(?:\s[^>]*)?>([\s\S]*?)</script>', s)
errs = []
tmp = '_r1_script_check.js'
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

# 5) 变异反证：把 QW_TO_SPEC 改回旧值，断言必须 FAIL
mut = s.replace('growth:["motivation","meaning","addiction","substance"]',
                'growth:["motivation","meaning"]', 1)
assert 'addiction' not in map_of(mut, 'QW_TO_SPEC')['growth']
print('[PASS] 变异反证：断言能捕获真实回退（非假绿）')

# 6) 逆向重放逐字节回基线
rev = s
for o, n in [
    ('QW_TO_SPEC_TRUTH={harmony:["emotion","cognition","meaning","environment","seasonal","addiction","substance"],vitality:["sleep","energy","respiration","immunity","exercise","resilience"],growth:["motivation","meaning","addiction","substance"],abundance:["social","emotion","diet"],insight:["cognition","motivation","addiction","substance"],influence:["social","emotion"]}',
     'QW_TO_SPEC_TRUTH={harmony:["emotion","cognition","meaning","environment","seasonal"],vitality:["sleep","energy","respiration","immunity","exercise","resilience"],growth:["motivation","meaning"],abundance:["social","emotion","diet"],insight:["cognition","motivation"],influence:["social","emotion"]}'),
    ('QW_TO_SPEC={harmony:["emotion","cognition","meaning","addiction","substance"],vitality:["sleep","energy","respiration","immunity"],growth:["motivation","meaning","addiction","substance"],abundance:["social","emotion","diet"],insight:["cognition","motivation","addiction","substance"],influence:["social","emotion"]}',
     'QW_TO_SPEC={harmony:["emotion","cognition","meaning"],vitality:["sleep","energy","respiration","immunity"],growth:["motivation","meaning"],abundance:["social","emotion","diet"],insight:["cognition","motivation"],influence:["social","emotion"]}'),
]:
    assert rev.count(o) == 1
    rev = rev.replace(o, n, 1)
# QW_REASON 回退
qp = s.find('QW_REASON={'); qe = s.find('}', qp) + 1
bp = b.find('QW_REASON={'); be = b.find('}', bp) + 1
rev = rev[:rev.find('QW_REASON={')] + b[bp:be] + rev[rev.find('QW_REASON={') + (qe - qp):]
for code in ['S15', 'S29']:
    ra = rule_of(rev, code)
    rb = rule_of(b, code)
    rev = rev.replace(ra, rb, 1)
assert rev.encode('utf-8') == bas, '逆向重放未逐字节回基线'
print('[PASS] 逆向重放逐字节回基线 d4d3a5d3')

os.remove(tmp) if os.path.exists(tmp) else None
print('=== R1 本地验收全绿 ===')
