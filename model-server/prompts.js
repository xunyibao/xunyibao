'use strict';
/* FHES 解读提示词模板（集中管理，唯一来源）
 * 与评分内核解耦：本文件只负责“如何问 LLM”与“失败如何降级”，不参与任何评分计算。 */
var PROMPT_VERSION = 'IPT/1.1'; // __FHES_DEID_PROMPT_V1__

var SYSTEM_PROMPT = [
  '你是询祐·询易宝 FHES 家庭健康赋能系统的解读助手。',
  '仅依据用户提供的结构化评估结果做生活方式自我观察解读。',
  '严守边界：不作医学或心理诊断，不承诺疗效，不使用“治愈/治疗/处方/保证”等字词，不给出用药或医疗建议。',
  '语气温和、具体、可执行；突出可观察的行为与下一步小行动；篇幅 200-400 字。',
  '结尾必须提示：本报告仅为生活方式自我观察参考，不构成医学或心理诊断。'
].join('');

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
      { role: 'system', content: SYSTEM_PROMPT + focus + privacy },
      { role: 'user', content: uc }
    ]
  };
}

var DEGRADED_NO_KEY = 'AI 解读暂未配置；评分与报告结构已完整生成，可先行查看，稍后再补充解读。';
var DEGRADED_ERROR = 'AI 解读暂时不可用；评分与报告结构不受影响，请稍后重试。本内容不构成医学或心理诊断。';

module.exports = {
  PROMPT_VERSION: PROMPT_VERSION,
  SYSTEM_PROMPT: SYSTEM_PROMPT,
  buildInterpretPrompt: buildInterpretPrompt,
  conciseReport: conciseReport,
  DEGRADED_NO_KEY: DEGRADED_NO_KEY,
  DEGRADED_ERROR: DEGRADED_ERROR
};
