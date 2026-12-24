'use strict';
/* FHES 34项异常特征 × X/Y/Z 三轴全格位只读口径常量（唯一权威口径来源）
 * 性质：纯证据归集/解释口径字典，不参与任何评分/计算/主链；评分内核（kernel.js）、
 *       CH_MODEL_RULES_SEED、LIUGEN_MAP、HUNPO_34_MAP、QW_TO_SPEC_TRUTH 一行不改。
 * 依据：FHES_34项异常特征_XYZ三轴全覆盖关联分析_20261223.md
 *       FHES_三视角立方体_角度字段题目总表_V1.5_2026-12-23.xlsx（99_34项XYZ全格位关联）
 * 守铁律：算法不动 / A1(A2/A3)已裁沿用 / Q5 两套独立 / 对客隐藏体系坐标名。 */
var XYZMAP_VERSION = 'XYZMAP/1.1';
var DISCLAIMER = '仅为生活方式自我观察参考，不构成医学或心理诊断。';

// §五 B级中文诱因词 → GATE 六维英文键（只读证据归集，不进 seed、不进评分主链）
var X_WORD_TO_GATE = {
  '气': { gate: 'qi', gateDesc: '气·摄入转化', basis: '气机、呼吸、卫气、代谢、营养归摄入转化与气机' },
  '息': { gate: 'qi', gateDesc: '气·摄入转化', basis: '气机、呼吸、卫气、代谢、营养归摄入转化与气机' },
  '卫': { gate: 'qi', gateDesc: '气·摄入转化', basis: '气机、呼吸、卫气、代谢、营养归摄入转化与气机' },
  '代谢': { gate: 'qi', gateDesc: '气·摄入转化', basis: '气机、呼吸、卫气、代谢、营养归摄入转化与气机' },
  '养': { gate: 'qi', gateDesc: '气·摄入转化', basis: '气机、呼吸、卫气、代谢、营养归摄入转化与气机' },
  '时': { gate: 'shi', gateDesc: '时·时间节律', basis: '时序、作息节律' },
  '形': { gate: 'xing', gateDesc: '形·形体流通', basis: '动静平衡、形体结构、活动度' },
  '骨': { gate: 'xing', gateDesc: '形·形体流通', basis: '动静平衡、形体结构、活动度' },
  '行': { gate: 'xing', gateDesc: '形·形体流通', basis: '动静平衡、形体结构、活动度' },
  '神': { gate: 'shen', gateDesc: '神·神志疏达', basis: '认知、觉知、意志、目视、情绪代谢' },
  '觉': { gate: 'shen', gateDesc: '神·神志疏达', basis: '认知、觉知、意志、目视、情绪代谢' },
  '意': { gate: 'shen', gateDesc: '神·神志疏达', basis: '认知、觉知、意志、目视、情绪代谢' },
  '志': { gate: 'shen', gateDesc: '神·神志疏达', basis: '认知、觉知、意志、目视、情绪代谢' },
  '目': { gate: 'shen', gateDesc: '神·神志疏达', basis: '认知、觉知、意志、目视、情绪代谢' },
  '情': { gate: 'shen', gateDesc: '神·神志疏达', basis: '认知、觉知、意志、目视、情绪代谢' },
  '社': { gate: 'chang', gateDesc: '场·关系场域', basis: '关系场域' },
  '环': { gate: 'kong', gateDesc: '空·空间布局', basis: '环境、空间、居所秩序' },
  '境': { gate: 'kong', gateDesc: '空·空间布局', basis: '环境、空间、居所秩序' },
};

// 逐词直达字典（按 path 单词归集到 GATE 键）
var X_WORD_FLAT = {
  气: 'qi',
  息: 'qi',
  卫: 'qi',
  代谢: 'qi',
  养: 'qi',
  时: 'shi',
  形: 'xing',
  骨: 'xing',
  行: 'xing',
  神: 'shen',
  觉: 'shen',
  意: 'shen',
  志: 'shen',
  目: 'shen',
  情: 'shen',
  社: 'chang',
  环: 'kong',
  境: 'kong',
};

// §五 折算结果：六维异常特征证据底数 7→26 项唯一 S 码（C级8条按 A1 维持留白）
// 注：各维 cnt 之和 35 为「按维计次」，单一特征可同时归多个维度，去重后唯一项 = 26
var X_FOLD_RESULT = {
  qi: { cnt: 11, sids: ['S03', 'S04', 'S05', 'S06', 'S08', 'S09', 'S20', 'S22', 'S26', 'S27', 'S34'] },
  xing: { cnt: 8, sids: ['S03', 'S05', 'S12', 'S19', 'S22', 'S27', 'S28', 'S33'] },
  shen: { cnt: 7, sids: ['S02', 'S10', 'S11', 'S12', 'S13', 'S26', 'S32'] },
  shi: { cnt: 3, sids: ['S01', 'S18', 'S23'] },
  chang: { cnt: 3, sids: ['S11', 'S17', 'S31'] },
  kong: { cnt: 3, sids: ['S16', 'S18', 'S34'] },
};

// §6.1 Y轴唯一六根孤儿 S28：登记为补测候选，本轮不改 LIUGEN_MAP
var S28_LIUGEN_CANDIDATE = {
  sid: 'activity', c: 'S28', n: '活动不足',
  candidates: ['ear:p1', 'mind:p1'],
  ref: '参照同义项 S19 运动不足所在六根',
  status: '候选登记·待主理人确认·不进 LIUGEN_MAP 主映射'
};

// §6.2 Z轴十维8条空：承载分工登记（非漏填，明确「不用补十维」）
var Z8_CARRIER = {
  'S11': 'relation:support/drain',
  'S13': 'relation:clan',
  'S16': 'X:kong + Y:环 + clan',
  'S17': 'relation:family/career/work',
  'S18': 'X:shi/kong + Y:环 + clan',
  'S19': 'X:xing + Y:行 + body',
  'S31': 'relation:support/drain',
  'S34': 'X:qi/kong + Y:环 + source',
};

// §七.3 未进对客六指数 QW_TO_SPEC_TRUTH 的 20 项：解释补充表候选，不改进数权重
var QW_EXPLAIN_SUPPLEMENT = {
  mode: '解释/覆盖口径层扩展，不改 QW_TO_SPEC_TRUTH 评分权重',
  count: 20,
  items: [
      'S04 消化不适',
      'S05 疼痛不适',
      'S07 皮肤问题',
      'S08 代谢相关生活状态参考',
      'S15 成瘾倾向',
      'S17 工作压力',
      'S20 肠道不适',
      'S21 口腔问题',
      'S22 营养失衡',
      'S23 作息紊乱',
      'S24 体重波动',
      'S25 毛发状态',
      'S26 头痛头晕',
      'S27 体能下降',
      'S28 活动不足',
      'S29 物质依赖',
      'S30 数字过载',
      'S31 孤独感',
      'S32 视疲劳',
      'S33 体态不良',
  ]
};

// §八 S19 运动不足(exercise) ↔ S28 活动不足(activity) 同义对应登记（纯只读口径，不进主映射/不合并/不进评分主链）
var S19_S28_COUNTERPART = {
  VERSION: 'COUNTERPART/1.0',
  mode: '只读同义对应登记，两条独立 S 码不合并，不改 LIUGEN_MAP/QW_TO_SPEC_TRUTH/HUNPO_34_MAP/CH_MODEL_RULES_SEED',
  a: { c: 'S19', sid: 'exercise', n: '运动不足' },
  b: { c: 'S28', sid: 'activity', n: '活动不足' },
  sameFields: ['evidence=B','awareDim=行','layer=[活动状态]','path 同集合{形,行}仅序反','sevenPou 空','pattern=single','status=N','state=active','enabled=true','source','note','version=1','updatedAt','updatedBy'],
  diffFields: ['c','sid','n','breakKey(S19 形体少动 / S28 行用不足)','caseIds(MC_0019 / MC_0028)'],
  referable: {
    x_fold_gate: 'xing', chain6: 'body', fiveLayer: '行 action / 活动状态',
    casesSameSource: 'BK01 §9.2 微运动（生活化改写，非医学结论）',
    crossSurveyRef: 'MC_0028(S28).surveyRef 含 SPEC:exercise-H4（S19 前置题锚点）'
  },
  notReferable: {
    z_ten: 'Z 轴不对称：S28 在 taiguang(意识清晰)，S19 ∅ 十维不属；禁止据此反推十维',
    qw_truth: '对客六指数不对称：S19→vitality(活力)，S28 ∅ 属 QW 20 项；不改权重',
    itemAlias: 'ITEM_ALIAS 仅 S19 有 23→S19，S28 无别名；登记差异不补别名'
  },
  gapRegister: [
    '缺具名对应声明：规则13/18同构+案例同源+跨引SPEC:exercise-H4，原模型无正式关系键',
    'Y六根 S28 孤儿（LIUGEN_MAP 无 activity，候选 ear:p1/mind:p1）',
    'QW 对客六指数 S28 缺口（不进 vitality）',
    'ITEM_ALIAS 仅 S19 有别名，S28 无',
    'Z 十维不对称：S28 taiguang / S19 ∅（不可参照，禁止反推）'
  ],
  candidates: ['ear:p1', 'mind:p1'],
  status: '候选登记·待主理人确认·不进 LIUGEN_MAP 主映射/不合并 S19/不进评分主链',
  disclaimer: '仅为生活方式自我观察参考，不构成医学或心理诊断。'
};
// 覆盖判定统计（34项×3轴=102格，零未判格；字段填充覆盖如实登记，不虚报）
var COVERAGE = {
  items: 34, cells: 102, judged: 102,
  axis_3of3: 18, axis_2of3: 16, axis_0of3: 0,
  x_direct_A: 7, x_fold_total: 26, x_blank_C_A1: 8,
  y_aware: 34, y_liugen: 33, y_layer: 26,
  z_ten: 26, z_sevenPou_A3: 4, z_carrier: 8,
  chain6: 34, qw_truth: 14, qw_supplement_candidate: 20
};

module.exports = {
  VERSION: XYZMAP_VERSION, DISCLAIMER: DISCLAIMER,
  X_WORD_TO_GATE: X_WORD_TO_GATE, X_WORD_FLAT: X_WORD_FLAT,
  X_FOLD_RESULT: X_FOLD_RESULT, S28_LIUGEN_CANDIDATE: S28_LIUGEN_CANDIDATE,
  Z8_CARRIER: Z8_CARRIER, QW_EXPLAIN_SUPPLEMENT: QW_EXPLAIN_SUPPLEMENT,
  S19_S28_COUNTERPART: S19_S28_COUNTERPART,
  COVERAGE: COVERAGE
};
