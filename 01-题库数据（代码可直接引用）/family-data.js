// data/family-data.js — 家庭生活方式管理平台种子数据（Phase 1 本地 Mock）
// 对齐《家庭自助式生活方式管理平台_双端界面设计_V1.0》数据模型：
//   五表 = family_group / family_member / family_invite / audit_log / family_message
//   （membership 与 MEMBERSHIP_PLANS 对齐，运行时计算；family_review 为顾问端扩展表）
// 生产环境：五表落库 + REST API（POST /api/family/*、POST /api/consultant/family-review/*），本文件仅作开发期种子。
// 合规口径：成员数据默认个人私有；看板仅展示已授权成员聚合数据；<16岁由监护人管理。

// ===== 1. 家庭组（family_group）=====
// planKey 对齐 constants.MEMBERSHIP_PLANS；seats/consultantSessions 由套餐实时计算
const FAMILY_GROUP_SEED = {
  id: 'FG-20260814-001',
  groupName: '询祐之家',
  ownerId: 'U10001',
  ownerName: '张先生',
  planKey: 'family_basic',          // MEMBERSHIP_PLANS.family_basic：¥9800/3-4人/6次顾问/年
  status: 'active',                 // active | expired | closed
  memberCount: 3,                   // 当前成员数（含本人）
  usedSessions: 2,                  // 家庭共享池已用顾问次数
  totalSessions: 6,                 // 套餐年度顾问总次数（来自 MEMBERSHIP_PLANS.consultantSessions）
  expiresAt: '2027-08-13',
  createdAt: '2026-08-13',
  renewedAt: '2026-08-13',
};

// ===== 2. 家庭成员（family_member）=====
// role: owner | admin | member（对齐 FAMILY_RULES.roles）
// relation: 本人 | 配偶 | 子女 | 父母 | 其他亲属（对齐 FAMILY_RULES.relations）
// status: invited | active | paused | left（对齐 FAMILY_RULES.memberStatus）
// authorized: 是否已授权聚合数据进家庭看板（隐私红线：默认 false，需本人/监护人主动开启）
const FAMILY_MEMBERS_SEED = [
  {
    id: 'FM-001',
    userId: 'U10001',
    name: '张先生',
    avatar: '',
    role: 'owner',
    relation: '本人',
    status: 'active',
    phone: '138****0000',
    age: 42,
    gender: '男',
    joinedAt: '2026-08-13',
    authorized: true,               // 主账号已授权聚合
    guardianOf: ['FM-003'],         // 监护的未成年成员（小张）
    assessments: { tanwei: true, fhes: true, quick: true, full: false }, // 已完成自查
    lastAssessmentAt: '2026-08-12',
    healthStatus: { level: 'normal', name: '正常', color: '#2D8B6F' },     // FHES 五级
    tags: ['年度会员·家庭版', '主账号'],
  },
  {
    id: 'FM-002',
    userId: 'U10002',
    name: '李女士',
    avatar: '',
    role: 'member',
    relation: '配偶',
    status: 'active',
    phone: '139****0000',
    age: 40,
    gender: '女',
    joinedAt: '2026-08-13',
    authorized: true,               // 已主动授权聚合
    guardianOf: [],
    assessments: { tanwei: true, fhes: true, quick: false, full: false },
    lastAssessmentAt: '2026-08-11',
    healthStatus: { level: 'mild', name: '轻度', color: '#3A7BD5' },
    tags: ['年度会员·家庭版'],
  },
  {
    id: 'FM-003',
    userId: 'U10003',
    name: '小张',
    avatar: '',
    role: 'member',
    relation: '子女',
    status: 'active',
    phone: '',
    age: 12,
    gender: '男',
    joinedAt: '2026-08-13',
    authorized: false,              // 未成年人：授权由监护人 FM-001 管理
    guardian: 'FM-001',             // 监护人成员 id（<16岁必填）
    isMinor: true,
    assessments: { tanwei: false, fhes: true, quick: false, full: false },
    lastAssessmentAt: '2026-08-13',
    healthStatus: { level: 'moderate', name: '中度', color: '#D4A843' },
    tags: ['年度会员·家庭版', '未成年人·监护人代管'],
  },
  {
    id: 'FM-004',
    userId: 'U10004',
    name: '张奶奶',
    avatar: '',
    role: 'member',
    relation: '父母',
    status: 'invited',              // 已邀请未认领
    phone: '',
    age: 68,
    gender: '女',
    joinedAt: '',
    authorized: false,
    guardianOf: [],
    assessments: {},
    lastAssessmentAt: '',
    healthStatus: { level: 'none', name: '待加入', color: '#9CA3AF' },
    tags: ['待认领邀请'],
  },
];

// ===== 3. 邀请记录（family_invite）=====
// status: pending(待认领) | claimed(已认领) | expired(已过期) | revoked(已撤销)
const FAMILY_INVITES_SEED = [
  {
    id: 'FI-001',
    token: 'FAMINV20260814A001',
    inviterId: 'U10001',
    inviterName: '张先生',
    relation: '父母',               // 预选关系（认领时可改）
    isMinor: false,
    note: '邀请妈妈加入家庭健康守护',
    status: 'pending',
    createdAt: '2026-08-14 09:30',
    expiresAt: '2026-08-21 09:30',
  },
];

// ===== 4. 审计日志（audit_log）=====
// 全量记录家庭数据操作（合规要求：可追溯）
const FAMILY_AUDIT_LOGS_SEED = [
  { id: 'AL-001', at: '2026-08-14 09:30', actorId: 'U10001', actorName: '张先生', action: 'invite.create', detail: '邀请张奶奶加入（关系：父母）' },
  { id: 'AL-002', at: '2026-08-13 20:15', actorId: 'U10001', actorName: '张先生', action: 'member.join_approve', detail: '通过小张加入申请（未成年人·监护人代管）' },
  { id: 'AL-003', at: '2026-08-13 19:02', actorId: 'U10002', actorName: '李女士', action: 'auth.update', detail: '李女士授权聚合数据进入家庭看板' },
  { id: 'AL-004', at: '2026-08-13 18:40', actorId: 'U10001', actorName: '张先生', action: 'group.create', detail: '开通微壹生·家庭年度守护（¥9800/3-4人/6次/年）' },
];

// ===== 5. 家庭动态（family_message）=====
// 家庭看板时间线 + 提醒（自查完成/授权变更/顾问意见发布）
const FAMILY_MESSAGES_SEED = [
  { id: 'FMSG-001', at: '2026-08-13 20:30', type: 'assessment', icon: '📊', text: '小张完成 FHES 专项调查（19项）', memberId: 'FM-003' },
  { id: 'FMSG-002', at: '2026-08-12 21:10', type: 'assessment', icon: '📊', text: '张先生完成全维快速版自查', memberId: 'FM-001' },
  { id: 'FMSG-003', at: '2026-08-12 08:45', type: 'consult', icon: '🩺', text: '家庭顾问服务 1/6 次：李女士 综合解读（顾问：王顾问）', memberId: 'FM-002' },
  { id: 'FMSG-004', at: '2026-08-11 19:00', type: 'auth', icon: '🔓', text: '李女士开启数据聚合授权', memberId: 'FM-002' },
];

// ===== 家庭看板聚合数据（family_dashboard · 仅授权成员）=====
// 说明：聚合结果脱敏，不含个人明细；个人明细需逐项授权后按成员查看
const FAMILY_DASHBOARD_SEED = {
  familyHealthIndex: 78,            // 家庭生活方式赋能指数（授权成员平均，0-100）
  indexLevel: { name: '良好', color: '#2D8B6F' },
  memberDistribution: [
    { level: 'normal', name: '正常', count: 1, color: '#2D8B6F' },
    { level: 'mild', name: '轻度', count: 1, color: '#3A7BD5' },
    { level: 'moderate', name: '中度', count: 1, color: '#D4A843' },
    { level: 'severe', name: '重度', count: 0, color: '#EA580C' },
    { level: 'crisis', name: '危机', count: 0, color: '#DC2626' },
  ],
  abnormalRank: [                   // 家庭级高频异常项（19项口径，降序）
    { key: 'sleep', name: '睡眠', count: 2, desc: '入睡困难/早醒' },
    { key: 'emotion', name: '情绪波动', count: 2, desc: '焦虑/低落波动' },
    { key: 'energy', name: '精力透支', count: 1, desc: '白天疲劳感强' },
  ],
  // 聚合趋势（最近4周 · 模拟数据，生产由后端聚合）
  trend: [
    { week: 'W1', index: 72 }, { week: 'W2', index: 75 },
    { week: 'W3', index: 74 }, { week: 'W4', index: 78 },
  ],
  authorizedCount: 2,               // 已授权聚合成员数（隐私透明度展示）
  memberCount: 3,
};

// ===== 顾问端 · 家庭审核列表（family_review · 顾问角色可见）=====
// 家庭级状态机：unreviewed → in_review → review_done → published → reopened(成员复测自动触发)
const FAMILY_REVIEWS_SEED = [
  {
    familyId: 'FG-20260814-001',
    familyName: '询祐之家',
    planKey: 'family_basic',
    status: 'in_review',
    members: 3,
    authorizedCount: 2,
    reviewedCount: 1,               // 已完成逐人审核的成员数
    totalCount: 3,
    consultantId: 'U90001',
    consultantName: '王顾问',
    lastAssessmentAt: '2026-08-13 20:30',
    createdAt: '2026-08-13 18:40',
    summary: '家庭成员健康基线良好，1名成员轻度异常（睡眠），1名成员中度异常（情绪）需重点关注；家庭互动存在代际沟通改善空间。',
    // 家庭综合意见书（published 后对客户可见）
    report: {
      familyConclusion: '',
      interactionAdvice: {
        couple: '夫妻双方作息趋同但情绪节奏不同步，建议固定每周1次“无手机晚餐对话”。',
        parentChild: '小张（12岁）情绪波动中度，建议减少学业高压沟通，增加周末户外共同活动。',
        intergenerational: '',
      },
      servicePlan: {
        usedSessions: 2,
        totalSessions: 6,
        nextPlan: '① 李女士 睡眠专项调查跟进；② 小张 青少年情绪疏导；③ 家庭私享会（1次/年）预约。',
      },
    },
  },
  {
    familyId: 'FG-20260810-002',
    familyName: '林氏一家',
    planKey: 'family_vip',
    status: 'published',
    members: 3,
    authorizedCount: 3,
    reviewedCount: 3,
    totalCount: 3,
    consultantId: 'U90001',
    consultantName: '王顾问',
    lastAssessmentAt: '2026-08-10 16:20',
    createdAt: '2026-08-10 10:00',
    publishedAt: '2026-08-12 14:30',
    summary: '家庭整体状态优良，2名成员正常，1名成员轻度异常（消化）；家庭氛围和谐。',
    report: {
      familyConclusion: '林氏一家当前家庭健康状态整体优良，核心资产是夫妻沟通质量高；建议保持现有节奏，重点关注长者消化管理。',
      interactionAdvice: {
        couple: '夫妻情感流动良好，继续保持每周共同运动。',
        parentChild: '建议增加亲子阅读时间，巩固情感连接。',
        intergenerational: '长辈作息规律，建议由子女每季度陪同状态记录一次。',
      },
      servicePlan: {
        usedSessions: 5,
        totalSessions: 12,
        nextPlan: '① 陈阿姨 消化专项调查；② 家庭私享会已预约 9月。',
      },
    },
  },
];

module.exports = {
  FAMILY_GROUP_SEED,
  FAMILY_MEMBERS_SEED,
  FAMILY_INVITES_SEED,
  FAMILY_AUDIT_LOGS_SEED,
  FAMILY_MESSAGES_SEED,
  FAMILY_DASHBOARD_SEED,
  FAMILY_REVIEWS_SEED,
};
