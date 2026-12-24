# -*- coding: utf-8 -*-
import io, os, hashlib
P = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/fhes-model-svc/prompts.js"
M = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/fhes-model-svc/model-manifest.json"

def rd(p):
    with open(p, 'rb') as f: return f.read()
def md5(b): return hashlib.md5(b).hexdigest()

orig = rd(P)
assert b'\r' not in orig, 'prompts.js not pure LF'
assert orig.count(b'\n') == 65 and len(orig) == 3406, (orig.count(b'\n'), len(orig))
s = orig.decode('utf-8')

def rep(old, new, expect=1):
    global s
    n = s.count(old)
    assert n == expect, ('anchor count', n, expect, old[:80])
    s = s.replace(old, new)

# 1) 版本跃迁
rep("var PROMPT_VERSION = 'IPT/1.1';", "var PROMPT_VERSION = 'IPT/1.2';")

# 2) 在三要素 SYSTEM_PROMPT 之后插入五档口径 + P1 保守口径（单一词表/函数）
anchor = "].join('');\n\nfunction conciseReport"
assert s.count(anchor) == 1
caliber = """].join('');

// __FHES_P1_TIER_CALIBER_V1__ 五档口径（与 kernel.js TIERS 同源：化境85/通透70/觉醒55/探索40/蛰伏<40；算法不动）
var TIER_CALIBER = [
  '健康档位一律使用现行五档：化境(≥85)、通透(≥70)、觉醒(≥55)、探索(≥40)、蛰伏(<40)。',
  '「满格/充足/预警/失衡」为旧四档过时口径，禁止原样输出；命中旧档名时须改写为现行五档区间表述。',
  '不得另行发明档位名称或改动档位阈值；档位仅作生活方式观察参考，不作诊断结论。'
].join('');

// __FHES_P1_BODY_CALIBER_V1__ 身体感受变化说明（保守口径，与 06-合规词表 同源）
// 对外禁称「调理反应/好转反应/排毒反应/瞑眩反应」；红线词表为三处落地唯一来源。
var REDLINE_WORDS = ['好转','好转反应','瞑眩','瞑眩反应','排毒','排毒反应','见效','起效','奏效','奇效','神效','疗程','见效期','修复反应','整健反应','别去医院','不用就医','停药','不用吃药','扛过去就好','这是正常反应别管它','治愈','根治','保证','处方','药到','包好','必然改善','一定能','确诊','器质性','病理'];
var DISCLAIMER = '本报告仅为生活方式自我观察参考，不构成医学或心理诊断。';
var MEDICAL_ADVICE = '如不适持续超过数日、明显加重或影响日常生活，请咨询专业医疗机构。';
var URGENT_PHRASE = '立即寻求紧急帮助';
var BODY_SIGNALS = {
  sleep:'开始记录作息后，部分人短期内可能仍感入睡慢或夜间易醒',
  mood:'做情绪觉察练习的早期，有人会短暂感到情绪起伏更明显',
  digestion:'调整饮食记录后，部分人短期可能有排便次数或形状的波动',
  fatigue:'增加日常活动记录的初期，有人会感到短暂疲乏或困倦',
  muscle:'开始新的活动或练习后，局部短暂酸胀较常见',
  head:'作息记录调整期，部分人可能有轻微头晕',
  heart:'情绪与作息觉察期，有人会更注意到心跳感受',
  skin:'生活记录调整期，皮肤状态可能有短期波动'
};
var BODY_CHANGE_CALIBER = [
  '涉及练习/调整后的身体感受时，只能作「身体感受变化说明」，不得称为调理反应、好转反应、排毒反应或瞑眩反应。',
  '每条说明须同时具备三要素：①体验式描述（用「可能/有人会/部分人短期」等限定词）；②个体差异声明（因人而异、并非人人出现、与本系统评分无因果关系）；③就医提示（持续超过数日或明显加重→咨询专业医疗机构；急症→立即寻求紧急帮助）。',
  '严禁因果链：做了练习→出现感受→说明在好转/在排毒/评分提高。感受只作观察记录，与评分和疗效无关。',
  '禁用词（含但不限）：好转、瞑眩、排毒、见效、起效、疗程、修复反应、整健反应、治愈、根治、保证、处方、确诊、停药、别去医院、扛过去就好；不得劝阻就医或停药。',
  '免责尾句必须逐字使用：本报告仅为生活方式自我观察参考，不构成医学或心理诊断。',
  '触发就医提示时逐字使用：如不适持续超过数日、明显加重或影响日常生活，请咨询专业医疗机构；急症用：立即寻求紧急帮助。'
].join('');

// 三处落地统一同源函数：返回含三要素的完整说明（体验式描述 + 个体差异 + 就医提示 + 免责尾句）
function bodyChangeNote(dimKey, highConcern){
  var desc = BODY_SIGNALS[dimKey] || '开始新的生活记录与练习后，部分人短期可能有轻微、暂时的身体感受变化';
  return desc + '；因人而异，并非人人出现，也与本系统评分无因果关系。' +
    (highConcern ? MEDICAL_ADVICE : '') + DISCLAIMER;
}
function redlineHit(text){
  var s = String(text || ''), hits = [];
  for (var i = 0; i < REDLINE_WORDS.length; i++) if (s.indexOf(REDLINE_WORDS[i]) >= 0) hits.push(REDLINE_WORDS[i]);
  return hits;
}

function conciseReport"""
s = s.replace(anchor, caliber, 1)

# 3) system 消息拼接五档口径与 P1 口径
rep("{ role: 'system', content: SYSTEM_PROMPT + focus + privacy }",
    "{ role: 'system', content: SYSTEM_PROMPT + TIER_CALIBER + BODY_CHANGE_CALIBER + focus + privacy }")

# 4) 导出新常量/函数供三处同源调用（RAG 后处理、报告留意项、顾问建议）
rep("""  SYSTEM_PROMPT: SYSTEM_PROMPT,
  buildInterpretPrompt: buildInterpretPrompt,""",
    """  SYSTEM_PROMPT: SYSTEM_PROMPT,
  TIER_CALIBER: TIER_CALIBER,
  BODY_CHANGE_CALIBER: BODY_CHANGE_CALIBER,
  REDLINE_WORDS: REDLINE_WORDS,
  DISCLAIMER: DISCLAIMER,
  MEDICAL_ADVICE: MEDICAL_ADVICE,
  URGENT_PHRASE: URGENT_PHRASE,
  BODY_SIGNALS: BODY_SIGNALS,
  bodyChangeNote: bodyChangeNote,
  redlineHit: redlineHit,
  buildInterpretPrompt: buildInterpretPrompt,""")

out = s.encode('utf-8')
assert b'\r' not in out, 'CR introduced'
with open(P, 'wb') as f: f.write(out)

# 5) manifest 版本对齐（单一版本源）
mb = rd(M)
assert b'\r' not in mb
ms = mb.decode('utf-8')
assert ms.count('"promptVer": "IPT/1.1"') == 1
ms = ms.replace('"promptVer": "IPT/1.1"', '"promptVer": "IPT/1.2"')
with open(M, 'wb') as f: f.write(ms.encode('utf-8'))

print('prompts', md5(orig), '->', md5(out), len(orig), '->', len(out), 'LF', out.count(b'\n'))
print('manifest', md5(mb), '->', md5(ms.encode('utf-8')))
