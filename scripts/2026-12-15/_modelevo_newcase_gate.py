# -*- coding: utf-8 -*-
"""
新案例过闸脚本（固化 2026-12-12 已修判据，供以后新案例直接过闸）
================================================================
用途：新案例按最小集补录前，用本脚本预检——判据全绿即可直接走 modelevo 回路。

判据来源（逐字复用，不重造；代码为权威源）：
  - R5 __r5_consistent / R7 __r7_case_ok
        <- _modelevo_s1_reverify_postdeploy.py（12-12 现态重判，42 PASS/0 FAIL）
  - meGate：B 级 >=1 案例放行；C 级需 >=2 且 enabledAllowed=false（永不启用）
        <- 顾问端真源 function meGate（12-10 阶段4上线）
  - 引擎 eligible = state==='active' && enabled===true && evidence!=='C' && !!source
        <- 顾问端真源 function consModelExplain（12-10 阶段3上线）

边界：
  - 只读真源种子做校验；不写真源、不部署、不联网。
  - 输入案例须已脱敏（who 形如「32岁 女」）、source 可追溯、codes 指向 S 码。
  - 口径=最小集：只补 caseIds + state=active + enabled=true，path/layer 保持留白。
  - 本脚本不替你编案例，也不替你写覆盖层；只回答「这组新案例能否过闸」。

用法：
  python _modelevo_newcase_gate.py --selftest
      内置合法样例 + 4 组变异，证明判据是活的（零假绿）。
  python _modelevo_newcase_gate.py --cases <file.json>
      校验外部新案例清单。JSON 结构见文件末尾 EXAMPLE。
"""
import json, re, sys, copy, hashlib
# 【判据单一真源 2026-12-13】全部判据改从共享模块 import，不再本地复制。
from _modelevo_gate_rules import (
    _r5_consistent, _r7_case_ok, me_gate_ok, eligible, A_CODES, C_CODES,
)

TARGET = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html'

PASS = 0
FAIL = 0
def ck(name, cond, detail=''):
    global PASS, FAIL
    ok = bool(cond)
    PASS += ok
    FAIL += (not ok)
    print(('PASS' if ok else 'FAIL'), name, ('| '+str(detail) if detail and not ok else ''))
    return ok

# ---------- 判据见 _modelevo_gate_rules（单一真源，已 import） ----------

# ---------- 真源只读加载 ----------
def load_seed():
    text = open(TARGET, encoding='utf-8', newline='').read()
    i = text.find('var MODEL_RULES_SEED=')
    j = text.find(';\r\nvar MODEL_CASES_SEED=', i)
    rules = json.loads(text[i+len('var MODEL_RULES_SEED='):j])
    i2 = text.find('var MODEL_CASES_SEED=')
    j2 = text.find(';\r\n', i2)
    cases = json.loads(text[i2+len('var MODEL_CASES_SEED='):j2])
    return text, rules, cases

# ---------- 单组案例过闸 ----------
def gate(group, rules, cases):
    """group = {'code':'S03','cases':[{id,type,title,who,source,codes}, ...]}"""
    code = group.get('code')
    new_cases = group.get('cases') or []
    byc = {r['c']: r for r in rules}
    if code not in byc:
        return False, ['S码 %s 不在34规则内' % code]
    errs = []
    # 1. 每条案例格式/脱敏
    for c in new_cases:
        if not _r7_case_ok(c):
            errs.append('案例 %s 格式/脱敏不合格' % c.get('id'))
        if code not in (c.get('codes') or []):
            errs.append('案例 %s codes 未关联 %s' % (c.get('id'), code))
    ids = [c.get('id') for c in new_cases]
    if len(set(ids)) != len(ids):
        errs.append('案例 id 重复')
    # 2. 最小集注入（隔离态，不改真源）
    r = copy.deepcopy(byc[code])
    r['caseIds'] = ids
    r['state'] = 'active'
    r['enabled'] = True
    # 3. R5 字段/source 双向一致（最小集 path/layer 留白，source 须标留白）
    if not _r5_consistent(r):
        errs.append('R5 字段与 source 不一致（最小集须留白）')
    # 4. meGate 案例数门槛
    if not me_gate_ok(r, ids):
        errs.append('meGate 案例数不足（B>=1 / C>=2）')
    # 5. eligible（C 级恒不进引擎）
    if not eligible(r):
        errs.append('eligible 未通过（C 级永不 enabled，或 state/source 不合）')
    return (len(errs) == 0), errs

# ---------- selftest：证明判据是活的（零假绿） ----------
def selftest(text, rules, cases):
    print('\n=== 静态：判据锚点真在真源 ===')
    ck('真源 meGate 存在', 'function meGate' in text)
    ck('真源 consModelExplain 存在', 'function consModelExplain' in text)
    ck('种子34条', len(rules) == 34 and len({r['c'] for r in rules}) == 34)

    print('\n=== 合法最小集：B级 S03 补1条脱敏案例 -> 过闸 ===')
    good = {'code':'S03', 'cases':[
        dict(id='MC_0035', type='field', title='B级最小集样例',
             who='32岁 女', source='真实采集·编号CX0035·已脱敏', codes=['S03'])
    ]}
    ok, errs = gate(good, rules, cases)
    ck('合法最小集过闸', ok, ';'.join(errs))

    print('\n=== 变异：判据必须真捕获（零假绿） ===')
    # MV-B0：B 级 0 案例
    mv0 = {'code':'S03', 'cases':[]}
    ok0, _ = gate(mv0, rules, cases)
    ck('MV-B0 零案例被 meGate 拦', not ok0)
    # MV-真名：who 未脱敏
    mv1 = {'code':'S03', 'cases':[
        dict(id='MC_0036', type='field', title='t', who='32岁 李悦', source='x', codes=['S03'])
    ]}
    ok1, _ = gate(mv1, rules, cases)
    ck('MV-真名 who 被 R7 拦', not ok1)
    # MV-C偷开：C 级补2条案例仍不得 enabled
    mvc = {'code':'S07', 'cases':[
        dict(id='MC_0037', type='field', title='t', who='30岁 男', source='x', codes=['S07']),
        dict(id='MC_0038', type='field', title='t', who='41岁 女', source='y', codes=['S07']),
    ]}
    okc, _ = gate(mvc, rules, cases)
    ck('MV-C偷开被 eligible 拦', not okc)
    # MV-假绿：source 标留白但 path 填满（与 postdeploy MV6 同源）
    rb = copy.deepcopy(next(r for r in rules if r['c']=='S03'))
    rb['path'] = ['qi']; rb['layer'] = ['body']; rb['breakKey'] = 'qi'
    rb['source'] = 'V2.1 §11.3 B级理论推演（path/layer 留白待验证，不强行补全）'
    ck('MV-假绿(填通路仍标留白)被 R5 拦', not _r5_consistent(rb))

# ---------- 主流程 ----------
def main():
    before = hashlib.md5(open(TARGET,'rb').read()).hexdigest()
    text, rules, cases = load_seed()
    args = sys.argv[1:]
    if not args or args[0] == '--selftest':
        print('== 模式：selftest（判据活体自检）==')
        selftest(text, rules, cases)
    elif args[0] == '--cases' and len(args) >= 2:
        groups = json.load(open(args[1], encoding='utf-8'))
        if isinstance(groups, dict):
            groups = [groups]
        print('== 模式：外部新案例过闸（%d 组）==' % len(groups))
        for g in groups:
            ok, errs = gate(g, rules, cases)
            ck('过闸 %s' % g.get('code'), ok, ';'.join(errs))
    else:
        print(__doc__)
        sys.exit(2)
    after = hashlib.md5(open(TARGET,'rb').read()).hexdigest()
    print('\n=== 真源未被改动：%s ===' % (before == after))
    ck('不写真源（md5 前后一致）', before == after)
    print('\n==== SUMMARY: PASS=%d FAIL=%d ====' % (PASS, FAIL))
    sys.exit(1 if FAIL else 0)

# 输入样例（写入 cases.json 即可用 --cases 校验）：
# [
#   {"code":"S03","cases":[
#     {"id":"MC_0035","type":"field","title":"...","who":"32岁 女",
#      "source":"真实采集·编号CX0035·已脱敏","codes":["S03"]}
#   ]}
# ]

if __name__ == '__main__':
    main()
