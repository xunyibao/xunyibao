/* FHES 四类角色阶段评估体系（R-S 体系）V1.0 框架数据 — 同源加载
 * 来源：《FHES四类角色阶段评估体系_R-S体系_V1.0_20261101.docx》（V1.0 草案，2026-11-01）
 * 归属：深圳市询祐阁管理顾问有限公司
 * 状态：FINALIZED_V1（2026-11-20 主理人拍板 A1/A2/B3 定稿）；对外主轴=R-S 阶段
 * ⛔ 作废声明（LEGACY_TIERS_STATUS='VOIDED_BY_RS_V1'）：
 *   原 LEI 五段位 / 综合段位双轨 / 六维本源段位 / 五层能量场 lvl / 会员 M0–M6 段位映射，
 *   作为“阶段（旅程进度）”口径已作废，统一由本 R-S 体系替代；上述旧口径仅保留作“当前状态切片 / 权益档”，
 *   禁止再渲染为旅程进度阶梯。角色解锁 L1–L4 代码键（fhesLevelState/canShowLevel/evalLevel2/evalLevel3）保留不动，显示层 L→R 待替换。
 * 符号：R=角色(身份/权限)  S=阶段(旅程进度)  B=评分计算层。阶段≠段位：段位是状态切片，阶段是进度，二者正交、禁止互推。
 */
window.FHES_RS_FRAMEWORK = {
  meta: {
    framework: 'R-S',
    title: 'FHES 四类角色阶段评估体系（R-S 体系）',
    version: 'V1.0',
    status: 'FINALIZED_V1',
    frozen: true,
    sourceDoc: 'FHES四类角色阶段评估体系_R-S体系_V1.0_20261101.docx',
    date: '2026-11-01',
    owner: '深圳市询祐阁管理顾问有限公司',
    legacyTiersStatus: 'VOIDED_BY_RS_V1',
    note: '已定稿：阶段由 C/P/G/X 门槛组合判定，总分仅作阶段内进度条（不判档、跨阶段不可比）；第9章6项决策已拍板'
  },
  principles: {
    ground: [
      '符号解耦：角色 R1–R4 / 阶段 S1–S4 / 评分层 B1/B2/B3；显示层换字母，代码键(fhesLevelState/canShowLevel/evalLevel2)一律不动',
      '阶段≠段位：段位是当前状态切片，阶段是旅程进度，二者正交、并存、禁止互推',
      '不新增：不新增一题、不新增一分数口径；所有阶段判据指向已有表/字段/产品'
    ],
    iron: [
      'P-壹 角色与阶段解耦：R 决定“能看什么”，S 决定“走到哪一步”（R2 可能仍处 S1，R1 可能已到 S3）',
      'P-贰 阶段由门槛判定不由总分判定：阶段=门槛组合(可解释/可申诉)；总分只做阶段内进度%',
      'P-叁 阶段可冻结不可自动跌落到更低角色：停摆只冻结进度(对外称“待重启”)，R 收回仅由企业线下决定'
    ]
  },
  axis: [
    { s: 'S1', name: '基线期', essence: '看清现状', q: '你现在到底什么样——有没有一份可复核的基线', gate: '完成本角色主载体首测，生成首份基线报告(reportCount≥1)' },
    { s: 'S2', name: '建立期', essence: '跑起来', q: '最小循环有没有建立——动了几次、能不能连上', gate: 'reportCount≥2 ∧ 间隔≥28天 ∧ 持续性达标(连续4周或21天打卡)' },
    { s: 'S3', name: '稳固期', essence: '自己会转，且有证据', q: '改善是不是真的发生了', gate: '复评提升≥+5分 ∧ 红旗改善(redFlagLast<redFlagFirst) ∧ 二次复评不回落' },
    { s: 'S4', name: '外展期', essence: '开始对角色外的对象产生价值', q: '你的进度有没有惠及他人', gate: '本角色全载体覆盖 ∧ 外展事实≥1(转介绍/成员协同/客户升阶/带教)' }
  ],
  roles: {
    R1: {
      name: '个人', evalUnit: '本人(uid/mid)', stages: [
        { s: 'S1', name: '自知', plain: '看清自己', carriers: '探-1快筛19项→探-2基线(六根18+初查36)', criterion: '六指数已生成；基线报告已出', gate: '首份基线报告落库', products: 'P3 ¥9.9归因报告、P9身心觉察' },
        { s: 'S2', name: '起练', plain: '建立习惯', carriers: '问-1定维+问-3练习组(21天)+周自查', criterion: 'practiceStarted ∧ 连续21天打卡达标', gate: '打卡21天达标 ∧ reportCount≥2 ∧ 间隔≥28天', products: 'N03 21天陪伴营 ¥199–399' },
        { s: 'S3', name: '自持', plain: '自主调节', carriers: '问-4复评57/微壹生≤64', criterion: '复评提升≥+5分 ∧ 无在档红旗', gate: 'stageCheck(R1,S3)', products: 'P5顾问精读、P6经络疏通、N05十值解读' },
        { s: 'S4', name: '利他', plain: '带动他人', carriers: '微-3年度组+外展事实登记', criterion: '二次复评不回落 ∧ 外展事实≥1(成功转介绍≥1/内容共创)', gate: '外展事实核验通过', products: 'N04年度报告、M6生态合伙人档' }
      ]
    },
    R2: {
      name: '家庭主理人', evalUnit: '家庭(fid)', stages: [
        { s: 'S1', name: '知家', plain: '摸清家底', carriers: '家-1 Gate18题(六维雷达+短板Top2)', criterion: 'gateDone(fid) ∧ 家庭总分已出 ∧ 成员建档≥2人', gate: 'Gate首测完成', products: 'N01家庭健康档案(免费,P8底座)' },
        { s: 'S2', name: '立序', plain: '建立家庭秩序', carriers: '家-2周表25项+N07周表协同+家庭任务分派', criterion: '周表连续4周填报 ∧ 已向≥1成员派发任务 ∧ 代答consent留痕', gate: '4周连续+任务闭环', products: 'F2、N07、P9' },
        { s: 'S3', name: '协同', plain: '家庭自主运转', carriers: '家道六维月度复测+成员探微聚合', criterion: '家庭共识famConsensusScore≥65 ∧ 短板维较首测收窄 ∧ 红旗清零', gate: 'stageCheck(R2,S3)', products: 'N02家庭地基修复 ¥3980/季' },
        { s: 'S4', name: '传风', plain: '家风外展', carriers: '家庭合并报告+跨fid背书', criterion: '成员≥3人有独立报告 ∧ 外展事实≥1(家族扩展/合并报告授权顾问/带动邻户建档)', gate: '外展事实核验', products: 'P8家族年度顾问 ¥9800、N06链级排查' }
      ]
    },
    R3: {
      name: '创业者', evalUnit: '本人×事业(双轴)', stages: [
        { s: 'S1', name: '明势', plain: '看清身心与事业现状', carriers: '双轴(财富创造+B01个人创业赋能)+FBIN136题+探-2基线', criterion: '双轴指数并列已出 ∧ FBIN完成 ∧ 身心基线已有', gate: '双轴首份报告落库', products: 'B01创业赋能、P3' },
        { s: 'S2', name: '定枢', plain: '找到杠杆点并做最小动作', carriers: 'R001–R008风险决策树情景推演+30天最小有效动作', criterion: '决策树完成≥2条路径 ∧ 30天动作清单确认 ∧ 进入问-3练习', gate: '动作清单签署+首个30天闭环', products: 'B01、N03、P4精力回充' },
        { s: 'S3', name: '稳轴', plain: '事业—健康不再互相拖累', carriers: '复评57/微壹生+双轴趋势', criterion: '身心轴提升≥+5且事业轴不下降 ∧ overwork/睡眠/情绪三项阈值预警均解除', gate: 'stageCheck(R3,S3)', products: 'P5、P6、P10人宅同构' },
        { s: 'S4', name: '生态', plain: '生态位外展', carriers: '创业生态位构建视图(天赋/使命/生态位/人脉)+6套预制报告', criterion: '生态位四要素齐备 ∧ 外展事实≥1(成为共益节点/带教创业者/联盟转介绍)', gate: '外展事实核验', products: 'B01进阶、P8、M6' }
      ]
    },
    R4: {
      name: '咨询师·机构', evalUnit: '客户群(跨fid)＋自身执业', capabilityStyle: true, stages: [
        { s: 'S1', name: '通法', plain: '掌握体系', carriers: 'FHES全套理论+施测五表考核', criterion: '线下考核通过 ∧ 已签合规协议(不做医疗诊断/不夸大效果)', gate: '企业发码(唯一入口,不自动解锁)', products: '顾问端只读视图' },
        { s: 'S2', name: '验案', plain: '首批带教案例', carriers: '顾问报告+advisorNote/advisorPubVer建议下发', criterion: '完成≥3例督导下解读 ∧ 客户回执确认 ∧ 无合规硬阻断记录', gate: '案例复核通过', products: 'P5精读、P3归因(代客解读)' },
        { s: 'S3', name: '独立', plain: '独立交付与履约', carriers: '交付追踪+履约logs+B3综合风险评分', criterion: '独立服务≥10个fid ∧ 履约记录完整 ∧ ≥3个客户进入其S3 ∧ 违规0次', gate: 'stageCheck(R4,S3)', products: '全货架交付、P8/P10定向邀约' },
        { s: 'S4', name: '督导', plain: '带教与合规放行', carriers: '机构看板+fhesComplyGate复核', criterion: '带教≥1名新顾问达R4-S2 ∧ 承担医疗红线/家道红旗人工放行 ∧ 团队负荷可核', gate: '企业线下授予', products: '机构看板、督导权限、案例督导入口' }
      ]
    }
  },
  factors: {
    C: { name: '覆盖度', def: '本角色该做的载体做了多少', src: { R1: '探-1/探-2/问-1/问-3完成比', R2: 'Gate+周表周数+成员建档率', R3: '双轴+FBIN+决策树路径数', R4: '考核+案例数+履约logs' } },
    P: { name: '持续性', def: '有没有连上、能不能维持', src: 'practiceStarted/打卡streak/周表连续周数/intervalDays≥28' },
    G: { name: '改善度', def: '改善是否真实发生', src: 'rptDeltaBar分数涨幅(复评≥+5)、famConsensusScore收窄、双轴同升、二次复评不回落' },
    X: { name: '外展度', def: '进度是否惠及角色外的对象', src: '转介绍登记/成员协同与代答consent/客户阶段跃迁/带教新顾问' }
  },
  weights: {
    order: ['C', 'P', 'G', 'X'],
    byRole: { R1: [0.30, 0.30, 0.30, 0.10], R2: [0.25, 0.30, 0.20, 0.25], R3: [0.25, 0.20, 0.30, 0.25], R4: [0.35, 0.15, 0.20, 0.30] },
    note: '权重仅用于阶段内进度条(S 内归一化)，不用于判档；判档用 gates 门槛组合(AND)。'
  },
  gates: {
    S2: 'C≥0.50 ∧ reportCount≥2 ∧ intervalDays≥28',
    S3: 'P达标 ∧ G≥+5 ∧ 红旗改善 ∧ C≥0.70',
    S4: 'C≥0.90 ∧ G二次复评不回落 ∧ X≥1(事实核验通过)'
  },
  renameMap: [
    { n: '①角色层级L1–L4', verdict: '改名→R1–R4', target: '文档/UI符号替换；代码函数不动' },
    { n: '②LEI五段位(觉知/启动/笃行/自主/共益)', verdict: '拆分收编', target: '觉知→S1；启动→S2；笃行→S2–S3进度条；自主→S3；共益→S4；LEI总分降为进度条输入；作为“阶段”口径作废' },
    { n: '③评分L1/L2/L3', verdict: '改名→B1/B2/B3', target: '全库术语替换' },
    { n: '④综合段位双轨(蛰伏…化境 / 安和…逍遥)', verdict: '保留改标签', target: '状态切片(横)，与S(纵)并列；报告页标“状态”字样，禁止渲染成阶梯；作为“阶段”口径作废' },
    { n: '⑤家道六维段位', verdict: '保留', target: 'R2的G因子输入；标注“家庭状态”' },
    { n: '⑥六维本源段位', verdict: '保留', target: '链级解读语境；加“链级”前缀' },
    { n: '⑦五层能量场lvl1/lvl2', verdict: '改名', target: '代码前缀lvl→field；文本层“偏弱/明显失衡”' },
    { n: '⑧七级会员M0–M6', verdict: '解绑', target: '会员=权益档；不再映射段位，改为“阶段决定可解锁权益目录”；M6并入R1-S4/R3-S4' },
    { n: '⑨施测四层五表/六字诀', verdict: '保留改标签', target: '工具序列(“用什么评”)，是各S主载体来源' },
    { n: '⑩Human3.0落地五阶段', verdict: '改名', target: '项目实施节奏→“融合路线图第1–5步”' },
    { n: '⑪Gate A/B/C线索分层', verdict: '保留改标签', target: '销售优先级(内部)，不对客户展示' }
  ],
  clientLabels: {
    'R1-S1': '我的健康 · 已看清', 'R1-S2': '我的健康 · 正在建立习惯', 'R1-S3': '我的健康 · 可以自己调了', 'R1-S4': '我的健康 · 开始带动别人',
    'R2-S1': '家庭 · 摸清了家底', 'R2-S2': '家庭 · 建立了节奏', 'R2-S3': '家庭 · 能自己协同了', 'R2-S4': '家庭 · 家风在传',
    'R3-S1': '双轴 · 看清了现状', 'R3-S2': '双轴 · 找到发力点', 'R3-S3': '双轴 · 不再互相拖累', 'R3-S4': '双轴 · 开始共建生态',
    'R4-S1..S4': '顾问端内部：通法/验案/独立/督导（非面向客户文案）'
  },
  legacyVoid: {
    status: 'VOIDED_BY_RS_V1',
    asStageClassifier: [
      'LEI五段位(觉知/启动/笃行/自主/共益) — computeLEI/LEI_TIERS/EVAL_LEI_TIERS',
      '综合段位双轨(蛰伏/探索/觉醒/通透/化境 · 安和/圆融/逍遥)',
      '六维本源段位(EVAL_SIX_TIER ≥85满格/≥70充足/≥50预警/<50失衡) — 保留作状态切片，非阶段',
      '五层能量场lvl1/lvl2 — 保留作状态，前缀lvl→field',
      '会员M0–M6段位映射 — 解绑，会员=权益档'
    ],
    retained: [
      '角色解锁L1–L4代码键(fhesLevelState/canShowLevel/evalLevel2/evalLevel3) — 代码键不动，显示层L→R待替换',
      '六维/家道段位 — 仅作“当前状态”切片，与S阶段并列呈现，禁止互推'
    ],
    uiChanged: false
  },
  decisions: [
    { id: 1, title: '符号改名是否采纳(R/L/B)', choice: '采纳', detail: '角色L→R、评分L→B、阶段统一S；影响全部新文档与UI，代码函数签名不变' },
    { id: 2, title: 'G4收尾选择题定位', choice: '只做角色解锁', detail: 'G4(finalChoiceFamily)作R角色解锁闸门，不作S阶段判据；阶段判据走§5门槛' },
    { id: 3, title: 'LEI五段位是否停用对外', choice: '保留内部计算，对外只露S1–S4+状态段位', detail: '三词并存会重新制造混乱' },
    { id: 4, title: '四阶还是五阶', choice: '四阶', detail: '便于四类角色横向对齐；保留“笃行”作S2–S3进度条区间' },
    { id: 5, title: '阶段冻结阈值', choice: '按角色分别', detail: 'R1/R3=8周无动作冻结；R2=4周无周表冻结；恢复即解冻不清零' },
    { id: 6, title: '外展度X是否计入会员权益', choice: '只作阶段判据不给激励', detail: '防诱导；M6生态合伙人条件并入R1-S4/R3-S4阶段判据' }
  ],
  /* 第9章 6 项决策已于 2026-11-20 主理人拍板定稿（A1/A2/B3）*/
  appendix: {
    speedCard: '统一轴 S1基线期→S2建立期→S3稳固期→S4外展期；R1自知/起练/自持/利他；R2知家/立序/协同/传风；R3明势/定枢/稳轴/生态；R4通法/验案/独立/督导。判定式：门槛组合(C,P,G,X)，总分只做进度条，不做判档。',
    dataBasis: '本方案不新增任何题表与评分口径；C/P/G/X 四因子全部输入项引自《FHES理论体系文件V1.1》§3.1/§4/§6.7–§6.11 与《四类角色界面分类分析》§2.3。与代码不一致时以代码为准。'
  }
};


/* ============================================================
 * R-S 体系阶段评估引擎（V5.0.13）—— 外置同源资产
 * 原内联于客户端 fhes-workspace.html；因单文件资产闸 1,625,000 B 限制外移。
 * 依赖：window.FHES_RS_FRAMEWORK（本文件上方赋值）、主包全局 evStore()/saveEvStore()。
 * 全部为顶层 function 声明 → 全局可用；recomputeUnlock() 经 recomputeRsStage() 钩子调用。
 * ============================================================ */
/* ===================== R-S 体系阶段评估引擎（V5.0.13 新增，源于《R-S 体系 V1.0》文档） =====================
 * 角色 R1–R4（显示层符号 L→R；代码键 fhesLevelState/canShowLevel/evalLevel2 一律不动）。
 * 阶段 S1 基线期→S2 建立期→S3 稳固期→S4 外展期，由 C/P/G/X 四因子门槛组合判定（原则 P-贰：不由总分判定，总分只做进度条）。
 * C 覆盖度 / P 持续性 / G 改善度 / X 外展度，全部复用现有字段；X 需新建设施“外展事实登记表(xFacts)”（文档§10 ②）。
 * 新建：evStore.rsStage(当前阶段) / evStore.xFacts[] / 本引擎函数。外展事实核验为人工/事实确认，不自动计。
 */
var RS_AXIS={S1:'基线期',S2:'建立期',S3:'稳固期',S4:'外展期'};
var RS_ROLE_NAMES={personal:'个人',family:'家庭主理人',entrepreneur:'创业者',advisor:'咨询师·机构'};
function rsRoleKey(role){return role==='family'?'R2':role==='entrepreneur'?'R3':role==='advisor'?'R4':'R1';}
var RS_XFACT_TYPES=[
  {k:'referral',n:'成功转介绍'},
  {k:'family_coop',n:'家庭成员协同 / 代答 consent'},
  {k:'client_upstage',n:'客户阶段跃迁'},
  {k:'mentor',n:'带教新顾问'}
];

/* 四因子计算：C/P/G ∈ [0,1]；X = 已核验外展事实数。
 * 注：覆盖度 C 的“应做载体”细分字段（tan1Done/gateDone/weekCount/memberCount/fbinDone/decisionPaths/examPass/caseCount/deliveryLogs 等）
 * 属后续字段接入钩子——当前 evStore 未全量归集，先以“已做载体数 / 应做载体数”+ reportCount 兜底覆盖信号计算；
 * 这些钩子字段一旦在对应题表落库，C 自动变精细，无需改本函数结构。 */
function fhesRsFactors(ev, roleIntent){
  ev = ev||evStore();
  var role = roleIntent || ev.roleIntent || 'personal';
  var C=0,P=0,G=0,X=0;
  // P 持续性：intervalDays / 打卡 streak / 周表连续周数（任一达标即 P 达标）
  var iv = ev.intervalDays||0;
  P = (iv>=28)?1 : (iv>0? Math.min(1, iv/28) : 0);
  if(ev.pracStreak>0) P=Math.max(P, Math.min(1, ev.pracStreak/21));
  if(ev.weekStreak>0) P=Math.max(P, Math.min(1, ev.weekStreak/4));
  // G 改善度：红旗改善 + 复评涨幅(lastDelta≥5) + 二次复评不回落
  var redImprov = (ev.redFlagFirst!=null && ev.redFlagLast!=null && ev.redFlagLast<ev.redFlagFirst);
  var delta = (typeof ev.lastDelta==='number')?ev.lastDelta:0;
  if(redImprov && delta>=5) G=1; else if(redImprov) G=0.6; else if(delta>=5) G=0.5;
  // C 覆盖度：按角色 已完成载体 / 应做载体
  var done=0, total=1;
  if(role==='personal'){ total=4; if(ev.tan1Done)done++; if(ev.tan2Done)done++; if(ev.wd1Done)done++; if(ev.wd3Done)done++; }
  else if(role==='family'){ total=3; if(ev.gateDone)done++; if(ev.weekCount>0)done++; if((ev.memberCount||0)>=2)done++; }
  else if(role==='entrepreneur'){ total=3; if(ev.fbinDone)done++; if(ev.tan2Done)done++; if((ev.decisionPaths||0)>=2)done++; }
  else if(role==='advisor'){ total=3; if(ev.examPass)done++; if((ev.caseCount||0)>=3)done++; if(ev.deliveryLogs)done++; }
  C = total>0?Math.min(1, done/total):0;
  if(ev.reportCount>=1) C=Math.max(C, Math.min(1, ev.reportCount/2)); // 报告数兜底覆盖信号
  // X 外展度：已核验外展事实
  X = (ev.xFacts||[]).filter(function(f){return f&&f.verified;}).length;
  return {C:C,P:P,G:G,X:X,role:role};
}

/* 阶段判定：门槛组合(AND)，严格按 R-S 文档§5。无基线(reportCount<1)一律 S1。 */
function fhesRsStage(ev, roleIntent){
  ev = ev||evStore();
  if((ev.reportCount||0)<1) return 'S1';
  var f = fhesRsFactors(ev, roleIntent);
  if(f.C>=0.90 && f.G>=1 && f.X>=1) return 'S4';
  if(f.P>=1 && f.G>=1 && f.C>=0.70) return 'S3';
  if(f.C>=0.50 && (ev.reportCount||0)>=2 && (ev.intervalDays||0)>=28) return 'S2';
  return 'S1';
}
/* 阶段内进度条（唯一允许用总分的场合）：Σ(因子权重×因子达成度)，仅当阶段内归一，跨阶段不可比。 */
function fhesRsProgress(ev, roleIntent){
  ev=ev||evStore(); var role=roleIntent||ev.roleIntent||'personal';
  var fw=window.FHES_RS_FRAMEWORK; var w=[0.30,0.30,0.30,0.10];
  if(fw&&fw.weights&&fw.weights.byRole&&fw.weights.byRole[rsRoleKey(role)])w=fw.weights.byRole[rsRoleKey(role)];
  var f=fhesRsFactors(ev,role);
  var pct=Math.round(100*(w[0]*f.C+w[1]*f.P+w[2]*f.G+w[3]*Math.min(1,f.X)));
  return Math.max(0,Math.min(100,pct));
}
/* 对外称谓：优先用 FHES_RS_FRAMEWORK.clientLabels（角色名·阶段名），降级到“角色名·轴名”。 */
function rsStageLabel(role, stage){
  try{ var fw=window.FHES_RS_FRAMEWORK; if(fw&&fw.clientLabels){ var key=rsRoleKey(role)+'-'+stage; if(fw.clientLabels[key])return fw.clientLabels[key]; } }catch(e){}
  return (RS_ROLE_NAMES[role||'personal']||'')+' · '+(RS_AXIS[stage]||stage);
}
/* 外展事实登记表（X 因子来源，文档§10 ② 新建设施） */
function rsAddXFact(type, note){
  var ev=evStore(); if(!ev.xFacts)ev.xFacts=[];
  ev.xFacts.push({type:type, note:(note||''), ts:Date.now(), verified:false});
  saveEvStore(ev); return ev.xFacts;
}
function rsVerifyXFact(idx){
  var ev=evStore(); if(!ev.xFacts||!ev.xFacts[idx])return; ev.xFacts[idx].verified=true; saveEvStore(ev);
}
function rsDropXFact(idx){
  var ev=evStore(); if(!ev.xFacts||!ev.xFacts[idx])return; ev.xFacts.splice(idx,1); saveEvStore(ev);
}
/* 重算并落库当前阶段（沿用权限铁律：走 evStore，不碰 fhesLevelState）；
 * 增强：落库后顺带刷新角色中心卡阶段徽章（renderRsStageBadge 外置本资产，零内联新增） */
function recomputeRsStage(){
  var st='S1';
  try{ var ev=evStore(); st=fhesRsStage(ev); ev.rsStage=st; saveEvStore(ev); }catch(e){}
  try{ scheduleRsBadge(); }catch(e){}
  return st;
}
/* ===================== R-S 体系阶段可见展示（V5.0.13 外置，挂载于角色中心卡） =====================
 * 约束：family.html 资产闸余量仅 112B，故全部渲染逻辑外置本资产；真源仅依赖已存在的
 * .rc-card[data-role] 锚点（personal/family/entrepreneur/advisor），零内联新增。
 * recomputeRsStage() 已在 recomputeUnlock() 钩子中调用 → 顺带刷新徽章；另用 MutationObserver
 * 在角色卡渲染（mine 页 / 角色总览层）出现时刷新，rAF/setTimeout 去抖 + 签名比对防重入死循环。 */
function rsStageBadgeHtml(rk, stage, pct){
  try{
    var label=rsStageLabel(rk,stage);
    var safe=(typeof escHtml==='function')?escHtml:function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
    return '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">'
      +'<span style="font-weight:600;color:var(--color-text)">阶段 · '+safe(label)+'</span>'
      +'<span style="color:var(--text-light)">'+pct+'%</span>'
      +'</div>'
      +'<div style="background:#E5E9E7;border-radius:4px;height:6px;overflow:hidden">'
      +'<i style="display:block;height:6px;width:'+pct+'%;background:linear-gradient(90deg,var(--color-brand-deep),var(--color-brand))"></i>'
      +'</div>';
  }catch(e){return '';}
}
function renderRsStageBadge(){
  try{
    if(typeof document==='undefined'||!document.querySelector)return;
    var ev=(typeof evStore==='function')?evStore():null;
    if(!ev)return;
    var roles=['personal','family','entrepreneur','advisor'];
    for(var i=0;i<roles.length;i++){
      var rk=roles[i];
      var card=document.querySelector('.rc-card[data-role="'+rk+'"]');
      if(!card)continue;
      var stage=fhesRsStage(ev,rk);
      var pct=fhesRsProgress(ev,rk);
      var sig=rk+'|'+stage+'|'+pct;
      var box=card.querySelector('.rs-stage');
      if(!box){
        box=document.createElement('div');
        box.className='rs-stage';
        box.style.margin='8px 0 2px'; box.style.fontSize='12px'; box.style.lineHeight='1.5';
        var act=card.querySelector('.rc-act');
        if(act&&act.parentNode)act.parentNode.insertBefore(box,act);else card.appendChild(box);
      }
      if(box._rsSig===sig)continue; // 内容未变则跳过（防 MutationObserver 重复注入 / 死循环）
      box._rsSig=sig;
      box.innerHTML=rsStageBadgeHtml(rk,stage,pct);
    }
  }catch(e){}
}
var _rsBadgeScheduled=false;
function scheduleRsBadge(){
  try{
    if(_rsBadgeScheduled)return;
    _rsBadgeScheduled=true;
    var run=function(){_rsBadgeScheduled=false;renderRsStageBadge();};
    if(typeof window!=='undefined'&&window.requestAnimationFrame)window.requestAnimationFrame(run);
    else setTimeout(run,0);
  }catch(e){}
}
/* 角色卡渲染时自动挂载：MutationObserver 监听 DOM（去抖 + 签名比对防死循环） */
(function(){
  function arm(){
    try{
      if(typeof MutationObserver==='undefined'){renderRsStageBadge();return;}
      var t=null;
      var obs=new MutationObserver(function(){ if(t)clearTimeout(t); t=setTimeout(function(){try{renderRsStageBadge();}catch(e){}},60); });
      obs.observe(document.body||document.documentElement,{childList:true,subtree:true});
      renderRsStageBadge();
    }catch(e){ try{renderRsStageBadge();}catch(e2){} }
  }
  if(typeof document==='undefined')return;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arm);
  else arm();
})();
