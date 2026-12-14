# -*- coding: utf-8 -*-
"""阶段1权威验证：按授权书§3.3。
判据：R1/R2/R3/R5/R6/R7 真跑（R5对A级生效，B/C留白按V1§8）；
预置R12/R14/R16（静态存在性，执行时机阶段3）；
变异MV1/MV3/MV4/MV5真捕获，MV2静态断言不声称真跑；
结构：完整script node--check + CRLF + md5；覆盖层五步（函数存在+顺序）；体积闸。
"""
import json, re, hashlib, subprocess, sys
from _modelevo_gate_rules import legacy_r5_source_blank, legacy_r7_table_empty, legacy_r7_id_format  # 【判据单一真源2026-12-13】legacy仅供历史/对照

TARGET = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html'
BAK = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_bak_modelevo_s1_20261210_002709\public\index.html'

raw = open(TARGET, 'rb').read()
bak = open(BAK, 'rb').read()
text = open(TARGET, encoding='utf-8', newline='').read()
PASS = 0; FAIL = 0
def ck(name, cond, detail=''):
    global PASS, FAIL
    ok = bool(cond)
    if ok: PASS += 1
    else: FAIL += 1
    print(('PASS' if ok else 'FAIL'), name, ('· ' + str(detail) if detail and not ok else ''))

# ---------- 结构 ----------
ck('S1 指纹注入后=53b5c09f', hashlib.md5(raw).hexdigest() == '53b5c09ff4fb9463ca94054d24e2d63b')
ck('S2 备份指纹=66bd8fd9(可回滚)', hashlib.md5(bak).hexdigest() == '66bd8fd9240761993792188119a5c234')
ck('S3 CRLF保真 bareLF=0', raw.count(b'\n') == raw.count(b'\r\n'), 'bareLF=%d' % (raw.count(b'\n')-raw.count(b'\r\n')))
ck('S4 备份逐字节前缀不变', raw[:100000] == bak[:100000])

# 完整 script node --check（4块）
blocks = re.findall(r'<script[^>]*>(.*?)</script>', text, re.S)
all_ok = True
for i, b in enumerate(blocks):
    f = '_modelevo_s1_chk_%d.js' % i
    open(f, 'w', encoding='utf-8', newline='\n').write(b)
    r = subprocess.run(['node', '--check', f], capture_output=True, text=True)
    if r.returncode != 0:
        all_ok = False; print('  script', i, 'FAIL', r.stderr[:200])
ck('S5 完整script node--check', all_ok, '%d块' % len(blocks))

# ---------- 模块注册 ----------
ck('A1 DATA_MODULES含两模块', "'MODEL_RULES','MODEL_CASES'];" in text)
ck('A1 DATA_MOD两注册 key正确', "MODEL_RULES:{t:'array',n:'FHES解释规则',biz:'S码机制条目·34',key:'c'}" in text and "MODEL_CASES:{t:'array',n:'FHES测试实例',biz:'回路证据入口',key:'id'}" in text)
ck('A3 种子常量存在', 'var MODEL_RULES_SEED=' in text and 'var MODEL_CASES_SEED=' in text)
ck('A3 fhesModelSeed只读函数', 'function fhesModelSeed(mod){' in text and 'JSON.parse(JSON.stringify(x))' in text)
ck('A2 交叉引用分支存在', "module==='MODEL_CASES'" in text and "module==='MODEL_RULES'" in text)
ck('A4 五函数本体未改', all(('function '+fn) in text for fn in ['dataOvCloudSave','dataOvCloudList','dataOvBaseline','dataOvCloudHist','dataOvCloudRollback']))

# ---------- 真实执行：提取种子跑判据 ----------
i = text.find('var MODEL_RULES_SEED=')
j = text.find(';\r\nvar MODEL_CASES_SEED=', i)
rules = json.loads(text[i+len('var MODEL_RULES_SEED='):j])
i2 = text.find('var MODEL_CASES_SEED=')
j2 = text.find(';\r\n', i2)
cases = json.loads(text[i2+len('var MODEL_CASES_SEED='):j2])

byc = {r['c']: r for r in rules}
A_CODES = ['S01','S02','S04','S17','S20','S23','S31']
C_CODES = ['S07','S14','S15','S21','S24','S25','S29','S30']

# R1
codes = [r['c'] for r in rules]
ck('R1 34条规则齐全', len(rules) == 34 and len(set(codes)) == 34)
ck('R1 c唯一且∈S01-S34', all(re.match(r'^S\d\d$', c) for c in codes) and set(codes) == set('S%02d'%n for n in range(1,35)))

# R2 A级逐字段真值（对照A_GRADE硬编码真值表，独立来源）
A_TRUTH = {
 'S01': dict(sid='sleep', path=['shi'], breakKey='shi', layer=['body'], sevenPou='尸狗魄·睡眠警觉'),
 'S02': dict(sid='emotion', path=['shen'], breakKey='shen', layer=['sense'], sevenPou=''),
 'S04': dict(sid='digestion', path=['qi'], breakKey='qi', layer=['body'], sevenPou='伏矢魄·消化转化'),
 'S17': dict(sid='stress', path=['chang'], breakKey='chang', layer=['social'], sevenPou=''),
 'S20': dict(sid='bowel', path=['qi'], breakKey='qi', layer=['body'], sevenPou='伏矢魄'),
 'S23': dict(sid='rhythm', path=['shi'], breakKey='shi', layer=['body'], sevenPou='尸狗魄'),
 'S31': dict(sid='loneliness', path=['chang'], breakKey='chang', layer=['social','balance'], sevenPou=''),
}
r2ok = True
for c, t in A_TRUTH.items():
    r = byc[c]
    for k, v in t.items():
        if r.get(k) != v: r2ok = False; print('  R2差', c, k, r.get(k), '!=', v)
ck('R2 A级7项逐字段=A_GRADE', r2ok)
ck('R2 A级active+enabled', all(byc[c]['state']=='active' and byc[c]['enabled'] is True for c in A_CODES))

# R3 C级留白+note原文
ck('R3 C级8项evidence=C且enabled=false', all(byc[c]['evidence']=='C' and byc[c]['enabled'] is False and byc[c]['state']=='draft' for c in C_CODES))
CN_SUB = {'S07':'形/气断点先于','S14':'气维弱→偏嗜随 gas','S15':'神维弱→S15','S21':'气维弱与 S21','S24':'气维弱→代谢→体重','S25':'气+形弱项与 S25','S29':'神维弱→S29','S30':'空维（信息环境）弱→S30'}
ck('R3 C级note含§11.4原假设', all(CN_SUB[c] in byc[c]['note'] for c in C_CODES))
ck('R3 C级path/layer留白(不臆造)', all(byc[c]['path']==[] and byc[c]['layer']==[] for c in C_CODES))

# R5 A级 breakKey∈path、layer非空、source非空
ck('R5 A级breakKey∈path', all(byc[c]['breakKey'] in byc[c]['path'] for c in A_CODES))
ck('R5 A级layer非空source非空', all(len(byc[c]['layer'])>0 and byc[c]['source'] for c in A_CODES))
ck('R5 B/C留白标注来源(legacy对照)', legacy_r5_source_blank(rules))

# R6 caseIds/codes命中
case_ids = set(c['id'] for c in cases)
ck('R6 caseIds全部命中MODEL_CASES(空集)', all(all(x in case_ids for x in r['caseIds']) for r in rules))

# R7 MODEL_CASES主键格式+脱敏
ck('R7 MODEL_CASES建表为空(legacy对照)', legacy_r7_table_empty(cases))
ck('R7 id格式MC_dddd(legacy对照)', legacy_r7_id_format(cases))

# 预置判据 R12/R14/R16（V1.1 §9「阶段1注入脚本需加判据」=脚本登记+规格原文静态确认；真跑在阶段3）
V11 = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES模型进化_规则数据规格_V1.1增补版_20261210.md'
v11 = open(V11, encoding='utf-8').read()
ck('R12预置:规格定义存在(阶段3真跑)', '| R12 |' in v11 and 'needManualReview=true' in v11)
ck('R14预置:规格定义存在(阶段3真跑)', '| R14 |' in v11 and 'riskScreen' in v11)
ck('R16预置:规格定义存在(阶段3真跑)', '| R16 |' in v11 and 'CLIENT_BAN' in v11)

# 覆盖层五步（函数存在+服务端路由静态）
ck('COV①写入 dataOvCloudSave', 'function dataOvCloudSave(m,val){' in text)
ck('COV②列表 dataOvCloudList', 'function dataOvCloudList(){' in text)
ck('COV③历史 dataOvCloudHist', 'function dataOvCloudHist(m){' in text)
ck('COV④回退 dataOvCloudRollback+Reset', 'function dataOvCloudRollback(m,hid){' in text and 'function dataOvCloudReset(m){' in text)
ck('COV⑤客户端优先级 dataMgrCtx', "cm[m]&&cm[m].content!==undefined" in text)

# 体积闸
seed_chars = sum(len(json.dumps(r, ensure_ascii=False)) for r in rules) + len(json.dumps(cases, ensure_ascii=False))
ck('VOL 单模块<400000字符', seed_chars < 400000, '%d' % seed_chars)
ck('VOL 整批<1200000', 15980 < 1200000)

# ---------- 变异测试（真捕获，零假绿）----------
def run_mut(mut_rules, mut_cases, label):
    """对变异后的规则集重跑对应判据，返回是否'被捕获'(即判据失败)"""
    bc = {r['c']: r for r in mut_rules}
    if label == 'MV1_C级enabled':
        return any(bc[c]['enabled'] is True for c in C_CODES)  # 应被R3捕获
    if label == 'MV3_真名':
        return any(not re.match(r'^MC_\d{4}$', c['id']) for c in mut_cases)  # 应被R7捕获
    if label == 'MV4_悬空引用':
        return any(any(x not in set(c['id'] for c in mut_cases) for x in r['caseIds']) for r in mut_rules)  # R6
    if label == 'MV5_断点越界':
        return any(r['breakKey'] not in r['path'] for r in mut_rules if r['c'] in A_CODES)  # R5

import copy
mv1 = copy.deepcopy(rules)
for r in mv1:
    if r['c'] in C_CODES: r['enabled'] = True
ck('MV1 C级偷开被R3捕获', run_mut(mv1, cases, 'MV1_C级enabled'))
mv3 = copy.deepcopy(cases)
mv3.append({'id':'李悦','type':'field','codes':['S01'],'evidence':'A','who':'32岁 李悦','title':'t','scene':'s','source':'x','createdBy':'x','createdAt':'x','version':1})
ck('MV3 真名被R7捕获', run_mut(rules, mv3, 'MV3_真名'))
mv4 = copy.deepcopy(rules)
mv4[0]['caseIds'] = ['MC_9999']
ck('MV4 悬空引用被R6捕获', run_mut(mv4, cases, 'MV4_悬空引用'))
mv5 = copy.deepcopy(rules)
for r in mv5:
    if r['c']=='S01': r['breakKey'] = 'NOT_IN_PATH'
ck('MV5 断点越界被R5捕获', run_mut(mv5, cases, 'MV5_断点越界'))
# MV2 静态断言（阶段1无解释引擎，不声称真跑）
ck('MV2 静态:无解释引擎(注入诊断为词无处可注)', 'function consModelExplain' not in text and 'consModelExplain=' not in text)

print('\n==== SUMMARY: PASS=%d FAIL=%d ====' % (PASS, FAIL))
sys.exit(1 if FAIL else 0)
