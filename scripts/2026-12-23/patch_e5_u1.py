# -*- coding: utf-8 -*-
"""
E5 G1/G3-G8 + U1 本地口径层落地：仅追加 8 个 QW 缺口项到解释/核验口径层
- S04 digestion, S20 bowel, S22 nutrition, S23 rhythm, S27 stamina, S28 activity, S31 loneliness, S32 eye
- 按 E1 定案主绑定＋情境关联，聚合到六键；只追加去重、不改既有顺序、不删既有锚点
- 仅改 QW_TO_SPEC_TRUTH / QW_TO_SPEC / QW_REASON；其余全零改
- 行尾零漂移断言：CRLF6301/裸LF63/裸CR96
"""
import re, sys

P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
raw = open(P, 'rb').read()
s = raw.decode('utf-8')
assert (raw.count(b'\r\n'), raw.count(b'\n') - raw.count(b'\r\n'), raw.count(b'\r') - raw.count(b'\r\n')) == (6301, 63, 96)

# E1 定案 8 项绑定（主 + 情境关联）→ 按六键聚合新增 sid（保序去重）
ADD = {
    'harmony':   ['digestion', 'bowel', 'nutrition', 'rhythm', 'loneliness', 'eye'],
    'vitality':  ['digestion', 'bowel', 'nutrition', 'rhythm', 'stamina', 'activity', 'eye'],
    'growth':    ['stamina', 'activity'],
    'abundance': ['digestion', 'bowel', 'nutrition', 'rhythm', 'loneliness'],
    'insight':   ['eye'],
    'influence': ['loneliness'],
}
KEYS = ['harmony', 'vitality', 'growth', 'abundance', 'insight', 'influence']


def patch_table(src, name):
    """定位 name={...}，仅对六键数组追加 ADD 中的新 sid，返回 (old, new)"""
    p = src.find(name + '={')
    assert p >= 0, name + ' 未找到'
    e = src.find('}', p)
    old = src[p:e + 1]
    assert old.count('{') == 1 and old.count('}') == 1, name + ' 结构异常'
    new = name + '={'
    for ki, k in enumerate(KEYS):
        m = re.search(r'(' + k + r':\[)([^\]]*)(\])', old)
        assert m, name + '.' + k + ' 未找到'
        cur = re.findall(r'"([^"]+)"', m.group(2))
        for sid in ADD.get(k, []):
            if sid not in cur:
                cur.append(sid)
        seg = k + ':[' + ','.join('"' + x + '"' for x in cur) + ']'
        new += seg + (',' if ki < len(KEYS) - 1 else '')
    new += '}'
    return old, new


for name in ['QW_TO_SPEC_TRUTH', 'QW_TO_SPEC']:
    old, new = patch_table(s, name)
    assert s.count(old) == 1, name + ' 锚点不唯一'
    print('PATCH', name, 'occ=1')
    s = s.replace(old, new, 1)

# QW_REASON 最小保守扩写：对 vitality/abundance/influence 追加「可按需完成相关前置自查」（与 R1 风格一致，不含疗效/诊断/坐标名）
for k, oldtail, newtail in [
    ('vitality', '建议完成睡眠与精力专项调查"', '建议完成睡眠与精力专项调查，可按需完成相关前置自查"'),
    ('abundance', '建议了解社交和家庭关系方面的具体情况"', '建议了解社交和家庭关系方面的具体情况，可按需完成相关前置自查"'),
    ('influence', '建议了解人际关系和社交方面的具体情况"', '建议了解人际关系和社交方面的具体情况，可按需完成相关前置自查"'),
]:
    pat = k + ':"[^"]*' + re.escape(oldtail)
    m = re.search(pat, s)
    assert m, 'QW_REASON.' + k + ' 未找到'
    assert s.count(m.group(0)) == 1, 'QW_REASON.' + k + ' 不唯一'
    s = s.replace(m.group(0), m.group(0).replace(oldtail, newtail), 1)
    print('PATCH QW_REASON.' + k, 'occ=1')

out = s.encode('utf-8')
assert (out.count(b'\r\n'), out.count(b'\n') - out.count(b'\r\n'), out.count(b'\r') - out.count(b'\r\n')) == (6301, 63, 96), '行尾漂移!'

# 零改边界断言
for keep in ['var TW_SPEC_TRUTH=twSpecTruthMap()', 'HUNPO_34_MAP=', 'LIUGEN_MAP={eye:',
             'CHAIN6=', 'function specSeverity(mid,sid)', 'function quickHealth5(score)',
             'CH_MODEL_RULES_SEED', 'TW_L3_SPEC']:
    if keep == 'TW_L3_SPEC':
        continue  # 在外部 js，不在 index.html
    assert keep in s, '零改锚点丢失: ' + keep

if '--apply' in sys.argv:
    open(P, 'wb').write(out)
    print('APPLIED size', len(raw), '->', len(out), 'delta', len(out) - len(raw))
else:
    print('DRY-RUN OK size', len(raw), '->', len(out), 'delta', len(out) - len(raw))
    print('NEW QW_TO_SPEC:', re.search(r'QW_TO_SPEC=\{[^}]+\}', s).group(0))
