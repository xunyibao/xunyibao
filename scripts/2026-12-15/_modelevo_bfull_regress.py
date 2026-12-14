# -*- coding: utf-8 -*-
"""
B级19项「完整集」回归预演（隔离验证态，不写真源、不部署）
目的：按现成 _modelevo_s1_reverify_postdeploy.py 的真实判据，预演若把 B级19项
改为完整集（path/breakKey/layer/sevenPou + caseIds + active + enabled）能否过回归。
两组对照：
  FULL-A = 完整集但保留 source 的"留白"字样（数据臆造，仅测判据机械能否过）
  FULL-B = 完整集且 source 换成权威出处（合规写法，去掉"留白"字样）
"""
import json, re, hashlib, copy, sys
from _modelevo_gate_rules import legacy_r5_source_blank, legacy_r7_table_empty, legacy_r7_id_format  # 【判据单一真源2026-12-13】legacy仅供历史/对照

SRC = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html'
text = open(SRC, encoding='utf-8', newline='').read()

i = text.find('var MODEL_RULES_SEED=')
j = text.find(';\r\nvar MODEL_CASES_SEED=', i)
rules0 = json.loads(text[i + len('var MODEL_RULES_SEED='):j])
i2 = text.find('var MODEL_CASES_SEED=')
j2 = text.find(';\r\n', i2)
cases0 = json.loads(text[i2 + len('var MODEL_CASES_SEED='):j2])

A_CODES = ['S01', 'S02', 'S04', 'S17', 'S20', 'S23', 'S31']
C_CODES = ['S07', 'S14', 'S15', 'S21', 'S24', 'S25', 'S29', 'S30']
B_CODES = [r['c'] for r in rules0 if r['evidence'] == 'B']
LEGAL = {'body', 'sense', 'social', 'balance'}

# 完整集：给 19 项 B 级填一组"体系逻辑推导"的通路（仅用于判据预演，非权威出处）
# path∈六维码 shi/shen/qi/chang/kong/xing, layer∈四合法值, breakKey∈path
FULL_FIELDS = {
    'S03': (['qi'], 'qi', ['body'], '伏矢魄'),
    'S05': (['xing'], 'xing', ['body'], ''),
    'S06': (['qi'], 'qi', ['body'], ''),
    'S08': (['qi'], 'qi', ['body'], '伏矢魄·消化转化'),
    'S09': (['qi'], 'qi', ['body'], ''),
    'S10': (['shen'], 'shen', ['sense'], ''),
    'S11': (['chang'], 'chang', ['social'], ''),
    'S12': (['chang'], 'chang', ['social'], ''),
    'S13': (['shen'], 'shen', ['sense'], ''),
    'S16': (['kong'], 'kong', ['balance'], ''),
    'S18': (['shi'], 'shi', ['body'], ''),
    'S19': (['xing'], 'xing', ['body'], ''),
    'S22': (['qi'], 'qi', ['body'], '伏矢魄'),
    'S26': (['xing'], 'xing', ['body'], ''),
    'S27': (['xing'], 'xing', ['body'], ''),
    'S28': (['xing'], 'xing', ['body'], ''),
    'S32': (['xing'], 'xing', ['sense'], ''),   # V2.1 勘误：觉层sense/主通路形(眼根)
    'S33': (['xing'], 'xing', ['body'], ''),
    'S34': (['shen'], 'shen', ['sense'], ''),
}

def build(mode):
    rules = copy.deepcopy(rules0)
    cases = copy.deepcopy(cases0)
    for idx, r in enumerate(rules):
        if r['c'] not in B_CODES:
            continue
        if mode != 'MIN':
            path, bk, layer, seven = FULL_FIELDS[r['c']]
            r['path'], r['breakKey'], r['layer'], r['sevenPou'] = list(path), bk, list(layer), seven
        cid = 'MC_%04d' % (idx + 1)
        cases.append(dict(id=cid, type='field', title='B级完整集预演实例', who='32岁 女',
                          scene='预演占位（非真实采集）', ins='', tip='', kws=[],
                          codes=[r['c']], evidence='B', sev={}, source='预演占位（非真实采集）',
                          createdBy='REGRESSION', createdAt='2026-12-12T00:00:00+08:00', version=1))
        r['caseIds'] = [cid]
        r['state'], r['enabled'] = 'active', True
        if mode in ('FULL-A', 'MIN'):
            pass  # 保留种子原 source（含"留白"）
        else:
            r['source'] = 'V2.1 §11.3 B级理论推演（体系逻辑推导，见回归预演）'  # 去掉"留白"
    return rules, cases

def run(name, rules, cases):
    print('\n========== %s ==========' % name)
    byc = {r['c']: r for r in rules}
    case_ids = set(c['id'] for c in cases)
    res = []
    def ck(label, cond):
        res.append((label, bool(cond)))
        print(('PASS' if cond else 'FAIL'), label)
    # 现成脚本里与"完整集改动"直接相关的判据，逐条重放
    ck('R1 34条齐全', len(rules) == 34 and len(set(r['c'] for r in rules)) == 34)
    ck('R2 A级active+enabled', all(byc[c]['state'] == 'active' and byc[c]['enabled'] is True for c in A_CODES))
    ck('R3 C级仍draft/enabled=false', all(byc[c]['evidence'] == 'C' and byc[c]['enabled'] is False and byc[c]['state'] == 'draft' for c in C_CODES))
    ck('R3 C级path/layer留白(不臆造)', all(byc[c]['path'] == [] and byc[c]['layer'] == [] for c in C_CODES))
    ck('R5 A级breakKey∈path', all(byc[c]['breakKey'] in byc[c]['path'] for c in A_CODES))
    ck('R5 A级layer非空source非空', all(len(byc[c]['layer']) > 0 and byc[c]['source'] for c in A_CODES))
    ck('R5 B/C留白标注来源(legacy对照)', legacy_r5_source_blank(rules))
    ck('R6 caseIds全部命中MODEL_CASES', all(all(x in case_ids for x in r['caseIds']) for r in rules))
    ck('R7 MODEL_CASES建表为空(legacy对照)', legacy_r7_table_empty(cases))
    ck('V1.2 R5-a 全规则layer∈合法集合', all(l in LEGAL for r in rules for l in r.get('layer', [])))
    ck('V1.2 R5-c action/env未用', not any(l in {'action', 'env'} for r in rules for l in r.get('layer', [])))
    # 门槛语义（meGate + 引擎 eligible）重放
    ck('meGate B级≥1案例放行', all(len(byc[c].get('caseIds') or []) >= 1 for c in B_CODES))
    ck('引擎eligible B级active+enabled+evidence!=C+source', all(
        byc[c]['state'] == 'active' and byc[c]['enabled'] is True and byc[c]['evidence'] != 'C' and byc[c]['source']
        for c in B_CODES))
    fails = [l for l, ok in res if not ok]
    print('\n--> %s: PASS=%d FAIL=%d' % (name, len(res) - len(fails), len(fails)))
    if fails:
        print('    失败判据:', ' / '.join(fails))
    return len(fails)

print('B级项数 =', len(B_CODES), '| A=', len(A_CODES), 'C=', len(C_CODES))

rm, cm = build('MIN')
fm = run('MIN：最小集（只补caseIds+active+enabled，path/layer留白）', rm, cm)
ra, ca = build('FULL-A')
fa = run('FULL-A：完整集 + 保留source"留白"字样（自相矛盾，机械过闸）', ra, ca)
rb, cb = build('FULL-B')
fb = run('FULL-B：完整集 + source换权威出处（合规写法）', rb, cb)

print('\n===== CONCLUSION =====')
print('MIN FAIL=%d, FULL-A FAIL=%d, FULL-B FAIL=%d' % (fm, fa, fb))
sys.exit(0)
