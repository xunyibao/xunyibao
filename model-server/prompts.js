'use strict';
/* FHES 解读提示词模板（集中管理，唯一来源）
 * 与评分内核解耦：本文件只负责“如何问 LLM”与“失败如何降级”，不参与任何评分计算。 */
var PROMPT_VERSION = 'IPT/1.2'; // __FHES_DEID_PROMPT_V1__

var SYSTEM_PROMPT = [
  '你是询祐·询易宝 FHES 家庭健康赋能系统的解读助手。',
  '仅依据用户提供的结构化评估结果做生活方式自我观察解读。',
  '严守边界：不作医学或心理诊断，不承诺疗效，不使用“治愈/治疗/处方/保证”等字词，不给出用药或医疗建议。',
  '语气温和、具体、可执行；突出可观察的行为与下一步小行动；篇幅 200-400 字。',
  '结尾必须提示：本报告仅为生活方式自我观察参考，不构成医学或心理诊断。'
].join('');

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

function conciseReport(d, report){
  var out = { algo: d.algo, model: d.model, system: d.system, mid: d.mid };
  if (d.fused) out.fused = { idx: d.fused.idx, tier: d.fused.tier && d.fused.tier.name, partial: d.fused.partial };
  var blocks = (report && report.blocks) || [];
  out.systems = blocks.filter(function(b){ return b.type === 'system'; }).map(function(b){
    return { key: b.key, label: b.label, idx: b.idx, tier: b.tier,
      weak: (b.rows||[]).filter(function(r){ return r.idx != null && r.idx < 55; })
        .map(function(r){ return { id:r.id, code:r.code, name:r.name, idx:r.idx, concerns:(r.concerns||[]).slice(0,3) }; }) };
  });
  return out;
}

function buildInterpretPrompt(d, report, opts){
  opts = opts || {};
  var role = opts.role === 'consultant' ? 'consultant' : 'self';
  var audience = opts.audience === 'internal' ? 'internal' : 'client';
  var focus = role === 'consultant'
    ? '面向顾问：用专业但通俗的语言，给出可追问的观察点与陪伴建议。'
    : '面向本人：用第二人称，给出可自行尝试的小行动。';
  var privacy = audience === 'internal'
    ? '可包含面向顾问的内部观察提示，但仍不越医疗边界。'
    : '只对本人可见，避免标签化与他人比较。';
  var data = conciseReport(d, report);
  var deid = opts.deidProfile || null;
  var uc = '请解读以下 FHES 结构化评估结果，输出温和、具体、可执行的中文解读：\n' + JSON.stringify(data);
  if (deid) {
    uc += '\n\n以下是该客户经脱敏的健康画像摘要（仅作生活方式观察，不含任何身份与原始作答信息）：\n' + JSON.stringify(deid);
    uc += '\n请结合这些画像给出更贴合其个人情况的、温和具体可执行的建议；不得据此作诊断、不承诺疗效。';
  }
  return {
    version: PROMPT_VERSION,
    role: role,
    audience: audience,
    deidUsed: !!deid,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT + TIER_CALIBER + BODY_CHANGE_CALIBER + focus + privacy },
      { role: 'user', content: uc }
    ]
  };
}

var DEGRADED_NO_KEY = 'AI 解读暂未配置；评分与报告结构已完整生成，可先行查看，稍后再补充解读。';
var DEGRADED_ERROR = 'AI 解读暂时不可用；评分与报告结构不受影响，请稍后重试。本内容不构成医学或心理诊断。';

module.exports = {
  PROMPT_VERSION: PROMPT_VERSION,
  SYSTEM_PROMPT: SYSTEM_PROMPT,
  TIER_CALIBER: TIER_CALIBER,
  BODY_CHANGE_CALIBER: BODY_CHANGE_CALIBER,
  REDLINE_WORDS: REDLINE_WORDS,
  DISCLAIMER: DISCLAIMER,
  MEDICAL_ADVICE: MEDICAL_ADVICE,
  URGENT_PHRASE: URGENT_PHRASE,
  BODY_SIGNALS: BODY_SIGNALS,
  bodyChangeNote: bodyChangeNote,
  redlineHit: redlineHit,
  buildInterpretPrompt: buildInterpretPrompt,
  conciseReport: conciseReport,
  DEGRADED_NO_KEY: DEGRADED_NO_KEY,
  DEGRADED_ERROR: DEGRADED_ERROR
};
