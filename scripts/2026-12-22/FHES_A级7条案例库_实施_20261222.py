# -*- coding: utf-8 -*-
"""实施：A级7条案例库数据层补建。二进制保真，唯一锚点，count断言。"""
import hashlib, json

P = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE_MD5 = 'afe186c104dc1d1664e536790ec6393d'

b = open(P, 'rb').read()
assert hashlib.md5(b).hexdigest() == BASE_MD5, '基线指纹不符，停止'

# ---- 行尾基线 ----
crlf0, lf0, cr0 = b.count(b'\r\n'), b.count(b'\n'), b.count(b'\r')

# ---- 7 条案例（书籍方法生活化改写，status=candidate 候选态）----
cases = [
    dict(id='MC_0101', sCode='S01', sid='sleep', evidence='A', breakKey='shi',
         scene='入夜脑子停不下来、越想睡越清醒',
         action='睡前把手机放到够不着的地方，用纸质书或温水泡脚替代刷短视频，给身体一个“今天结束了”的信号',
         freq='每晚睡前1次，约10分钟',
         source='BK01 §9.2 生理能量管理·睡眠关机仪式（生活化改写，非医学结论）'),
    dict(id='MC_0102', sCode='S02', sid='emotion', evidence='A', breakKey='shen',
         scene='一点小事就烦躁、额头紧、心里发慌',
         action='停下来闭眼，慢吸气4秒、慢呼气6秒连做3轮；再用食指从眉心轻轻推到太阳穴10次',
         freq='情绪上来时随做1次，约1分钟',
         source='BK02 §13 额头放松术/4-7-8呼吸（生活化改写，非医学结论）'),
    dict(id='MC_0103', sCode='S04', sid='digestion', evidence='A', breakKey='qi',
         scene='吃饭急、吃完胀、总觉得没吃对',
         action='每天至少一顿饭不看手机不看电脑，专心咀嚼，吃到“不饿了但还能吃几口”就放下筷子',
         freq='每天至少1顿正餐',
         source='BK01 §9.2 正念进食·80%饱腹感（生活化改写，非医学结论）'),
    dict(id='MC_0104', sCode='S17', sid='stress', evidence='A', breakKey='chang',
         scene='一忙起来就透支、累却说不清累在哪',
         action='建一个“能量日记”，每晚记下当天做过的事和做完后的精力打分（1–10分），连记7天，看看哪类事最耗你',
         freq='每晚1次，约10分钟，连续7天',
         source='BK02 §33 能量日记法（生活化改写，非医学结论）'),
    dict(id='MC_0105', sCode='S20', sid='bowel', evidence='A', breakKey='qi',
         scene='久坐一天、肚子胀、排便也不顺',
         action='久坐1小时后起身做5次深蹲或伸个懒腰；下班提前一站下车快走15分钟，让身体动起来',
         freq='每个久坐小时+每日快走1次',
         source='BK01 §9.2 碎片化微运动（生活化改写，非医学结论）'),
    dict(id='MC_0106', sCode='S23', sid='rhythm', evidence='A', breakKey='shi',
         scene='作息总乱、早睡计划坚持不过三天',
         action='不靠意志力硬撑：把一个新习惯“贴”在已有习惯后面，比如“刷完牙就关灯躺下”，从这一个锚点开始',
         freq='每天固定1个锚点时刻',
         source='BK01 §14 习惯叠加法（生活化改写，非医学结论）'),
    dict(id='MC_0107', sCode='S31', sid='loneliness', evidence='A', breakKey='chang',
         scene='想靠近人却总设防、一个人吃饭逛街',
         action='在纸上画10级“信任阶梯”，第1级写一个最小的小行动（如跟店员说声谢谢），做到了、不别扭再往上加一级',
         freq='每周试1级，做完记下感受',
         source='BK01 §12 信任阶梯法（生活化改写，非医学结论）'),
]
DISCLAIM = '仅为生活方式自我观察参考，不构成医学或心理诊断。'
for c in cases:
    c['disclaimer'] = DISCLAIM
    c['status'] = 'candidate'

case_json = json.dumps(cases, ensure_ascii=False, separators=(',', ':'))

# ============ 改动1：回填 7 条 caseIds ============
sid_map = [
    ('S01', 'sleep', 'MC_0101'), ('S02', 'emotion', 'MC_0102'),
    ('S04', 'digestion', 'MC_0103'), ('S17', 'stress', 'MC_0104'),
    ('S20', 'bowel', 'MC_0105'), ('S23', 'rhythm', 'MC_0106'),
    ('S31', 'loneliness', 'MC_0107'),
]
s = b.decode('utf-8')
for code, sid, mc in sid_map:
    anchor = ('"c":"%s","sid":"%s"' % (code, sid)).encode('utf-8')
    assert s.count(anchor.decode('utf-8')) == 1, '锚点不唯一: ' + code
    i = s.find(anchor.decode('utf-8'))
    seg_end = s.find('"version"', i)
    seg = s[i:seg_end]
    old = '"caseIds":[]'
    assert seg.count(old) == 1, 'caseIds锚点不唯一: ' + code + ' count=' + str(seg.count(old))
    new_seg = seg.replace(old, '"caseIds":["%s"]' % mc, 1)
    s = s[:i] + new_seg + s[seg_end:]

b1 = s.encode('utf-8')

# ============ 改动2：插入 CH_MODEL_CASES_SEED（规则数组结束后） ============
# 锚点：规则数组结束 + \r\r\n + MODELEVO_S3 注释开头
ins_anchor = '"awareDim":"环"}];\r\r\n/* ===== MODELEVO_S3'
assert b1.count(ins_anchor.encode('utf-8')) == 1, '插入锚点不唯一'
case_block = (
    'var CH_MODEL_CASES_SEED=' + case_json + ';\r\r\n'
)
b2 = b1.replace(
    ins_anchor.encode('utf-8'),
    ('"awareDim":"环"}];\r\r\n' + case_block + '/* ===== MODELEVO_S3').encode('utf-8'),
    1,
)

# ============ 改动3：插入 chModelLiveCases() 钩子 ============
hook_anchor = 'function chModelLiveRules(){return CH_MODEL_RULES_SEED;}\r\n'
assert b2.count(hook_anchor.encode('utf-8')) == 1, '钩子锚点不唯一'
hook_block = 'function chModelLiveCases(){return CH_MODEL_CASES_SEED;}\r\n'
b3 = b2.replace(hook_anchor.encode('utf-8'), (hook_anchor + hook_block).encode('utf-8'), 1)

# ============ 写入前断言 ============
s3 = b3.decode('utf-8')
assert s3.count('CH_MODEL_CASES_SEED') == 2, '案例库名应2处(定义+钩子)'
assert s3.count('var CH_MODEL_CASES_SEED=') == 1
assert s3.count('function chModelLiveCases()') == 1
# 纯插入会新增行尾计数；保真口径=裸LF不变（不引入裸LF污染），新增段沿用局部既有 \r\r\n / \r\n 风格
assert (b3.count(b'\n') - b3.count(b'\r\n')) == (lf0 - crlf0), '裸LF被破坏'
# JSON 可解析
j = s3.find('var CH_MODEL_CASES_SEED=')
je = s3.find(';\r\r\n', j)
parsed = json.loads(s3[j + len('var CH_MODEL_CASES_SEED='):je])
assert len(parsed) == 7 and [c['id'] for c in parsed] == ['MC_%04d' % x for x in range(101, 108)]

open(P, 'wb').write(b3)
print('WROTE', P)
print('MD5', hashlib.md5(b3).hexdigest(), 'SIZE', len(b3))
print('line-endings CRLF/LF/CR:', b3.count(b'\r\n'), b3.count(b'\n'), b3.count(b'\r'))
print('cases:', len(parsed))
