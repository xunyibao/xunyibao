// data/user-tags.js — 三级用户标签体系（数据层）
// 来源：《询易宝用户权限与标签体系设计 V1.2》（2026.08.11 修订）
// 三组独立标签：① 付费等级标签（7级+专项附加） ② 测试结果标签（自动生成） ③ 角色标签（4类）
// 配套：utils/user.js 负责读写 user_info；页面用 user-tag-badge 组件展示。

// ============================================================
// ① 付费等级标签
// ============================================================
// 等级可叠加：用户可能同时拥有多个标签，展示时取最高等级为主标签。
// 「专项用户」为附加标签，可与任意层级共存。
// 层级递进（V2.1 重构·7 级）：免费 < 普通 < 初级 < 高级 < 年度(个人) < 家庭年度守护 < 家庭VIP
// 说明（2026-09-22 决策）：原 ¥49 快速版等级已下线，改归普通等级下的一次性报告解锁。
const MEMBERSHIP_TIERS = {
  free:  { key: 'free',   name: '免费用户', color: '#6b7280', bg: '#E5E7EB', rank: 0, desc: '注册未购买 · 探微免费预览' },
  normal: { key: 'normal', name: '普通用户', color: '#2563eb', bg: '#DBEAFE', rank: 1, desc: '已购探微 ¥9.90 / FHES 报告 ¥19.90 / 快速版 ¥49（单次解锁）· 完整报告解锁' },
  junior: { key: 'junior', name: '初级用户', color: '#059669', bg: '#D1FAE5', rank: 2, desc: '已购自查入门 ¥199 · 全项+六维完整报告' },
  senior: { key: 'senior', name: '高级用户', color: '#d97706', bg: '#FEF3C7', rank: 3, desc: '已购顾问版 ¥980 / 专项干预 ¥680-3,980 · 含顾问解读' },
  annual: { key: 'annual', name: '年度用户（个人）', color: '#7c3aed', bg: '#EDE9FE', rank: 4, desc: '已购微壹生 ¥9,800/年 · 12次/年一对一+月度回顾+季度复盘' },
  family_basic: { key: 'family_basic', name: '家庭年度守护', color: '#279C8C', bg: '#E8F7F4', rank: 5, desc: '¥9,800/年 · 3-4 人+家庭看板+6次/年顾问共享+回顾 6 次/年' },
  family_vip: { key: 'family_vip', name: '家庭VIP', color: '#be185d', bg: '#FCE7F3', rank: 6, desc: '¥24,000/年 · 5-6 人+专属家庭管家+12次/年顾问+紧急通道' },
};

// 专项附加标签（可与任意层级共存）
const SPECIAL_TAGS = {
  special_intervention: { key: 'special_intervention', name: '专项用户', color: '#ea580c', bg: '#FFEDD5', desc: '已购专项服务（体感监测设备方案/能量咨询等）' },
};

// 产品类型 → 付费等级映射（对齐 utils/constants.js PRODUCTS）
// 价格阶梯（V2.1 七级）：¥9.90 探微 / ¥19.90 FHES报告 / ¥49 快速版 = 普通（单次解锁）
//          → ¥199 入门=初级 → ¥980 顾问版 / ¥680-3,980 专项=高级(+专项附加)
//          → ¥9,800 微壹生=年度(个人) → ¥9,800 家庭年度守护=家庭基础 → ¥24,000 家庭VIP=家庭管家
const PRODUCT_TIER_MAP = {
  tanwei:             'normal',   // 探微完整报告 ¥9.90
  fhes_report:        'normal',   // FHES完整健康分析报告 ¥19.90
  quick_report:       'normal',   // 全维快速版 ¥49（一次性解锁，不单独设等级）
  full_assess_199:    'junior',   // 自查入门·基础版 ¥199
  full_assess_980:    'senior',   // 自查入门·顾问版 ¥980
  wendao:             'senior',   // 问道私享会 ¥990（含顾问服务）
  special_680:        'senior',   // 专项干预·基础 ¥680
  special_3980:       'senior',   // 专项干预·深度 ¥3,980
  weiyisheng:         'annual',   // 微壹生·个人年度顾问 ¥9,800
  elder_companion:    'family_basic',   // 长辈安康陪伴 ¥9,800/年（决策⑤：归家庭档）
  member_family_basic:'family_basic',   // 微壹生·家庭年度守护 ¥9,800
  member_family_vip:  'family_vip',     // 微壹生·家庭VIP ¥24,000
};

// 产品类型 → 专项附加标签（附加，可共存）
const PRODUCT_SPECIAL_MAP = {
  special_680:  'special_intervention',
  special_3980: 'special_intervention',
  weiyisheng:   null,
};

// 由已购产品列表计算付费等级
// 输入：purchases = ['tanwei', 'full_assess_199', ...]（已支付产品类型数组）
// 输出：{ tier: 'junior', special: ['special_intervention'], label: '初级用户' }
function calcMembershipTier(purchases) {
  const list = purchases || [];
  let best = 'free';
  const special = [];
  list.forEach((p) => {
    const t = PRODUCT_TIER_MAP[p];
    if (t && MEMBERSHIP_TIERS[t].rank > MEMBERSHIP_TIERS[best].rank) best = t;
    const sp = PRODUCT_SPECIAL_MAP[p];
    if (sp && !special.includes(sp)) special.push(sp);
  });
  return {
    tier: best,
    special,
    label: MEMBERSHIP_TIERS[best].name,
    meta: MEMBERSHIP_TIERS[best],
    specialMeta: special.map((s) => SPECIAL_TAGS[s]),
  };
}

// ============================================================
// ② 测试结果标签（自查完成自动生成，随每次自查刷新）
// ============================================================
// 总分段位（生活化指数总分 5 级，对齐 utils/constants.js RANKS）
const HEALTH_TIER_RULES = [
  { key: 'huajing', name: '化境', min: 90, max: 100, color: '#059669', bg: '#D1FAE5', desc: '六维均衡，状态极佳' },
  { key: 'tongtou', name: '通透', min: 80, max: 89,  color: '#2563eb', bg: '#DBEAFE', desc: '整体良好，微调即可' },
  { key: 'juexing', name: '觉醒', min: 70, max: 79,  color: '#d97706', bg: '#FEF3C7', desc: '有一定短板，值得关注' },
  { key: 'tansuo',  name: '探索', min: 60, max: 69,  color: '#ea580c', bg: '#FFEDD5', desc: '多个维度待提升' },
  { key: 'zhefu',   name: '蛰伏', min: 0,  max: 59,  color: '#6b7280', bg: '#E5E7EB', desc: '整体偏弱，建议全面干预' },
];

// 六维短板标签（任一维度 < 50 分自动标记）
const DIM_FLAG_RULES = {
  harmony:   { key: 'harmony_low',    name: '身心失衡', dimName: '身心和谐',   desc: '身心和谐 < 50' },
  vitality:  { key: 'energy_low',     name: '能量不足', dimName: '活力指数',   desc: '活力指数 < 50' },
  growth:    { key: 'growth_stagnant', name: '成长停滞', dimName: '自我成长',   desc: '自我成长 < 50' },
  abundance: { key: 'abundance_low',  name: '丰盈不足', dimName: '生活丰盈度', desc: '生活丰盈度 < 50' },
  insight:   { key: 'insight_low',    name: '洞察待启', dimName: '洞察判断力', desc: '洞察判断力 < 50' },
  influence: { key: 'influence_low',  name: '生态薄弱', dimName: '社会影响力', desc: '社会影响力 < 50' },
};

// 风险自查标签（专项调查/自查触发；客户端只提示「建议关注」，不展示具体风险分数）
const RISK_FLAG_RULES = {
  sleep_high_risk:        { key: 'sleep_high_risk',        name: '睡眠高风险', trigger: '睡眠维度风险信号 ≥3条达到4-5分', color: '#dc2626' },
  emotion_warning:        { key: 'emotion_warning',        name: '情绪预警',   trigger: '情绪维度风险信号 ≥3条达到4-5分，含自伤风险评估', color: '#dc2626' },
  immunity_attention:     { key: 'immunity_attention',     name: '免疫关注',   trigger: '免疫维度风险信号 ≥3条达到4-5分', color: '#dc2626' },
  circulation_abnormal:   { key: 'circulation_abnormal',   name: '循环异常',   trigger: '循环维度风险信号 ≥3条达到4-5分', color: '#dc2626' },
  toxin_buildup:          { key: 'toxin_buildup',          name: '毒素蓄积',   trigger: '毒素维度风险信号 ≥3条达到4-5分', color: '#dc2626' },
  endocrine_imbalance:    { key: 'endocrine_imbalance',    name: '内分泌失调', trigger: '内分泌维度风险信号 ≥3条达到4-5分', color: '#dc2626' },
  qi_blood_deficiency:    { key: 'qi_blood_deficiency',    name: '气血不足',   trigger: '气血维度风险信号 ≥3条达到4-5分', color: '#dc2626' },
  three_high_risk:        { key: 'three_high_risk',        name: '三高风险',   trigger: '血脂/血压/血糖风险信号 ≥3条达到4-5分', color: '#dc2626' },
  mental_crisis:          { key: 'mental_crisis',          name: '心理危机',   trigger: '抑郁量表得分达到中重度阈值', color: '#dc2626' },
  respiration_abnormal:   { key: 'respiration_abnormal',   name: '呼吸异常',   trigger: '呼吸维度风险信号 ≥3条达到4-5分', color: '#dc2626' },
  temperature_abnormal:   { key: 'temperature_abnormal',   name: '体温异常',   trigger: '双侧温差 > 2℃ 或基线温度 < 35℃', color: '#dc2626' },
};

// FHES 19项异常特征 → 风险标签映射（由重度异常项自动生成）
// FHES 重度（25-30分）项 → 对应风险标签；情绪重度 → 额外触发心理危机评估（含热线）
const FHES_FEATURE_RISK_MAP = {
  sleep:      'sleep_high_risk',
  emotion:    'emotion_warning',
  immunity:   'immunity_attention',
  respiration:'respiration_abnormal',
  metabolism: 'three_high_risk',
  digestion:  'endocrine_imbalance',
  pain:       'circulation_abnormal',
};

// 计算测试结果标签
// 输入：
//   result = {
//     totalScore?: number,          // 生活化指数总分（0-100）
//     dimScores?: { harmony: 45, vitality: 62, ... },  // 六维得分（<50 触发短板标签）
//     severeFeatures?: ['sleep','emotion'],  // FHES 重度异常特征 id 列表
//     riskFlags?: ['mental_crisis'],         // 直接指定的风险标签（如 P90 温度异常）
//   }
// 输出：{ tier, tierMeta, dim_flags, risk_flags, tags: [{key,name,color,bg,desc,group}] }
function calcHealthTags(result) {
  const r = result || {};
  const tierMeta = HEALTH_TIER_RULES.find((t) => r.totalScore >= t.min && r.totalScore <= t.max) || null;

  // 维度短板
  const dim_flags = [];
  Object.keys(DIM_FLAG_RULES).forEach((k) => {
    const score = r.dimScores && r.dimScores[k];
    if (typeof score === 'number' && score < 50) {
      const rule = DIM_FLAG_RULES[k];
      dim_flags.push({ ...rule, desc: `${rule.dimName} ${score} 分` });
    }
  });

  // 风险标签（去重）
  const riskFlagMap = {};
  const addRisk = (key) => {
    if (!key || riskFlagMap[key]) return;
    const rule = RISK_FLAG_RULES[key];
    if (rule) riskFlagMap[key] = { ...rule };
  };
  (r.riskFlags || []).forEach(addRisk);
  (r.severeFeatures || []).forEach((fid) => addRisk(FHES_FEATURE_RISK_MAP[fid]));
  const risk_flags = Object.values(riskFlagMap);

  const tags = [];
  if (tierMeta) tags.push({ ...tierMeta, group: 'health', type: 'tier' });
  dim_flags.forEach((f) => tags.push({ ...f, group: 'health', type: 'dim' }));
  risk_flags.forEach((f) => tags.push({ ...f, group: 'health', type: 'risk' }));

  return {
    tier: tierMeta ? tierMeta.key : '',
    tierMeta,
    dim_flags,
    risk_flags,
    tags,
  };
}

// ============================================================
// ③ 角色标签（4类）—— 决定功能模块与数据范围
// ============================================================
const USER_ROLES = {
  customer:          { key: 'customer',          name: '客户',   icon: '👤', color: '#6b7280', bg: '#E5E7EB', desc: '默认角色，所有注册用户' },
  consultant:        { key: 'consultant',        name: '顾问',   icon: '🩺', color: '#059669', bg: '#D1FAE5', desc: '生活方式管理顾问，可代填+分享' },
  senior_consultant: { key: 'senior_consultant', name: '高级顾问', icon: '⭐', color: '#d97706', bg: '#FEF3C7', desc: '资深顾问，终审+验证库+分配' },
  admin:             { key: 'admin',             name: '管理员', icon: '🔧', color: '#dc2626', bg: '#FEE2E2', desc: '系统管理员，全权限' },
};

// ============================================================
// 权限矩阵（角色 × 功能）—— 设计文档第五节 22 项功能
// 取用户最高权限角色判定（角色可叠加：顾问本人也可以是客户）
// ============================================================
const PERMISSION_MATRIX = {
  // 自查与报告
  'assessment.tanwei.free':     { customer: true, consultant: true, senior_consultant: true, admin: true },
  'assessment.tanwei.full':     { customer: 'paid', consultant: true, senior_consultant: true, admin: true }, // 付费 ¥9.9
  'assessment.fhes.fill':       { customer: 'paid', consultant: true, senior_consultant: true, admin: true },
  'assessment.quick':           { customer: 'paid', consultant: true, senior_consultant: true, admin: true }, // ¥49
  'assessment.full_complete':   { customer: 'paid', consultant: true, senior_consultant: true, admin: true }, // ¥199
  'assessment.temperature':     { customer: 'registered', consultant: true, senior_consultant: true, admin: true },
  'report.view_own':            { customer: true, consultant: true, senior_consultant: true, admin: true },
  'report.view_lifestyle':      { customer: true, consultant: true, senior_consultant: true, admin: true },
  'report.view_root_dimension': { customer: false, consultant: true, senior_consultant: true, admin: true }, // FHES评估体系·内部评估
  'report.view_cross_matrix':   { customer: false, consultant: true, senior_consultant: true, admin: true }, // 交叉验证矩阵
  // 顾问能力
  'consultant.proxy_fill':      { customer: false, consultant: true, senior_consultant: true, admin: true }, // 代客填写
  'consultant.qrcode_share':    { customer: false, consultant: true, senior_consultant: true, admin: true }, // 生成二维码
  'consultant.view_customer':   { customer: false, consultant: 'related', senior_consultant: true, admin: true }, // 关联客户档案
  'consultant.review_first':    { customer: false, consultant: true, senior_consultant: true, admin: true }, // 初审
  'consultant.review_final':    { customer: false, consultant: false, senior_consultant: true, admin: true }, // 终审
  'consultant.verify_library':  { customer: false, consultant: false, senior_consultant: true, admin: true }, // 验证库管理
  'consultant.assign_customer': { customer: false, consultant: false, senior_consultant: true, admin: true }, // 分配客户
  // 管理
  'admin.user_manage':          { customer: false, consultant: false, senior_consultant: false, admin: true },
  'admin.team_manage':          { customer: false, consultant: false, senior_consultant: false, admin: true },
  'admin.question_bank':        { customer: false, consultant: false, senior_consultant: false, admin: true },
  'admin.disclaimer_manage':    { customer: false, consultant: false, senior_consultant: false, admin: true },
  'admin.system_config':        { customer: false, consultant: false, senior_consultant: false, admin: true },
};

// 权限判定：action 对给定角色是否允许（true=允许 / 'paid'=需付费 / 'related'=需关联客户 / false=禁止）
// roles: 用户角色数组（角色可叠加，取最高权限）
function hasPermission(roles, action) {
  const rule = PERMISSION_MATRIX[action];
  if (!rule) return false;
  const list = roles || ['customer'];
  // 管理员最高权限；依次按 admin > senior > consultant > customer 判断
  const order = ['customer', 'consultant', 'senior_consultant', 'admin'];
  let result = false;
  order.forEach((r) => {
    if (list.includes(r)) {
      const v = rule[r];
      if (v === true || (typeof v === 'string' && v !== 'false')) result = v;
    }
  });
  return result;
}

// ============================================================
// 标签卡展示结构（个人中心 user-tag-badge 组件数据源）
// 每类最多展示3个，超出折叠为「+N」
// ============================================================
// 输入：user = { role, membership_tier, special_tags, health_tags }
// 输出：{ membership: [{name,color,bg}], health: [{name,color,bg,desc}], role: [{name,color,bg}] }
function buildUserTagCard(user) {
  const u = user || {};
  const membershipTags = [];
  const mt = MEMBERSHIP_TIERS[u.membership_tier] || MEMBERSHIP_TIERS.free;
  membershipTags.push({ name: mt.name, color: mt.color, bg: mt.bg, desc: mt.desc });
  (u.special_tags || []).forEach((s) => {
    const meta = SPECIAL_TAGS[s];
    if (meta) membershipTags.push({ name: meta.name, color: meta.color, bg: meta.bg, desc: meta.desc });
  });

  const healthTags = [];
  const ht = u.health_tags || {};
  const tierMeta = HEALTH_TIER_RULES.find((t) => t.key === ht.tier);
  if (tierMeta) healthTags.push({ name: tierMeta.name, color: tierMeta.color, bg: tierMeta.bg, desc: tierMeta.desc });
  (ht.dim_flags || []).forEach((f) => {
    if (typeof f === 'string') {
      const rule = Object.values(DIM_FLAG_RULES).find((r) => r.key === f);
      if (rule) healthTags.push({ name: rule.name, color: '#dc2626', bg: '#FDECEC', desc: rule.desc });
    } else if (f && f.name) {
      healthTags.push({ name: f.name, color: '#dc2626', bg: '#FDECEC', desc: f.desc || '' });
    }
  });
  (ht.risk_flags || []).forEach((f) => {
    if (typeof f === 'string') {
      const rule = RISK_FLAG_RULES[f];
      if (rule) healthTags.push({ name: rule.name, color: rule.color, bg: '#FDECEC', desc: rule.trigger });
    } else if (f && f.name) {
      healthTags.push({ name: f.name, color: '#dc2626', bg: '#FDECEC', desc: f.trigger || '' });
    }
  });

  const roleTags = (u.role ? [u.role] : ['customer']).map((r) => {
    const meta = USER_ROLES[r] || USER_ROLES.customer;
    return { name: meta.name, color: meta.color, bg: meta.bg, icon: meta.icon };
  });

  return {
    membership: membershipTags,
    health: healthTags,
    role: roleTags,
  };
}

module.exports = {
  MEMBERSHIP_TIERS,
  SPECIAL_TAGS,
  PRODUCT_TIER_MAP,
  PRODUCT_SPECIAL_MAP,
  calcMembershipTier,
  HEALTH_TIER_RULES,
  DIM_FLAG_RULES,
  RISK_FLAG_RULES,
  FHES_FEATURE_RISK_MAP,
  calcHealthTags,
  USER_ROLES,
  PERMISSION_MATRIX,
  hasPermission,
  buildUserTagCard,
};
