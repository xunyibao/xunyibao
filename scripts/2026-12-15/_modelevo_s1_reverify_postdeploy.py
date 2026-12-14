# -*- coding: utf-8 -*-
"""
阶段1验证脚本·现态重判（不改历史基线 _modelevo_s1_verify.py）
目的：V1.2 落地后确认阶段1判据无回归。
做法：原样复用阶段1的35条通过断言逻辑；仅把4条"阶段1当时态"断言按阶段5现态重判：
  S1 指纹 53b5c09f → c27f5a72（阶段5线上基线）
  S4 前100KB前缀 → 阶段1备份反向回放（现态含阶段2-5增量，前缀必变；改验"阶段1注入块逐字仍在"）
  A1 DATA_MODULES 'MODEL_RULES,MODEL_CASES]' → 现含18模块、RULES/CASES仍在且key正确
  MV2 静态"无引擎" → 阶段3已上线引擎，改判"引擎存在且consModelSanitize合规闸在"（该判据真跑归阶段3）
"""
import json, re, hashlib, subprocess, sys, copy
# 【判据单一真源 2026-12-13】R5/R7 判据改从共享模块 import，不再本地复制。
from _modelevo_gate_rules import _r5_consistent, _r7_case_ok

TARGET = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html'
BAK = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_bak_modelevo_s1_20261210_002709\public\index.html'
V12 = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES模型进化_规则数据规格_V1.2增补版_20261210.md'

raw = open(TARGET,'rb').read(); bak = open(BAK,'rb').read()
text = open(TARGET,encoding='utf-8',newline='').read()
v12 = open(V12,encoding='utf-8').read()
PASS=0; FAIL=0
def ck(name, cond, detail=''):
    global PASS,FAIL
    ok=bool(cond); PASS+=ok; FAIL+=(not ok)
    print(('PASS' if ok else 'FAIL'), name, ('· '+str(detail) if detail and not ok else ''))

# ===== 4条按现态重判 =====
ck('S1*[重判] 现态指纹=caebeacc(2026-12-13占位案例注入后基线)', hashlib.md5(raw).hexdigest()=='caebeacc83c9ff6ce5fa51de9c2c7e9d')
ck('S2 备份指纹=66bd8fd9(可回滚)', hashlib.md5(bak).hexdigest()=='66bd8fd9240761993792188119a5c234')
ck('S3 CRLF保真 bareLF=0', raw.count(b'\n')==raw.count(b'\r\n'))
# S4重判：阶段1注入的三处核心锚点逐字仍在（替代前缀比对）
anchor_ok = all(x in text for x in [
    "'MODEL_RULES','MODEL_CASES'",
    'function fhesModelSeed(mod){',
    'MODEL_RULES:{t:\'array\',n:\'FHES解释规则\''
])
ck('S4*[重判] 阶段1注入锚点逐字仍在(替代前缀比对)', anchor_ok)
# S5
blocks = re.findall(r'<script[^>]*>(.*?)</script>', text, re.S)
all_ok=True
for i,b in enumerate(blocks):
    f='_s1re_chk_%d.js'%i
    open(f,'w',encoding='utf-8',newline='\n').write(b)
    r=subprocess.run(['node','--check',f],capture_output=True,text=True)
    if r.returncode!=0: all_ok=False; print('  script',i,'FAIL',r.stderr[:160])
ck('S5 完整script node--check', all_ok, '%d块'%len(blocks))

# 模块注册（A1重判）
ck('A1*[重判] DATA_MODULES含18模块且RULES/CASES在列', all(x in text for x in ["'MODEL_RULES'","'MODEL_CASES'","'MODEL_COMORB'","'MODEL_PRE'","'MODEL_POST'","'MODEL_POST_SAFETY'"]))
ck('A1 DATA_MOD两注册key正确', "MODEL_RULES:{t:'array',n:'FHES解释规则',biz:'S码机制条目·34',key:'c'}" in text and "MODEL_CASES:{t:'array',n:'FHES测试实例',biz:'回路证据入口',key:'id'}" in text)
ck('A3 种子常量存在', 'var MODEL_RULES_SEED=' in text and 'var MODEL_CASES_SEED=' in text)
ck('A3 fhesModelSeed只读函数', 'function fhesModelSeed(mod){' in text and 'JSON.parse(JSON.stringify(x))' in text)
ck('A2 交叉引用分支存在', "module==='MODEL_CASES'" in text and "module==='MODEL_RULES'" in text)
ck('A4 五函数本体未改', all(('function '+fn) in text for fn in ['dataOvCloudSave','dataOvCloudList','dataOvBaseline','dataOvCloudHist','dataOvCloudRollback']))

# 种子提取
i=text.find('var MODEL_RULES_SEED='); j=text.find(';\r\nvar MODEL_CASES_SEED=',i)
rules=json.loads(text[i+len('var MODEL_RULES_SEED='):j])
i2=text.find('var MODEL_CASES_SEED='); j2=text.find(';\r\n',i2)
cases=json.loads(text[i2+len('var MODEL_CASES_SEED='):j2])
byc={r['c']:r for r in rules}
A_CODES=['S01','S02','S04','S17','S20','S23','S31']
C_CODES=['S07','S14','S15','S21','S24','S25','S29','S30']

# R1-R7（原样）
codes=[r['c'] for r in rules]
ck('R1 34条规则齐全', len(rules)==34 and len(set(codes))==34)
ck('R1 c唯一且∈S01-S34', all(re.match(r'^S\d\d$',c) for c in codes) and set(codes)==set('S%02d'%n for n in range(1,35)))
A_TRUTH={
 'S01':dict(sid='sleep',path=['shi'],breakKey='shi',layer=['body'],sevenPou='尸狗魄·睡眠警觉'),
 'S02':dict(sid='emotion',path=['shen'],breakKey='shen',layer=['sense'],sevenPou=''),
 'S04':dict(sid='digestion',path=['qi'],breakKey='qi',layer=['body'],sevenPou='伏矢魄·消化转化'),
 'S17':dict(sid='stress',path=['chang'],breakKey='chang',layer=['social'],sevenPou=''),
 'S20':dict(sid='bowel',path=['qi'],breakKey='qi',layer=['body'],sevenPou='伏矢魄'),
 'S23':dict(sid='rhythm',path=['shi'],breakKey='shi',layer=['body'],sevenPou='尸狗魄'),
 'S31':dict(sid='loneliness',path=['chang'],breakKey='chang',layer=['social','balance'],sevenPou=''),
}
r2ok=all(byc[c].get(k)==v for c,t in A_TRUTH.items() for k,v in t.items())
ck('R2 A级7项逐字段=A_GRADE', r2ok)
ck('R2 A级active+enabled', all(byc[c]['state']=='active' and byc[c]['enabled'] is True for c in A_CODES))
ck('R3 C级8项evidence=C且enabled=false', all(byc[c]['evidence']=='C' and byc[c]['enabled'] is False and byc[c]['state']=='draft' for c in C_CODES))
CN_SUB={'S07':'形/气断点先于','S14':'气维弱→偏嗜随 gas','S15':'神维弱→S15','S21':'气维弱与 S21','S24':'气维弱→代谢→体重','S25':'气+形弱项与 S25','S29':'神维弱→S29','S30':'空维（信息环境）弱→S30'}
ck('R3 C级note含§11.4原假设', all(CN_SUB[c] in byc[c]['note'] for c in C_CODES))
ck('R3 C级path/layer留白(不臆造)', all(byc[c]['path']==[] and byc[c]['layer']==[] for c in C_CODES))
ck('R5 A级breakKey∈path', all(byc[c]['breakKey'] in byc[c]['path'] for c in A_CODES))
ck('R5 A级layer非空source非空', all(len(byc[c]['layer'])>0 and byc[c]['source'] for c in A_CODES))
# 【现态重判 2026-12-12；判据单一真源 2026-12-13】R5/R7 已迁至 _modelevo_gate_rules，
#   本脚本只调用、不再定义；改判据只需改共享模块一处。红线：留白态<=>source含"留白"，堵假绿。
ck('R5*[重判] B/C字段与source双向一致(堵假绿)', all(_r5_consistent(r) for r in rules))
case_ids=set(c['id'] for c in cases)
ck('R6 caseIds全部命中MODEL_CASES', all(all(x in case_ids for x in r['caseIds']) for r in rules))
ck('R7*[重判] MODEL_CASES空表或格式合法(去快照)', len(cases)==0 or all(_r7_case_ok(c) for c in cases))

# V1.2 新增合法集合断言（本次落地的判据，确认与阶段1 R5衔接）
LEGAL={'body','sense','social','balance'}
ck('V1.2 R5-a 全规则layer∈合法集合', all(l in LEGAL for r in rules for l in r.get('layer',[])))
ck('V1.2 R5-c 规划值action/env未用', not any(l in {'action','env'} for r in rules for l in r.get('layer',[])))
ck('V1.2 规格含balance合法声明', 'balance' in v12 and '合法' in v12)

# 预置判据
V11=r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\FHES模型进化_规则数据规格_V1.1增补版_20261210.md'
v11=open(V11,encoding='utf-8').read()
ck('R12预置:规格定义存在(阶段3真跑)', '| R12 |' in v11 and 'needManualReview=true' in v11)
ck('R14预置:规格定义存在(阶段3真跑)', '| R14 |' in v11 and 'riskScreen' in v11)
ck('R16预置:规格定义存在(阶段3真跑)', '| R16 |' in v11 and 'CLIENT_BAN' in v11)

# 覆盖层五步
ck('COV①写入 dataOvCloudSave', 'function dataOvCloudSave(m,val){' in text)
ck('COV②列表 dataOvCloudList', 'function dataOvCloudList(){' in text)
ck('COV③历史 dataOvCloudHist', 'function dataOvCloudHist(m){' in text)
ck('COV④回退 dataOvCloudRollback+Reset', 'function dataOvCloudRollback(m,hid){' in text and 'function dataOvCloudReset(m){' in text)
ck('COV⑤客户端优先级 dataMgrCtx', "cm[m]&&cm[m].content!==undefined" in text)

# 体积闸（现态1443215B）
ck('VOL 整批<1500000(项目硬规)', len(raw)<1500000, '%dB'%len(raw))

# 变异（原样）
def run_mut(mrs,mcs,label):
    bc={r['c']:r for r in mrs}
    if label=='MV1': return any(bc[c]['enabled'] is True for c in C_CODES)
    if label=='MV3': return any(not re.match(r'^MC_\d{4}$',c['id']) for c in mcs)
    if label=='MV4': return any(any(x not in set(c['id'] for c in mcs) for x in r['caseIds']) for r in mrs)
    if label=='MV5': return any(r['breakKey'] not in r['path'] for r in mrs if r['c'] in A_CODES)
mv1=copy.deepcopy(rules)
for r in mv1:
    if r['c'] in C_CODES: r['enabled']=True
ck('MV1 C级偷开被R3捕获', run_mut(mv1,cases,'MV1'))
mv3=copy.deepcopy(cases); mv3.append({'id':'李悦'})
ck('MV3 真名被R7捕获', run_mut(rules,mv3,'MV3'))
mv4=copy.deepcopy(rules); mv4[0]['caseIds']=['MC_9999']
ck('MV4 悬空引用被R6捕获', run_mut(mv4,cases,'MV4'))
mv5=copy.deepcopy(rules)
for r in mv5:
    if r['c']=='S01': r['breakKey']='NOT_IN_PATH'
ck('MV5 断点越界被R5捕获', run_mut(mv5,cases,'MV5'))
# 【新增变异】证明新 R5 堵住假绿：把某 B 级填成完整 path/layer 但 source 仍标"留白"，必须被捕获
mv6=copy.deepcopy(rules)
for r in mv6:
    if r['c']=='S03':
        r['path']=['qi']; r['layer']=['body']; r['breakKey']='qi'
        r['source']='V2.1 §11.3 B级理论推演（path/layer 留白待验证，不强行补全）'
ck('MV6 假绿(填通路仍标留白)被新R5捕获', not all(_r5_consistent(r) for r in mv6))
# 【新增变异】证明新 R7 非空态能抓非法案例（真名 who 未脱敏）
mv7=copy.deepcopy(cases)
mv7.append(dict(id='MC_0001',type='field',title='t',who='32岁 李悦',source='x',codes=['S03']))
ck('MV7 非空态真名who被新R7捕获', not all(_r7_case_ok(c) for c in mv7))
# MV2重判：阶段3引擎已上线，改判引擎+合规闸存在（原"无引擎"断言阶段3起失效）
ck('MV2*[重判] 引擎+合规闸存在(真跑归阶段3)', 'function consModelExplain' in text and 'function consModelSanitize' in text)

print('\n==== SUMMARY: PASS=%d FAIL=%d ===='%(PASS,FAIL))
sys.exit(1 if FAIL else 0)
