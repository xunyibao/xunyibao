# -*- coding: utf-8 -*-
"""
G2 R1 本地实施：CLI index.html 唯一 bytes 锚点补丁
- 仅改解释/核验口径层（QW_TO_SPEC_TRUTH / QW_TO_SPEC / QW_REASON）与 CH_MODEL_RULES_SEED S15/S29 source 口径
- 守红线：算法/评分内核/三轴主映射/TW_L3_SPEC/TW_SPEC_TRUTH 生成逻辑/actions.js 全零改
- 行尾零漂移断言：CRLF6301/裸LF63/裸CR96
"""
import sys

P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'

raw = open(P, 'rb').read()
s = raw.decode('utf-8')
orig_len = len(raw)
orig_crlf = raw.count(b'\r\n')
orig_lf = raw.count(b'\n')
orig_cr = raw.count(b'\r')
assert (orig_crlf, orig_lf - orig_crlf, orig_cr - orig_crlf) == (6301, 63, 96), '基线行尾不符'

# ---- 补丁 1：QW_TO_SPEC_TRUTH（口径一致性登记，运行时被 TW_SPEC_TRUTH 覆盖）----
old1 = 'QW_TO_SPEC_TRUTH={harmony:["emotion","cognition","meaning","environment","seasonal"],vitality:["sleep","energy","respiration","immunity","exercise","resilience"],growth:["motivation","meaning"],abundance:["social","emotion","diet"],insight:["cognition","motivation"],influence:["social","emotion"]}'
new1 = 'QW_TO_SPEC_TRUTH={harmony:["emotion","cognition","meaning","environment","seasonal","addiction","substance"],vitality:["sleep","energy","respiration","immunity","exercise","resilience"],growth:["motivation","meaning","addiction","substance"],abundance:["social","emotion","diet"],insight:["cognition","motivation","addiction","substance"],influence:["social","emotion"]}'

# ---- 补丁 2：QW_TO_SPEC（真正生效：quickPushAdvice + unifiedRecommend）----
old2 = 'QW_TO_SPEC={harmony:["emotion","cognition","meaning"],vitality:["sleep","energy","respiration","immunity"],growth:["motivation","meaning"],abundance:["social","emotion","diet"],insight:["cognition","motivation"],influence:["social","emotion"]}'
new2 = 'QW_TO_SPEC={harmony:["emotion","cognition","meaning","addiction","substance"],vitality:["sleep","energy","respiration","immunity"],growth:["motivation","meaning","addiction","substance"],abundance:["social","emotion","diet"],insight:["cognition","motivation","addiction","substance"],influence:["social","emotion"]}'

# ---- 补丁 3：QW_REASON（解释口径保守扩写，不写疗效/诊断/坐标名）----
old3 = 'QW_REASON={harmony:"您的身心和谐度有待提升，建议进一步了解情绪和认知方面的具体情况",vitality:"您的活力指数偏低，可能与睡眠/精力/免疫有关，建议完成睡眠与精力专项调查",growth:"您的自我成长维度偏低，建议进一步探索动力和方向感方面的具体情况",abundance:"您的生活丰盈度有待提升，建议了解社交和家庭关系方面的具体情况",insight:"您的洞察判断力偏低，建议进一步了解认知和决策方面的具体情况",influence:"您的社会影响力偏低，建议了解人际关系和社交方面的具体情况"}'
new3 = 'QW_REASON={harmony:"您的身心和谐度有待提升，建议进一步了解情绪、生活节律及习惯依赖方面的具体情况，可按需完成相关前置自查",vitality:"您的活力指数偏低，可能与睡眠/精力/免疫有关，建议完成睡眠与精力专项调查",growth:"您的自我成长维度偏低，建议进一步探索动力、方向感及习惯依赖方面的具体情况，可按需完成相关前置自查",abundance:"您的生活丰盈度有待提升，建议了解社交和家庭关系方面的具体情况",insight:"您的洞察判断力偏低，建议进一步了解认知、决策及冲动习惯方面的具体情况，可按需完成相关前置自查",influence:"您的社会影响力偏低，建议了解人际关系和社交方面的具体情况"}'

# ---- 补丁 4/5：CH_MODEL_RULES_SEED S15/S29 source 口径（整条对象唯一锚点，不误伤其余 6 条 C 级留白）----
old4 = '{"c":"S15","sid":"addiction","n":"成瘾倾向","evidence":"C","path":[],"breakKey":"","layer":[],"sevenPou":"","pattern":"single","status":"N","state":"draft","enabled":false,"source":"V2.1 §11.4 待验证假设（留白，不进解释）","caseIds":["MC_0203"],"note":"神维弱→S15，且与 S29 可分离","version":1,"updatedAt":"2026-12-10T00:27:00+08:00","updatedBy":"系统·阶段1种子","awareDim":"行"}'
new4 = old4.replace('"source":"V2.1 §11.4 待验证假设（留白，不进解释）"',
                    '"source":"L1 前置题可判定＋主理人授权解除留白口径；X 归集证据待补（不臆造 path）；C 级 draft 不进对客主链"')

old5 = '{"c":"S29","sid":"substance","n":"物质依赖","evidence":"C","path":[],"breakKey":"","layer":[],"sevenPou":"","pattern":"single","status":"N","state":"draft","enabled":false,"source":"V2.1 §11.4 待验证假设（留白，不进解释）","caseIds":["MC_0207"],"note":"神维弱→S29，与 S15 可分离","version":1,"updatedAt":"2026-12-10T00:27:00+08:00","updatedBy":"系统·阶段1种子","awareDim":"行"}'
new5 = old5.replace('"source":"V2.1 §11.4 待验证假设（留白，不进解释）"',
                    '"source":"L1 前置题可判定＋主理人授权解除留白口径；X 归集证据待补（不臆造 path）；C 级 draft 不进对客主链"')

patches = [('QW_TO_SPEC_TRUTH', old1, new1),
           ('QW_TO_SPEC', old2, new2),
           ('QW_REASON', old3, new3),
           ('CH_SEED_S15', old4, new4),
           ('CH_SEED_S29', old5, new5)]

for name, o, n in patches:
    c = s.count(o)
    print('CHECK', name, 'occurrences=', c)
    assert c == 1, '锚点不唯一: %s = %d' % (name, c)
    s = s.replace(o, n, 1)

out = s.encode('utf-8')
ocrlf = out.count(b'\r\n')
olf = out.count(b'\n')
ocr = out.count(b'\r')
print('LINE-ENDING', (ocrlf, olf - ocrlf, ocr - ocrlf))
assert (ocrlf, olf - ocrlf, ocr - ocrlf) == (6301, 63, 96), '行尾漂移!'

# 零改边界断言（算法/评分内核/三轴主映射全零改）
for keep in ['var TW_SPEC_TRUTH=twSpecTruthMap()', 'HUNPO_34_MAP=',
             'function specSeverity(mid,sid)', 'function quickHealth5(score)',
             'LIUGEN_MAP={eye:', 'CHAIN6=']:
    assert keep in s, '零改锚点丢失: ' + keep
    assert keep in s, '零改锚点丢失: ' + keep

if '--apply' in sys.argv:
    open(P, 'wb').write(out)
    print('APPLIED size', orig_len, '->', len(out), 'delta', len(out) - orig_len)
else:
    print('DRY-RUN OK size', orig_len, '->', len(out), 'delta', len(out) - orig_len)
