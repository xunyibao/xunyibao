// data/disclaimers.js — 医疗声明数据层
// 来源：《询易宝用户权限与标签体系设计 V1.2》第三节（声明内容已过律师审核，2026.08）
// 规则：涉及医疗风险数据的调查表，用户自行填写前必须签署声明。
// 版本管理：v1.0；版本更新后已签署用户需重新签署（校验 disclaimer_signed_version）。
// 签署记录：本地存储 + 后端 API（POST /api/disclaimers/sign 记录 content_hash + IP + UA 合规取证）。

// ===== 声明版本 =====
const DISCLAIMER_VERSION = 'v1.0';

// ===== 声明内容（律师审核版，禁止随意改动；如需修订由律师确认后递增版本号）=====
const DISCLAIMERS = {
  // 强化版：用于高风险内容页（涉及自伤/重度风险提示的调查）
  strong: {
    type: 'medical',
    version: DISCLAIMER_VERSION,
    title: '特别提示',
    lines: [
      '本资料为自我探索工具，不替代专业医疗或心理咨询服务。',
      '所有方法、案例基于用户反馈整理，效果因人而异，请勿替代专业建议。',
      '若涉及健康异常相关体感，请立即停止使用并寻求正规医疗机构帮助。',
      '我们严格遵守《广告法》及《互联网健康信息服务管理办法》，内容仅供参考。',
      '本声明最终解释权归询祐阁所有。',
    ],
    footer: '本声明最终解释权归询祐阁所有',
  },
  // 通用版：用于一般调查页
  general: {
    type: 'medical',
    version: DISCLAIMER_VERSION,
    title: '重要声明',
    lines: [
      '本内容基于《六维健康》理论体系，提供自我觉察与心理支持方法，不涉及任何医学判断或干预建议。',
      '身体不适请及时就医，专业问题请咨询持证医师或心理咨询师。',
      '我们致力于传播身心健康理念，但不对任何结果承担医疗责任。',
      '如有疑问，请联系询祐阁客服。',
    ],
    footer: '本声明最终解释权归询祐阁所有',
  },
};

// ===== 调查表 → 是否需要签署声明 =====
// 设计文档列表（V1.2）：探微 否 / 17项专项中11项 是（疼痛/睡眠/情绪/呼吸/毒素/免疫/内分泌/气血/青少年抑郁/温度/血脂三高/循环）
//                     生活方式、运动与营养 否 / 全维快速版 否 / 全维整体版 是 / P90温度 是
// 注：规则表 key 沿用专项调查表体系（V1.2 17项）；FHES 19项自查统一走 fhes 入口（2026-08-13 落地，通用版声明）。
// disclaimer: 'strong' | 'general' —— 决定使用哪个版本的声明文案
const MEDICAL_DISCLAIMER_RULES = {
  // 四核心自查
  tanwei: { requires: false, disclaimer: 'general', note: '轻度自测，不涉及具体医疗风险项' },
  fhes:   { requires: true,  disclaimer: 'general', note: '19项健康异常自查，含睡眠/情绪/疼痛等风险信号（按医疗风险数据原则补充）' },
  quick:  { requires: false, disclaimer: 'general', note: '快速方向性判断，不涉及具体医疗风险项' },
  full:   { requires: true,  disclaimer: 'strong',  note: '含全部风险自查，综合评估' },
  // 双轨制 V3.1 新增
  tanwei_quick:    { requires: false, disclaimer: 'general', note: '按维度快速方向性判断（57题库抽38题），不涉及具体医疗风险项' },
  tanwei_complete: { requires: true,  disclaimer: 'general', note: '整体版深度自查，覆盖身心多维度状态数据' },
  fhes_post:       { requires: true,  disclaimer: 'general', note: '后置19项复核，与 fhes 同源医疗风险数据（换序复测）' },
  // 长辈版专项题库（过渡版）：S25 非专业常模，服务信息收集前置（general 免责不取消）
  elder: { requires: true, disclaimer: 'general', note: '长辈过渡版·非专业常模·服务信息收集前置' },
  child_s24: { requires: true, disclaimer: 'general', note: '孩子过渡版·非专业常模·服务信息收集前置' },
  // 专项调查表（涉医疗风险数据者需签署，沿用 V1.2 专项 key）
  pain:        { requires: true, disclaimer: 'strong', note: '疼痛部位/程度/既往评估等医疗数据' },
  sleep:       { requires: true, disclaimer: 'strong', note: '睡眠障碍/用相关方案史/呼吸暂停等' },
  emotion:     { requires: true, disclaimer: 'strong', note: '抑郁/焦虑量表/自伤风险等' },
  respiration: { requires: true, disclaimer: 'strong', note: '呼吸系统体感/用相关方案/既往史' },
  toxin:       { requires: true, disclaimer: 'strong', note: '重金属/化学暴露/肝肾指标' },
  immunity:    { requires: true, disclaimer: 'strong', note: '免疫指标/过敏/反复感染' },
  endocrine:   { requires: true, disclaimer: 'strong', note: '激素水平/代谢指标/用相关方案' },
  qi_blood:    { requires: true, disclaimer: 'strong', note: '面色/舌象/脉象/气血指标' },
  teen:        { requires: true, disclaimer: 'strong', note: '青少年心理量表/自伤风险' },
  temperature: { requires: true, disclaimer: 'strong', note: '体温异常/寒热交替/末梢温度' },
  blood_lipid: { requires: true, disclaimer: 'strong', note: '血脂/血压/血糖指标/用相关方案' },
  circulation: { requires: true, disclaimer: 'strong', note: '心血管体感/循环指标' },
  // 生活方式/运动营养（非医疗数据，无需签署）
  lifestyle:   { requires: false, disclaimer: 'general', note: '饮食/运动/作息习惯，非医疗数据' },
  exercise_nutrition: { requires: false, disclaimer: 'general', note: '运动习惯/营养摄入，非医疗数据' },
};

// ===== 本地存储 key =====
const SIGNATURE_STORAGE_KEY = 'disclaimer_signatures'; // { medical: { version, signed_at, assessment_type } }

/**
 * 获取某调查表的声明规则
 * @param {string} assessmentType 调查类型 key
 * @returns {{requires: boolean, disclaimer: string, note: string}|null}
 */
function getDisclaimerRule(assessmentType) {
  return MEDICAL_DISCLAIMER_RULES[assessmentType] || { requires: false, disclaimer: 'general', note: '' };
}

/**
 * 获取指定类型的声明内容
 * @param {'strong'|'general'} disclaimerType
 * @returns {{type, version, title, lines, footer}}
 */
function getDisclaimerContent(disclaimerType) {
  return DISCLAIMERS[disclaimerType] || DISCLAIMERS.general;
}

/**
 * 检查用户是否已签署当前版本声明（本地）
 * @param {string} assessmentType 调查类型
 * @returns {{requires: boolean, signed: boolean, signedAt: number|null, currentVersion: string}}
 */
function checkDisclaimerSigned(assessmentType) {
  const rule = getDisclaimerRule(assessmentType);
  if (!rule.requires) return { requires: false, signed: true, signedAt: null, currentVersion: DISCLAIMER_VERSION };
  try {
    const sigs = wx.getStorageSync(SIGNATURE_STORAGE_KEY) || {};
    const sig = sigs[rule.disclaimer] || {};
    const signed = sig.version === DISCLAIMER_VERSION;
    return { requires: true, signed, signedAt: signed ? (sig.signed_at || null) : null, currentVersion: DISCLAIMER_VERSION };
  } catch (e) {
    return { requires: true, signed: false, signedAt: null, currentVersion: DISCLAIMER_VERSION };
  }
}

/**
 * 签署声明（本地记录 + 上报后端）
 * @param {string} assessmentType 触发签署的调查类型
 * @param {'strong'|'general'} [disclaimerType] 声明类型（默认按规则取）
 */
function signDisclaimer(assessmentType, disclaimerType) {
  const rule = getDisclaimerRule(assessmentType);
  const type = disclaimerType || rule.disclaimer || 'general';
  const sigs = wx.getStorageSync(SIGNATURE_STORAGE_KEY) || {};
  sigs[type] = {
    version: DISCLAIMER_VERSION,
    signed_at: Date.now(),
    assessment_type: assessmentType,
  };
  wx.setStorageSync(SIGNATURE_STORAGE_KEY, sigs);
  // 同步到 user_info（设计文档 users.disclaimer_signed_version）
  try {
    const user = wx.getStorageSync('user_info') || {};
    user.disclaimer_signed_version = DISCLAIMER_VERSION;
    user.disclaimer_signed_at = Date.now();
    wx.setStorageSync('user_info', user);
  } catch (e) { /* 忽略 */ }
  // 后端上报（失败不阻塞）：POST /api/disclaimers/sign
  // { type, version, content_hash, assessment_type, client_ip, user_agent }
  try {
    const { post } = require('../utils/request');
    post('/disclaimers/sign', {
      type,
      version: DISCLAIMER_VERSION,
      assessment_type: assessmentType,
    }).catch(() => {});
  } catch (e) { /* 忽略 */ }
  return { type, version: DISCLAIMER_VERSION, signed_at: Date.now() };
}

module.exports = {
  DISCLAIMER_VERSION,
  DISCLAIMERS,
  MEDICAL_DISCLAIMER_RULES,
  SIGNATURE_STORAGE_KEY,
  getDisclaimerRule,
  getDisclaimerContent,
  checkDisclaimerSigned,
  signDisclaimer,
};
