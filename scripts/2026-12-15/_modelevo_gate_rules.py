# -*- coding: utf-8 -*-
"""
FHES 模型进化 · 判据单一真源（Single Source of Truth）
====================================================
所有 MODEL_RULES / MODEL_CASES 相关脚本必须 import 本模块，不再各自复制判据函数。
改一处 -> 全部同步，杜绝判据漂移。

判据沿革（代码为权威源）：
  - 新判据（现行，2026-12-12 现态重判）：
      _r5_consistent：字段与 source 双向一致，堵 FULL-A 假绿（填通路仍标留白）。
      _r7_case_ok：主键 ^MC_dddd$、type∈{field,book}、who 脱敏、source/codes 非空、codes∈S码。
      me_gate_ok：B>=1 案例放行；C>=2 但仍不得 enabled。
      eligible：state=active ∧ enabled=true ∧ evidence!='C' ∧ source 非空。
    来源：_modelevo_s1_reverify_postdeploy.py（42 PASS/0 FAIL）、顾问端真源 meGate/consModelExplain。
  - legacy 判据（旧，仅供 _modelevo_bfull_regress.py 历史对照演示，禁止用于现行过闸）：
      legacy_r5_source_blank：只查 source 含"留白"字样（存在假绿漏洞）。
      legacy_r7_table_empty：只查 MODEL_CASES 建表为空（阶段1空表快照）。

常量：
  A_CODES / C_CODES / LEGAL_LAYER —— 与 postdeploy 现态一致。
"""
import re

A_CODES = ['S01', 'S02', 'S04', 'S17', 'S20', 'S23', 'S31']
C_CODES = ['S07', 'S14', 'S15', 'S21', 'S24', 'S25', 'S29', 'S30']
LEGAL_LAYER = {'body', 'sense', 'social', 'balance'}


# ==================== 现行判据（所有过闸/回归脚本用这份） ====================

def _r5_consistent(r):
    if r['c'] in A_CODES:
        return True
    blank = (len(r.get('path', [])) == 0 and len(r.get('layer', [])) == 0)
    says_blank = '留白' in (r.get('source') or '')
    if r['c'] in C_CODES:
        return blank and says_blank and bool(r['source'])   # C 级必须留白
    if blank != says_blank:
        return False                                         # B 级双向一致，堵假绿
    if not blank and r.get('breakKey') not in r.get('path', []):
        return False
    return bool(r['source'])


def _r7_case_ok(c):
    who = c.get('who') or ''
    who_ok = bool(re.match(r'^\d{1,3}岁\s*[男女]$', who))
    return bool(re.match(r'^MC_\d{4}$', c.get('id',''))) and c.get('type') in ('field','book') \
        and who_ok and bool(c.get('source')) and bool(c.get('codes')) \
        and all(re.match(r'^S\d\d$',x) for x in c.get('codes', []))


def me_gate_ok(rule, case_ids):
    """B>=1 案例放行；C>=2 但仅获研究视图资格（仍不得 enabled）。"""
    n = len(case_ids)
    if rule['c'] in C_CODES:
        return n >= 2
    if rule.get('evidence') == 'B':
        return n >= 1
    return True


def eligible(rule):
    """引擎解释资格：active + enabled + 非C + source。C 级恒 False。"""
    return rule.get('state') == 'active' and rule.get('enabled') is True \
        and rule.get('evidence') != 'C' and bool(rule.get('source'))


# ==================== legacy 判据（仅历史对照，禁止现行使用） ====================

def legacy_r5_source_blank(rules):
    """旧 R5：只查 source 含'留白'。—— 假绿漏洞：填了 path/layer 仍标留白也能过。"""
    return all(r['source'] and '留白' in r['source'] for r in rules if r['c'] not in A_CODES)


def legacy_r7_table_empty(cases):
    """旧 R7：只查 MODEL_CASES 建表为空。阶段1空表快照，填任何案例必 FAIL。"""
    return len(cases) == 0


def legacy_r7_id_format(cases):
    """旧 R7 id格式：主键 ^MC_dddd$（阶段1"若非空"断言）。"""
    return all(re.match(r'^MC_\d{4}$', c['id']) for c in cases)


if __name__ == '__main__':
    print(__doc__)
