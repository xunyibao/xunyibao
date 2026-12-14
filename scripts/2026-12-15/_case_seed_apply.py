# -*- coding: utf-8 -*-
"""
34 项占位案例注入（2026-12-13，产品决策变更：先放假案例让模型能用，后续中和）
写入顾问端真源两个种子常量：MODEL_CASES_SEED / MODEL_RULES_SEED。
- 34 条 synthetic 占位案例，id MC_0001..MC_0034，双重打标（synthetic字段 + source前缀）。
- A7：只补 caseIds，state/enabled 不动。
- B19：补 caseIds + active + enabled（meGate B>=1 放行）。
- C8：补 caseIds，state/enabled 保持 draft/false（V2.1 §8 红线）。
- 判据模块不动；CRLF 保真；幂等（重复运行不再追加）。
"""
import json, os, hashlib

T = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html'
STAMP = '2026-12-13T18:20:00+08:00'
PREFIX = '占位假例·待中和·非真实采集|'

with open(T, 'r', encoding='utf-8', newline='') as f:
    text = f.read()
before = hashlib.md5(text.encode('utf-8')).hexdigest()

def seed_span(name, nxt):
    i = text.find('var ' + name + '=')
    assert i >= 0, 'missing ' + name
    j = text.find(';\r\n' + nxt, i) if nxt else text.find(';\r\n', i)
    assert j >= 0, 'missing end of ' + name
    return i, j, len('var ' + name + '=')

i, j, off = seed_span('MODEL_RULES_SEED', 'var MODEL_CASES_SEED=')
rules = json.loads(text[i+off:j])
i2, j2, off2 = seed_span('MODEL_CASES_SEED', None)
cases = json.loads(text[i2+off2:j2])

# 幂等：若已有 synthetic 种子则拒绝重复注入
if any(x.get('synthetic') for x in cases):
    print('IDEMPOTENT SKIP: synthetic cases already present (%d)' % sum(1 for x in cases if x.get('synthetic')))
    raise SystemExit(0)

A = [r for r in rules if r['evidence'] == 'A']
B = [r for r in rules if r['evidence'] == 'B']
C = [r for r in rules if r['evidence'] == 'C']
assert (len(A), len(B), len(C)) == (7, 19, 8), (len(A), len(B), len(C))
assert len(rules) == 34 and len({r['c'] for r in rules}) == 34

# 34 条占位案例（按 S01..S34 顺序，一格一例）
order = sorted(rules, key=lambda r: r['c'])
sex = ['女', '男']
new_cases = []
for idx, r in enumerate(order, 1):
    code = r['c']
    cid = 'MC_%04d' % idx
    who = '%d岁 %s' % (28 + (idx * 3) % 20, sex[idx % 2])
    r['caseIds'] = [cid]
    ev = r['evidence']
    if ev == 'B':
        r['state'] = 'active'
        r['enabled'] = True
    # A 保持原样；C 保持 draft/false（红线）
    new_cases.append({
        'id': cid,
        'type': 'field',
        'title': '%s%s·占位案例' % (code, r.get('n', '')),
        'who': who,
        'scene': '结构占位·非真实场景，仅用于回路连通验证',
        'ins': '待真实案例替换',
        'tip': '',
        'kws': [],
        'codes': [code],
        'evidence': ev,
        'sev': {},
        'source': PREFIX + '%s 结构占位，供解释回路连通验证，须以真实脱敏案例替换' % code,
        'synthetic': True,
        'createdBy': '系统·占位种子2026-12-13',
        'createdAt': STAMP,
        'version': 1,
    })

all_cases = cases + new_cases
rules_json = json.dumps(rules, ensure_ascii=False, separators=(',', ':'))
cases_json = json.dumps(all_cases, ensure_ascii=False, separators=(',', ':'))

# 回写（从后往前替换，避免 offset 失效）
text = text[:i2+off2] + cases_json + text[j2:]
text = text[:i+off] + rules_json + text[j:]

with open(T, 'w', encoding='utf-8', newline='') as f:
    f.write(text)
after = hashlib.md5(text.encode('utf-8')).hexdigest()

print('注入 %d 条占位案例；规则 caseIds 联动 34 项' % len(new_cases))
print('A: caseIds补,state不动 | B: +active/enabled | C: caseIds补,draft/false保留')
print('md5 %s -> %s' % (before[:8], after[:8]))
print('bareLF=%d (应0)' % (text.count('\n') - text.count('\r\n')))
