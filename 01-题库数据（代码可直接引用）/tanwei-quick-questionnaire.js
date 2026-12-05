// data/tanwei-quick-questionnaire.js
// 探微·按维度快速版题库（57题）
// ---------------------------------------------------------------------------
// 源文件：02-题库源文件（母版）/探微快速版及整体版/全维健康调查表_快速版题库_57题_fhes_v3.xlsx
// 版本：XUNYOU-QUICK-2026-V3.0（新增家族业力3题）
// 结构：6大指数 × 9题 + 家族业力3题跨指数分配 = 57题
// 调查模式：随机抽取38题初测（每组抽2题 + 家族业力池抽2题），8-12分钟
// 引导规则：某指数得分 ≤69 → 条件加载该指数对应的详细自查（整体版149题）
// ---------------------------------------------------------------------------

// ===== 6大生活化指数 =====
const TANWEI_QUICK_INDICES = [
  { key: "harmony", name: "身心和谐", icon: "🌿", color: "#2D8B6F", questionCount: 10, karmaCount: 1 },
  { key: "vitality", name: "活力指数", icon: "🔋", color: "#F59E0B", questionCount: 9, karmaCount: 0 },
  { key: "growth", name: "自我成长", icon: "🌱", color: "#10B981", questionCount: 10, karmaCount: 1 },
  { key: "abundance", name: "生活丰盈度", icon: "💎", color: "#8B5CF6", questionCount: 10, karmaCount: 1 },
  { key: "insight", name: "洞察判断力", icon: "👁️", color: "#3B82F6", questionCount: 9, karmaCount: 0 },
  { key: "influence", name: "社会影响力", icon: "🌐", color: "#EC4899", questionCount: 9, karmaCount: 0 },
];

// ===== 57题题库（E列核心风险信号 = 客户端题目，自评1-5分）=====
const TANWEI_QUICK_QUESTIONS = [
  {
    id: "KQ01",
    indexKey: "harmony", indexName: "身心和谐",
    root: "生命本源链", // 本源链
    level2: "自我认同", level3: "身体外貌接纳程度",
    category: "自我和谐（基础分-权重约13%）",
    text: "深度厌恶自己的身体或外貌特征，回避照镜子或合影",
    advice: "身体扫描冥想：每天5分钟从头顶到脚趾逐一感受和感谢每个部位",
    verify: "连续3天对镜说\"我接受你现在的样子\"1分钟，记录情绪反应(平静/不适/抗拒/哭泣)",
    isKarma: false,
  },
  {
    id: "KQ02",
    indexKey: "harmony", indexName: "身心和谐",
    root: "生命本源链", // 本源链
    level2: "自我认同", level3: "性格特质接纳程度",
    category: "自我和谐（基础分-权重约13%）",
    text: "持续性的自我否定，认为自己\"性格不好\"，频繁想\"成为另一个人\"",
    advice: "\"性格优势清单\"作业：和顾问一起梳理至少10个性格优势特质",
    verify: "回忆最近3次社交场合，记录：表现出的自己vs内心真实的自己差异(1-5)+社交后是否感觉疲惫",
    isKarma: false,
  },
  {
    id: "KQ03",
    indexKey: "harmony", indexName: "身心和谐",
    root: "生命本源链", // 本源链
    level2: "自我认同", level3: "社会角色认同一致性",
    category: "自我和谐（基础分-权重约14%）",
    text: "在公众场合与私下独处时判若两人，上班用\"面具\"回家后情绪崩溃",
    advice: "\"去掉面具\"日记：每天记录一次\"我做了一件外面不一样但其实是真实自我的事\"",
    verify: "执行疲劳自测3连问连续7天：今天是否感觉电量不足？休息后是否恢复？是否越休息越累？",
    isKarma: false,
  },
  {
    id: "KQ04",
    indexKey: "harmony", indexName: "身心和谐",
    root: "家庭链", // 本源链
    level2: "夫妻居住氛围", level3: "冷战冲突频率",
    category: "家庭和谐（关系分-权重约8%）",
    text: "与伴侣之间长期冷战或回避沟通，家中气氛紧张压抑",
    advice: "夫妻对话仪式：每天15分钟\"无评判对话\"——只倾听不评价不反驳",
    verify: "统计过去7天的冷战次数和持续时间。冷战>=3次/周或单次>24小时=家庭能量阻断阳性",
    isKarma: false,
  },
  {
    id: "KQ05",
    indexKey: "harmony", indexName: "身心和谐",
    root: "家庭链", // 本源链
    level2: "情感流动", level3: "情绪表达自由度",
    category: "家庭和谐（关系分-权重约7%）",
    text: "在家中无法自由表达真实情绪，害怕展示脆弱会被嘲笑或忽视",
    advice: "情绪安全区建设：每周一次\"家庭情绪圆桌\"——每人分享本周一个开心和一个难过的事",
    verify: "执行三步自验法：连续3天自评在家中的情绪表达自由度(1-5)+记录压抑情绪的场景+与家人核对感受",
    isKarma: false,
  },
  {
    id: "KQ06",
    indexKey: "harmony", indexName: "身心和谐",
    root: "关键关系链", // 本源链
    level2: "边界感", level3: "合理拒绝能力",
    category: "关系和谐（关系分-权重约8%）",
    text: "很难对别人说\"不\"，经常因无法拒绝而承担过多，导致身心疲惫",
    advice: "\"不\"的练习：从\"让我想想\"开始，逐步过渡到温和而坚定的拒绝",
    verify: "统计过去7天：答应他人的事项中有多少是勉强答应的+因无法拒绝而消耗的时间。勉强答应>=3次/周=边界感薄弱",
    isKarma: false,
  },
  {
    id: "KQ07",
    indexKey: "harmony", indexName: "身心和谐",
    root: "关键关系链", // 本源链
    level2: "关系密度", level3: "深度挚友数量",
    category: "关系和谐（关系分-权重约7%）",
    text: "身边没有2-3个可以无保留交心的朋友，遇到困难时感到孤立无援",
    advice: "关系盘点表：列出所有联系人，标注\"可交心\"等级，制定深度关系培育计划",
    verify: "执行情感支持网络检测：写下\"如果今晚情绪崩溃我可以打电话给谁？\"名单<2人或犹豫>10秒=支持网络薄弱",
    isKarma: false,
  },
  {
    id: "KQ08",
    indexKey: "harmony", indexName: "身心和谐",
    root: "关键关系链", // 本源链
    level2: "生态与系统链接", level3: "自然节律同步度",
    category: "生态和谐（生态分-权重约15%）",
    text: "完全不关注自然节律，作息与四季变化脱节，长期熬夜或作息紊乱",
    advice: "四时养生入门：根据季节调整作息时间——春夏晚睡早起、秋冬早睡晚起",
    verify: "记录过去7天的入睡时间和起床时间，对比日落日出时间。入睡时间偏差>2小时=节律失调阳性",
    isKarma: false,
  },
  {
    id: "KQ09",
    indexKey: "harmony", indexName: "身心和谐",
    root: "关键关系链", // 本源链
    level2: "生态与系统链接", level3: "环境感知敏锐度",
    category: "生态和谐（生态分-权重约15%）",
    text: "居住环境杂乱无序，长期未整理，对环境变化不敏感",
    advice: "环境能量审计：拍下卧室/客厅/工作台照片，逐一评估整洁度和能量流动",
    verify: "拍下卧室/客厅/工作台照片，自评：整洁度(1-5)+是否影响心情+是否有未处理的杂物堆积。整洁度<=2=环境能量阻塞",
    isKarma: false,
  },
  {
    id: "KQ10",
    indexKey: "harmony", indexName: "身心和谐",
    root: "家庭链", // 本源链
    level2: "代际传递", level3: "家族模式觉察度",
    category: "家族业力-代际模式（基础分-权重约5%）",
    text: "从未觉察家族中重复出现的情感模式或行为模式是否在代际间重复——父母的婚姻模式、情绪表达方式、教育手段在自己身上悄然复制，而自己浑然不觉",
    advice: "家族模式地图：画出三代家族关系图，标注每代人的婚姻模式、情绪表达方式、核心信念——找出“家族剧本”中你正在无意识扮演的角色，完成“觉察→命名→选择”三步转化",
    verify: "执行家族模式三步自测：(1)列出你与父母最相似的3种情绪反应/行为模式 (2)回忆这些模式在你人生重要决策中是否出现过 (3)自评觉察前后“自主选择感”变化(1-5)",
    isKarma: true,
  },
  {
    id: "KQ11",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "气血与经络", level3: "气虚表现",
    category: "温度基线（旗舰子项-权重25%）",
    text: "手脚常年冰凉，畏寒怕冷，即使夏天也不太出汗",
    advice: "L2艾灸：气海/关元/足三里穴位——温暖补气；每日泡脚15分钟",
    verify: "连续3天晨起测手指/脚趾温度：用体温计测腋温+手背温度，温差>2度=末梢循环差，记录畏寒程度(1-5)",
    isKarma: false,
  },
  {
    id: "KQ12",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "气血与经络", level3: "气虚表现",
    category: "温度基线（旗舰子项-权重25%）",
    text: "轻微活动即气喘/乏力/精神状态差，说话声音细弱倦怠",
    advice: "L1腹式呼吸+4-7-8呼吸法：每天练习补气固本；增加补气食材(黄芪/党参/山药)",
    verify: "连续3天自测：爬3层楼梯后气喘程度(无/轻微/明显/严重)+说话音量自评+面色拍照。爬楼明显气喘=气虚阳性",
    isKarma: false,
  },
  {
    id: "KQ13",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "生理机能", level3: "睡眠质量",
    category: "基础电量（权重25%）",
    text: "睡眠质量差，入睡困难或易醒，晨起仍觉疲惫\"睡了个假觉\"",
    advice: "睡眠调节优化：22:00前入睡，睡前1小时不接触电子屏幕，卧室温度调至18-22度",
    verify: "连续7天晨起记录：主观睡眠质量(1-5)+晨起精力(1-5)+是否感觉\"睡了个假觉\"。平均晨起精力<=2分=睡眠质量低下",
    isKarma: false,
  },
  {
    id: "KQ14",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "生理机能", level3: "免疫力表现",
    category: "基础电量（权重25%）",
    text: "抵抗力差，频繁感冒或小病小痛不断，恢复速度慢",
    advice: "免疫支持：保证7小时睡眠+每日30分钟户外运动+补充维生素C/D",
    verify: "统计过去6个月感冒/生病次数。>=4次/半年=免疫力低下阳性",
    isKarma: false,
  },
  {
    id: "KQ15",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "能量管理", level3: "核心能量来源类型",
    category: "收支平衡（权重25%）",
    text: "日常能量主要来源是刷手机/短视频/网购而非自然/运动/独处/社交",
    advice: "能量来源升级：每天至少30分钟\"高质量充电\"——户外散步/冥想/深度对话",
    verify: "记录过去7天的能量恢复活动：每次感到疲惫时做了什么(刷手机/休息/运动/社交)+恢复效果(1-5)。刷手机恢复效果<=2=低质量充电",
    isKarma: false,
  },
  {
    id: "KQ16",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "能量管理", level3: "主要消耗源清单",
    category: "收支平衡（权重25%）",
    text: "每天有明确的\"能量消耗源\"（特定人/事/环境）让你感到被掏空",
    advice: "消耗源审计：列出Top3能量消耗源，制定\"减少接触/转化方式/防护策略\"三级行动",
    verify: "连续7天每小时记录精力值(1-5)，标注精力低谷时段和触发事件。同一人/事触发低谷>=3次/周=核心消耗源确认",
    isKarma: false,
  },
  {
    id: "KQ17",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "身心平衡", level3: "压力耐受阈值",
    category: "恢复弹性（权重25%）",
    text: "压力来袭时需要很长时间才能恢复，小挫折也会影响数天的心情和效率",
    advice: "弹性训练：建立\"10分钟精力恢复法\"——深呼吸+冷水洗脸+快走，快速切换状态",
    verify: "记录最近3次压力事件：事件强度(1-5)+恢复时长(小时/天)+恢复方式。恢复时长>24小时=弹性不足阳性",
    isKarma: false,
  },
  {
    id: "KQ18",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "身心平衡", level3: "快速能量恢复方法",
    category: "恢复弹性（权重25%）",
    text: "没有有效的快速能量恢复方法，疲惫时只能\"硬撑\"或\"躺平刷手机\"",
    advice: "恢复工具箱：建立5个\"10分钟精力恢复法\"清单——运动/冥想/音乐/自然/社交",
    verify: "尝试5种恢复方法各1次，记录恢复效果(1-5)。5种方法平均效果<=2=恢复工具箱缺失",
    isKarma: false,
  },
  {
    id: "KQ19",
    indexKey: "vitality", indexName: "活力指数",
    root: "身体能量链", // 本源链
    level2: "气血与经络", level3: "气滞表现",
    category: "恢复弹性（权重25%）",
    text: "经常叹气、深呼吸，感觉\"气不够用\"，胸中有气堵着出不来",
    advice: "运动解气：快走/跳舞/拳击——以运动带动气机流通；情绪释放练习",
    verify: "连续3天记录叹气频率：每日叹气次数+叹气前情绪状态+是否在特定场景更频繁。日均叹气>=5次=气机郁滞阳性",
    isKarma: false,
  },
  {
    id: "KQ20",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "知行合一度", level3: "反思修正频率",
    category: "反思力（权重30%）",
    text: "几乎没有定期反思自己行为和决策的习惯，同样的错误一犯再犯而不自知",
    advice: "\"每周复盘\"仪式建立：每周日花30分钟回顾——什么做得好？什么可以改进？",
    verify: "执行反思力自测：回忆最近3次失败写出原因+统计\"我因素\"vs\"外部因素\"比例+是否列出改进点。外部因素>70%+无改进点=反思力不足",
    isKarma: false,
  },
  {
    id: "KQ21",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "信念系统", level3: "限制性信念改写力",
    category: "反思力（权重30%）",
    text: "有\"我做不到/我不行/我不配/这就是命\"的核心信念，且认为是事实而非信念",
    advice: "限制性信念测试法：做\"信念真相测试\"——用证据测试限制性信念是否为真",
    verify: "执行信念检测法：写下\"我做不到___因为___\"3句，反问\"这是事实还是信念？谁说的？有反例吗？\"3句中>=2句无反例=限制性信念阳性",
    isKarma: false,
  },
  {
    id: "KQ22",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "知行合一度", level3: "反思修正频率",
    category: "反思力（权重30%）",
    text: "失败后归因于外部（运气/他人/环境），从不从自身找原因",
    advice: "内归因训练：每个事件至少找一个\"我可以做得不同\"的地方——打破外部归因习惯",
    verify: "执行反思力自测：回忆最近3次失败+统计\"我因素\"vs\"外部因素\"比例+是否列出改进点。外部因素>70%=外归因模式阳性",
    isKarma: false,
  },
  {
    id: "KQ23",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "知行合一度", level3: "执行稳定性表现",
    category: "行动力（权重40%）",
    text: "设定目标后经常无法执行，\"想一套做一套\"，知行差距大",
    advice: "微习惯法：把目标拆到\"5分钟能完成\"的最小单元——先建立行动惯性",
    verify: "列出最近3个未完成的目标，分析：目标是否过于宏大+是否有明确时间节点+是否有外部监督。3个目标均无时间节点=执行系统缺失",
    isKarma: false,
  },
  {
    id: "KQ24",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "知行合一度", level3: "承诺兑现率统计",
    category: "行动力（权重40%）",
    text: "对自己和他人的承诺经常拖延或无法兑现，信用账户透支",
    advice: "承诺分级制：将承诺分为\"铁承诺\"(必须完成)和\"弹性承诺\"(尽量完成)——先守住铁承诺",
    verify: "统计过去30天对自己/他人的承诺兑现率。兑现率<60%=信用透支阳性",
    isKarma: false,
  },
  {
    id: "KQ25",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "知行合一度", level3: "目标拆解颗粒度",
    category: "行动力（权重40%）",
    text: "目标拆解颗粒度粗，计划缺乏可操作性，\"知道要做什么但不知道从哪开始\"",
    advice: "目标拆解法：用\"年度->季度->月度->周->日\"五级拆解，每个节点必须可执行可衡量",
    verify: "检查最近1个目标：是否有季度/月度拆解+每个子目标是否有截止日期+是否可衡量。3项均缺=颗粒度不足阳性",
    isKarma: false,
  },
  {
    id: "KQ26",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "人生叙事整合", level3: "创伤事件转化能力",
    category: "进化力（权重30%）",
    text: "经历创伤或重大挫折后长期无法转化，陷入\"受害者\"叙事无法自拔",
    advice: "\"人生叙事重构\"工作：将每段经历从\"受害者\"到\"幸存者\"再到\"创造者\"重新解读",
    verify: "执行人生故事测试：用10分钟写出\"我的人生故事\"，检查：是否有清晰时间线+是否有关键转折+情绪基调(积极/消极)。消极基调+无转折=叙事停滞阳性",
    isKarma: false,
  },
  {
    id: "KQ27",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "人生叙事整合", level3: "人生意义建构深度",
    category: "进化力（权重30%）",
    text: "对\"我这一生到底为什么而活\"没有清晰答案，感觉人生\"被安排\"而非主动创造",
    advice: "以终为始写作：写一份\"我的人生墓志铭\"——你最希望被记住的是什么？",
    verify: "用10分钟回答\"我现在最需要改变的一件事是___因为___\"，写完后读一遍，感受是否触及真实问题。无法写出=意义感缺失阳性",
    isKarma: false,
  },
  {
    id: "KQ28",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "信念系统", level3: "试错勇气与成本",
    category: "进化力（权重30%）",
    text: "害怕试错，回避所有不确定性，宁可待在舒适区也不愿尝试新事物",
    advice: "微试错机制：每周做一件\"可能失败但损失可控\"的小事——逐步扩大试错肌肉",
    verify: "统计过去30天尝试新事物的次数。0次=试错回避阳性；1-2次=待提升；>=3次=健康",
    isKarma: false,
  },
  {
    id: "KQ29",
    indexKey: "growth", indexName: "自我成长",
    root: "生命本源链", // 本源链
    level2: "人生叙事整合", level3: "家族创伤转化程度",
    category: "家族业力-创伤转化（权重约5%）",
    text: "家族中存在未解的创伤事件（如亲人早逝/离异/破产/冲突/家暴），这些事件的影响以“隐形规则”或“情绪禁忌”的形式持续左右自己的选择和行为——如“我们家的人都不善于表达感情”“我们家的人注定命苦”",
    advice: "家族创伤图谱：列出家族中1-2件“不可说的秘密”或重大未解事件，用第三人称重写这些故事——区分“发生在他们身上的事”和“我要承担的情绪”，完成创伤的“看见→命名→分离→转化”",
    verify: "执行家族创伤三步觉察：(1)列出家族中1-3件“大家避而不谈的事”(2)写出这些事对你自己行为选择的3条影响(如“我不敢太幸福因为妈妈一辈子都很苦”) (3)用第三人称重写其中1件事——“这是XXX的故事，不是我的”。写完后自评情绪释放度(1-5)",
    isKarma: true,
  },
  {
    id: "KQ30",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "财务规划与风险管理", level3: "收支管理精细化程度",
    category: "资产存量-物质财富（权重15%）",
    text: "对每月收入和支出的具体情况几乎不清楚——只知道\"钱不够花\"",
    advice: "建立财务仪表盘：记录一个月的所有收支——制作财务仪表盘可视化",
    verify: "执行财务三步审计：导出最近3个月所有收支记录+计算月均支出/月收入比+统计无意识消费占比。支出/收入>90%=收支失衡阳性",
    isKarma: false,
  },
  {
    id: "KQ31",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "财务规划与风险管理", level3: "应急储备充足度",
    category: "资产存量-物质财富（权重15%）",
    text: "手上没有3-6个月生活开支的应急储备金，如果明天失业会陷入严重财务危机",
    advice: "应急金目标设定：计算6个月生活开支作为目标应急金额，每月自动转存",
    verify: "执行资产健康度自测：计算应急金能覆盖几个月支出+评估风险偏好与实际配置是否匹配。应急金<3个月=储备不足阳性",
    isKarma: false,
  },
  {
    id: "KQ32",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "财务规划与风险管理", level3: "风险防御措施",
    category: "资产存量-物质财富（权重15%）",
    text: "没有配置任何形式的保险（人寿/重疾/意外/医疗），一场大病足以让家庭崩溃",
    advice: "风险评估：评估家庭面临的主要风险——健康/意外/失业/财产，按优先序配置保险",
    verify: "执行保障缺口清单：列出家庭现有保险(类型/保额/年费)。无重疾险+无医疗险=保障缺口严重阳性",
    isKarma: false,
  },
  {
    id: "KQ33",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "关键关系链", // 本源链
    level2: "资源杠杆率", level3: "人脉信息价值",
    category: "资产流量-关系财富（权重10%）",
    text: "资源杠杆率低——有人脉但不会用，有技能但不会变现，关键时刻\"找不到人\"",
    advice: "资源盘点表：列出你的Top10人脉资源+Top5可变现技能，制定\"资源x技能\"交叉变现方案",
    verify: "列出过去6个月通过人脉获得的机会/资源数量。0个=资源杠杆率极低阳性",
    isKarma: false,
  },
  {
    id: "KQ34",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "关键关系链", // 本源链
    level2: "资源杠杆率", level3: "贵人链接主动性",
    category: "资产流量-关系财富（权重10%）",
    text: "从不主动链接\"贵人\"或寻找合作机会，被动等待机会降临",
    advice: "贵人链接计划：每月主动联系3位\"比你高一个层级\"的人——不求回报，先提供价值",
    verify: "统计过去3个月主动链接\"贵人\"的次数。0次=链接主动性缺失阳性",
    isKarma: false,
  },
  {
    id: "KQ35",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "价值实现路径", level3: "个人品牌打造方向",
    category: "资产流量-数字财富（权重5%）",
    text: "对个人IP打造完全没有方向——\"我这个人没什么可打品牌的地方\"",
    advice: "个人品牌定位：浓缩你的品牌为一句话——\"我是XX领域擅长XX的XX\"",
    verify: "执行品牌清晰度测试：用一句话回答\"我是谁/我做什么/我有什么不同\"+请3位朋友描述对你的印象+对比一致性。无法一句话定位=品牌模糊阳性",
    isKarma: false,
  },
  {
    id: "KQ36",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "财务规划", level3: "财富丰盛感",
    category: "财富心智（权重20%）",
    text: "内心深处认为\"钱是辛苦来的\"或\"我不配拥有很多钱\"，赚钱配得感低",
    advice: "家庭财商思维改写：找出你的核心金钱信念，用\"钱是流动的，我值得丰盛\"替代",
    verify: "执行信念检测法：写下\"我不配拥有___因为___\"3句，反问\"这是事实还是信念？\">=2句无反例=配得感不足阳性",
    isKarma: false,
  },
  {
    id: "KQ37",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "财务规划", level3: "自我价值定价",
    category: "财富心智（权重20%）",
    text: "对自己的服务/产品定价缺乏信心，总是\"降价讨好\"或不敢收费",
    advice: "定价校准：调研同类服务市场价，制定\"价值定价表\"——不再以\"怕被拒绝\"定价",
    verify: "列出最近3次定价决策：定价是否低于市场均价+降价原因+事后是否后悔。3次均低于市场=定价信心不足阳性",
    isKarma: false,
  },
  {
    id: "KQ38",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "财务规划", level3: "多渠道开源",
    category: "财富心智（权重20%）",
    text: "收入来源单一，完全依赖一份工资，从未想过建立\"被动收入\"",
    advice: "多渠道开源计划：列出3个可以leveraged的技能/资源，制定\"副业->被动收入\"路径",
    verify: "统计当前收入来源数量。仅1个来源=开源意识薄弱阳性",
    isKarma: false,
  },
  {
    id: "KQ39",
    indexKey: "abundance", indexName: "生活丰盈度",
    root: "事业链", // 本源链
    level2: "财务规划", level3: "家族财富信念继承",
    category: "家族业力-财富信念（权重约5%）",
    text: "从未审视自己关于金钱的核心信念来源——“赚钱必须辛苦”“有钱会变坏”“我不配过好日子”等信念往往来自祖辈/父母的口头禅或家族经历的潜移默化，而非自己的真实体验",
    advice: "财富信念溯源：追溯家族三代人的财富经历（破产/暴富/贫困/节俭），列出从家族继承的5条“金钱信念”，逐一用事实检验是否为真——“这个信念是谁说的？有反例吗？它现在还在保护我吗？”",
    verify: "执行财富信念溯源三步法：(1)写下你最早记住的3句关于钱的话(谁说的?什么情景?) (2)列出你现在关于钱的3条核心信念 (3)比对两组，标出“继承”vs“自我生成”。继承率>70%=财富心智被家族编程阳性",
    isKarma: true,
  },
  {
    id: "KQ40",
    indexKey: "insight", indexName: "洞察判断力",
    root: "事业链", // 本源链
    level2: "机遇捕捉", level3: "行业风口敏感度",
    category: "感知力（权重40%）",
    text: "对所在行业正在发生的变化和风口滞后感知——往往是\"最后知道的人\"",
    advice: "建立\"风口扫描系统\"：每天固定20分钟扫描行业信息源（报告/资讯/社交/会议）",
    verify: "执行信息源审计：列出日常信息获取渠道+统计每天花在行业资讯的时间+回忆最近3个行业变化是什么时候知道的。\"最后知道\">=2个=感知滞后阳性",
    isKarma: false,
  },
  {
    id: "KQ41",
    indexKey: "insight", indexName: "洞察判断力",
    root: "关键关系链", // 本源链
    level2: "生态与系统链接", level3: "宏观趋势洞察",
    category: "感知力（权重40%）",
    text: "日常完全不关注宏观经济/社会/地缘/科技变化——\"那些离我太远\"",
    advice: "宏观认知框架建立：学习PESTEL分析框架，每周阅读1篇深度行业报告",
    verify: "执行信息源审计：统计每周关注宏观信息的时间。<30分钟/周=宏观盲区阳性",
    isKarma: false,
  },
  {
    id: "KQ42",
    indexKey: "insight", indexName: "洞察判断力",
    root: "事业链", // 本源链
    level2: "机遇捕捉", level3: "行业风口敏感度",
    category: "感知力（权重40%）",
    text: "信息来源单一——信息局限于少数几个渠道，容易陷入\"信息茧房\"",
    advice: "信息源多元化：建立10+信息源，覆盖不同角度——报告/播客/社群/会议/人脉",
    verify: "列出日常信息获取渠道数量。<5个渠道=信息茧房阳性",
    isKarma: false,
  },
  {
    id: "KQ43",
    indexKey: "insight", indexName: "洞察判断力",
    root: "关键关系链", // 本源链
    level2: "生态与系统链接", level3: "规则适应性",
    category: "理解力（权重30%）",
    text: "对所处系统的规则理解不够深入，因不熟悉规则而频繁犯错或受阻",
    advice: "规则手册建立：将你所在系统的关键规则整理成一份\"规则手册\"——让模糊规则变清晰",
    verify: "执行信息源审计：回忆最近3次因\"不懂规则\"而受挫的场景。>=2次=规则理解不足阳性",
    isKarma: false,
  },
  {
    id: "KQ44",
    indexKey: "insight", indexName: "洞察判断力",
    root: "关键关系链", // 本源链
    level2: "生态与系统链接", level3: "系统资源整合能力",
    category: "理解力（权重30%）",
    text: "在多方博弈中缺乏策略意识——要么过于天真(被利用)、要么过于精明(被孤立)",
    advice: "博弈论基础学习：学习囚徒困境/纳什均衡/重复博弈等基础概念",
    verify: "执行能力自评矩阵：列出5项核心能力，分别标注当前水平(1-5)+使用频率+愉悦度。博弈能力<=2=策略意识薄弱阳性",
    isKarma: false,
  },
  {
    id: "KQ45",
    indexKey: "insight", indexName: "洞察判断力",
    root: "关键关系链", // 本源链
    level2: "生态与系统链接", level3: "规则适应性",
    category: "理解力（权重30%）",
    text: "规则变化后反应迟缓——别人已调整好你还在原地，错失\"规则红利\"",
    advice: "规则变化感知器：建立\"规则变化警报\"——关注政策变化/行业标准更新/平台规则调整",
    verify: "回忆最近1次重要的规则/政策变化：你是何时知道的(第一时间/中期/最后)+是否及时调整。回答\"最后知道\"或\"未调整\"=适应力不足阳性",
    isKarma: false,
  },
  {
    id: "KQ46",
    indexKey: "insight", indexName: "洞察判断力",
    root: "事业链", // 本源链
    level2: "机遇捕捉", level3: "机遇决策速度",
    category: "行动力（权重30%）",
    text: "看到机会后犹豫不决，经常错过最佳窗口——\"等想好了再说\"变成\"来不及了\"",
    advice: "决策加速器：建立\"70%信息即可决策\"原则——完美主义是决策的最大敌人",
    verify: "回忆最近3次错过的机会：从看到到行动的时间+犹豫的原因+机会成本。3次均因犹豫错过=决策迟缓阳性",
    isKarma: false,
  },
  {
    id: "KQ47",
    indexKey: "insight", indexName: "洞察判断力",
    root: "生命本源链", // 本源链
    level2: "信念系统", level3: "试错勇气与成本",
    category: "行动力（权重30%）",
    text: "害怕试错，不敢承担任何风险，宁可错过也不愿\"可能失败\"",
    advice: "微试错机制：每周做一件\"可能失败但损失可控\"的小事——逐步扩大试错肌肉",
    verify: "统计过去30天因\"怕失败\"而放弃的尝试次数。>=3次=试错回避阳性",
    isKarma: false,
  },
  {
    id: "KQ48",
    indexKey: "insight", indexName: "洞察判断力",
    root: "事业链", // 本源链
    level2: "机遇捕捉", level3: "机遇决策速度",
    category: "行动力（权重30%）",
    text: "对趋势有感知但无法将洞察转化为行动——\"看懂了但没做\"",
    advice: "洞察->行动清单：每次获得重要洞察后，24小时内列出3个可执行行动项",
    verify: "回忆最近3个\"看对了但没做\"的趋势/机会。>=2个=知行断裂阳性",
    isKarma: false,
  },
  {
    id: "KQ49",
    indexKey: "influence", indexName: "社会影响力",
    root: "事业链", // 本源链
    level2: "赛道契合度", level3: "天赋与事业匹配度",
    category: "价值分（权重40%）",
    text: "天赋和事业严重不匹配——在不擅长领域\"卷\"，付出比别人多收获比别人少",
    advice: "天赋-事业匹配度自查：做一次系统的天赋与事业匹配度自查",
    verify: "执行天赋-事业匹配自测：列出3件你做起来轻松且有成就感的事+列出3件你工作中最常做的事+两组重合度。重合度<=1项=天赋错配阳性",
    isKarma: false,
  },
  {
    id: "KQ50",
    indexKey: "influence", indexName: "社会影响力",
    root: "事业链", // 本源链
    level2: "价值实现路径", level3: "个人品牌打造方向",
    category: "价值分（权重40%）",
    text: "个人品牌核心定位不清晰——不知道在别人眼中你是什么样，\"什么都能做=什么都没特色\"",
    advice: "\"一句话定位\"：浓缩你的个人品牌为一句话——\"我是XX领域擅长XX的XX\"",
    verify: "执行品牌清晰度测试：用一句话回答\"我是谁/我做什么/我有什么不同\"+请3位朋友描述对你的印象+对比一致性。无法一句话定位=品牌模糊阳性",
    isKarma: false,
  },
  {
    id: "KQ51",
    indexKey: "influence", indexName: "社会影响力",
    root: "事业链", // 本源链
    level2: "赛道契合度", level3: "价值观与事业一致性",
    category: "价值分（权重40%）",
    text: "无法从工作中获得意义感——工作只是为了谋生，做着违背内心价值观的事",
    advice: "价值观-事业核对：将你的核心价值观和当前事业进行一对一核对——哪些匹配？哪些冲突？",
    verify: "执行价值观-事业对齐测试：写下你最重要的3个价值观+评估当前工作满足这些价值观的程度(1-5)+列出价值观冲突的具体场景。平均满足度<=2=价值错位阳性",
    isKarma: false,
  },
  {
    id: "KQ52",
    indexKey: "influence", indexName: "社会影响力",
    root: "关键关系链", // 本源链
    level2: "关系密度", level3: "深度挚友数量",
    category: "链接分（权重30%）",
    text: "深度挚友数量少于2个，社交网络\"广而不深\"，关键时刻无人可依",
    advice: "深度关系培育计划：从现有联系人中选3人，制定\"每月1次深度对话\"计划",
    verify: "执行情感支持网络检测：写下\"如果今晚情绪崩溃我可以打电话给谁？\"名单<2人=支持网络薄弱阳性",
    isKarma: false,
  },
  {
    id: "KQ53",
    indexKey: "influence", indexName: "社会影响力",
    root: "关键关系链", // 本源链
    level2: "资源杠杆率", level3: "人脉信息价值",
    category: "链接分（权重30%）",
    text: "关系中可动用的\"隐形资产\"很少——关键时刻\"找不到人帮忙\"",
    advice: "资源盘点表：列出你的Top10人脉资源+各自的\"可调动资源\"，建立\"资源地图\"",
    verify: "列出过去6个月通过人脉获得的机会/资源数量。0个=资源杠杆率极低阳性",
    isKarma: false,
  },
  {
    id: "KQ54",
    indexKey: "influence", indexName: "社会影响力",
    root: "关键关系链", // 本源链
    level2: "社交筛选机制", level3: "消耗型关系识别",
    category: "链接分（权重30%）",
    text: "社交中不会筛选，消耗型关系占比过高——\"谁来找都答应\"导致精力被榨干",
    advice: "关系筛选器：建立\"滋养vs消耗\"评估表——对每段关系标注\"充电/耗电/中性\"",
    verify: "列出当前交往最频繁的5个人，分别标注：交往后精力变化(充电/耗电/中性)+是否可以减少接触。耗电关系>=3个=筛选机制缺失阳性",
    isKarma: false,
  },
  {
    id: "KQ55",
    indexKey: "influence", indexName: "社会影响力",
    root: "事业链", // 本源链
    level2: "价值创造与IP孵化", level3: "无形资产挖掘",
    category: "贡献分（权重30%）",
    text: "从未想过把自己的经验/智慧封装为可分享的IP内容——\"我没什么可分享的\"",
    advice: "IP内容定位：像品牌一样定位你的IP——\"我是做什么的、对谁、传递什么价值\"",
    verify: "列出过去6个月对外输出的内容数量(文章/视频/分享/课程)。0个=IP意识缺失阳性",
    isKarma: false,
  },
  {
    id: "KQ56",
    indexKey: "influence", indexName: "社会影响力",
    root: "关键关系链", // 本源链
    level2: "生态与系统链接", level3: "跨界生态赋能",
    category: "贡献分（权重30%）",
    text: "没有跨界合作或生态赋能的实践——\"独奏\"而非\"交响乐\"",
    advice: "跨界链接计划：每月参加1次跨行业活动，寻找\"我的价值+你的渠道\"的合作点",
    verify: "统计过去6个月参与的跨行业合作/交流活动次数。0次=生态封闭阳性",
    isKarma: false,
  },
  {
    id: "KQ57",
    indexKey: "influence", indexName: "社会影响力",
    root: "事业链", // 本源链
    level2: "价值创造与IP孵化", level3: "无形资产挖掘",
    category: "贡献分（权重30%）",
    text: "对\"我能为系统/他人创造什么价值\"缺乏清晰认知——只关注\"我能得到什么\"",
    advice: "贡献清单：列出你可以为不同群体(家庭/社群/行业)创造的5种价值——从\"获取者\"转向\"贡献者\"",
    verify: "写下\"我对___群体的独特价值是___\"，如果不能在1分钟内写出3条=贡献认知缺失阳性",
    isKarma: false,
  },
];

const TANWEI_QUICK_TOTAL = 57;
const TANWEI_QUICK_KARMA_IDS = ["KQ10", "KQ29", "KQ39"];

// ===== 自评量表（1-5分：分值越高 = 风险信号越符合）=====
const TANWEI_QUICK_SCALE_OPTIONS = [
  { value: 1, label: '完全不符合' },
  { value: 2, label: '不太符合' },
  { value: 3, label: '一般' },
  { value: 4, label: '比较符合' },
  { value: 5, label: '完全符合' },
];

// ===== 随机抽题：38题初测 =====
// 规则（对应xlsx使用说明）：按 (指数, 类别问题) 分组，每组随机抽2题；
// 家族业力3题池随机抽2题；不足38题时从剩余题目补齐。
function drawQuickSurvey(target = 38) {
  const groups = {};
  TANWEI_QUICK_QUESTIONS.forEach((q) => {
    const gk = q.indexKey + '|' + q.category;
    (groups[gk] = groups[gk] || []).push(q);
  });

  const pickRandom = (arr, n) => {
    const pool = arr.slice();
    const out = [];
    while (out.length < n && pool.length > 0) {
      out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    return out;
  };

  const picked = [];
  const karmaPool = [];
  Object.keys(groups).forEach((gk) => {
    const g = groups[gk];
    if (g[0].isKarma) {
      karmaPool.push(...g);
      return;
    }
    if (g.length <= 2) picked.push(...g);
    else picked.push(...pickRandom(g, 2));
  });
  // 家族业力池抽2题
  picked.push(...pickRandom(karmaPool, Math.min(2, karmaPool.length)));

  // 不足目标题数 → 从未抽中题目补齐
  if (picked.length < target) {
    const pickedIds = {};
    picked.forEach((q) => { pickedIds[q.id] = 1; });
    const rest = TANWEI_QUICK_QUESTIONS.filter((q) => !pickedIds[q.id]);
    picked.push(...pickRandom(rest, target - picked.length));
  }

  // 按题库顺序排序，答题体验与题库结构一致
  picked.sort((a, b) => a.id.localeCompare(b.id));
  return picked.slice(0, target);
}

// ===== 评分计算 =====
// 指数得分 = (6 - 平均自评) / 5 × 100（自评越符合风险信号，得分越低）
// 指数等级：≥80 优质 / 70-79 正常 / ≤69 需关注（触发条件加载详细自查）
// V1.3 身心和谐指数按子类别加权（《00-总览·4.1》修正口径，2026-08-16 拍板）：
//   自我和谐 20% / 家庭和谐 30% / 关系和谐 30% / 生态和谐 20%
//   家族业力题（category 前缀「家族业力」）为线索题，不计入指数得分
const HARMONY_SUB_WEIGHTS = { '自我和谐': 0.2, '家庭和谐': 0.3, '关系和谐': 0.3, '生态和谐': 0.2 };
function calcWeightedHarmonyScoreQuick(answeredPairs) {
  const subs = {};
  for (const p of answeredPairs) {
    const sub = String(p.category || '').split('（')[0].trim();
    if (!Object.prototype.hasOwnProperty.call(HARMONY_SUB_WEIGHTS, sub)) continue;
    (subs[sub] = subs[sub] || []).push(p.value);
  }
  const subNames = Object.keys(subs);
  if (subNames.length === 0) return null;
  let weightSum = 0, weighted = 0;
  const subScores = subNames.map((n) => {
    const avg = subs[n].reduce((s, v) => s + v, 0) / subs[n].length;
    const score = Math.round(((6 - avg) / 5) * 100);
    const w = HARMONY_SUB_WEIGHTS[n];
    weightSum += w;
    weighted += score * w;
    return { name: n, score, weight: Math.round(w * 100), answered: subs[n].length };
  });
  return { score: Math.round(weighted / weightSum), subScores };
}

function calcQuickResult(answers) {
  // answers: { [qid]: 1-5 }
  const indices = TANWEI_QUICK_INDICES.map((idx) => {
    const qs = TANWEI_QUICK_QUESTIONS.filter((q) => q.indexKey === idx.key);
    const answered = qs.filter((q) => answers[q.id] != null);
    let score = null; // 无作答时保持 null（不参与计分/排序/深度自查判定）
    let subScores = null;
    if (idx.key === 'harmony' && answered.length > 0) {
      const w = calcWeightedHarmonyScoreQuick(answered.map((q) => ({ category: q.category, value: answers[q.id] })));
      if (w) { score = w.score; subScores = w.subScores; }
    }
    // 【2026-08-18 P0-2 恢复】空作答（answered=0）不再按 avg=3 兜底出 60 分，
    // 否则未作答的 6 个指数全部 needDeepDive=true，误触发整体版深度自查加载。
    // 现改为：无作答 → score=null / tier=nodata / needDeepDive=false，由调用方引导先完成自查。
    if (answered.length > 0 && score == null) {
      const sum = answered.reduce((s, q) => s + answers[q.id], 0);
      const avg = sum / answered.length;
      score = Math.round(((6 - avg) / 5) * 100);
    }
    const tier = score == null ? 'nodata' : score >= 80 ? 'excellent' : score >= 70 ? 'normal' : 'attention';
    const tierName = score == null ? '未作答' : score >= 80 ? '优质' : score >= 70 ? '正常' : '需关注';
    return {
      key: idx.key, name: idx.name, icon: idx.icon, color: idx.color,
      score, tier, tierName, subScores,
      answered: answered.length, total: qs.length,
      // ≤69 → 引导条件加载该指数详细自查（整体版条件抽题）；无作答不计入
      needDeepDive: score != null && score <= 69,
    };
  });

  const scored = indices.filter((i) => i.score != null);
  const overall = scored.length > 0 ? Math.round(scored.reduce((s, i) => s + i.score, 0) / scored.length) : null;
  const needDeepDive = indices.filter((i) => i.needDeepDive);

  // 动态计算整体版条件加载题数（与 drawCompleteSurvey 同规则：≤2个指数每组2题，≥3个每组1题）
  let deepDiveTip = '六大指数均在正常以上，可暂不进行整体版深度自查。';
  if (scored.length === 0) {
    // 空作答：不引导整体版（P0-2 恢复），提示先完成自查
    deepDiveTip = '暂无可用的作答数据，请先完成快速版自查，再为您生成深度自查建议。';
  } else if (needDeepDive.length > 0) {
    let estCount = 0;
    try {
      const { drawCompleteSurvey } = require('./tanwei-complete-questionnaire.js');
      estCount = drawCompleteSurvey(needDeepDive.map((i) => i.key)).length;
    } catch (e) { estCount = 0; }
    deepDiveTip = '有 ' + needDeepDive.length + ' 个指数需关注（≤69分）。快速版仅反映整体倾向，无法定位具体短板；建议进行整体版深度自查，系统将只加载需关注指数对应的题目（本次约 ' + estCount + ' 题），减少重复答题。';
  }

  return {
    indices, overall,
    needDeepDive,
    needDeepDiveCount: needDeepDive.length,
    // 条件加载整体版建议文案（题数为动态计算）
    deepDiveTip,
  };
}

// ===== 详细自查映射（指数 → 专项，对应xlsx使用说明）=====
const QUICK_DEEP_DIVE_MAP = {
  harmony:   { name: '身心和谐', surveys: ['自我认同', '家庭关系', '人际沟通'] },
  vitality:  { name: '活力指数', surveys: ['睡眠', '呼吸', '温度', '气血'] },
  growth:    { name: '自我成长', surveys: ['情绪', '生活方式'] },
  abundance: { name: '生活丰盈度', surveys: ['运动与营养', '血脂'] },
  insight:   { name: '洞察判断力', surveys: ['循环与三高'] },
  influence: { name: '社会影响力', surveys: ['免疫', '毒素'] },
};



/* ===== FHES三套理论维度标注 · V3.9.124 ===== */
/* 体系一 气形神场时空：气·形·神（内在本体）+ 场·时·空（外部环境）
 * 体系二 觉体行社环：觉(感官体验)·体(生理机能)·行(能量管理)·社(身心投射)·环(身心平衡)
 * 体系三 眼耳鼻舌身意：眼·耳·鼻·舌·身·意
 * 权威对偶：觉⇔眼根、体⇔耳根、行⇔身根、社⇔鼻根、环⇔舌根+意根
 * 定位键：题 id（如 "KQ01"）；条目数：57
 * 生成：17-产品更新方案/_label_engine.js（题库变更后重跑注入脚本即可，勿手改）
 * 依据：《FHES三套理论关系对照表_命名更新版》《FHES体系白皮书》
 */
const DIM_TAGS_V39124 = {
  "KQ01": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ02": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ03": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ04": { jtx: ["社","环"], qts: ["神","场","空"], lg: ["鼻","意"] },
  "KQ05": { jtx: ["社","环"], qts: ["神","场","时"], lg: ["鼻","舌"] },
  "KQ06": { jtx: ["社","环"], qts: ["神","场"], lg: ["鼻","意"] },
  "KQ07": { jtx: ["社","环"], qts: ["神","场"], lg: ["鼻","意"] },
  "KQ08": { jtx: ["社","环"], qts: ["神","场"], lg: ["鼻","意"] },
  "KQ09": { jtx: ["社","环"], qts: ["神","场"], lg: ["鼻","意"] },
  "KQ10": { jtx: ["觉","社","环"], qts: ["神","场","时"], lg: ["眼","鼻","舌"] },
  "KQ11": { jtx: ["体","行"], qts: ["气","形"], lg: ["耳","身"] },
  "KQ12": { jtx: ["体","行"], qts: ["气","形"], lg: ["耳","身"] },
  "KQ13": { jtx: ["体","行"], qts: ["气","形"], lg: ["耳","身"] },
  "KQ14": { jtx: ["体","行"], qts: ["气","形"], lg: ["耳","身"] },
  "KQ15": { jtx: ["体","行"], qts: ["气","形"], lg: ["耳","身"] },
  "KQ16": { jtx: ["体","行"], qts: ["气","形"], lg: ["耳","身"] },
  "KQ17": { jtx: ["体","环"], qts: ["气","形","神"], lg: ["耳","意"] },
  "KQ18": { jtx: ["体","行","环"], qts: ["气","形","神"], lg: ["耳","身","意"] },
  "KQ19": { jtx: ["体","行"], qts: ["气","形"], lg: ["耳","身"] },
  "KQ20": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ21": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ22": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ23": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ24": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ25": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ26": { jtx: ["觉","体","环"], qts: ["气","神","时"], lg: ["眼","耳","意"] },
  "KQ27": { jtx: ["觉","体","环"], qts: ["气","神","时"], lg: ["眼","耳","意"] },
  "KQ28": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ29": { jtx: ["觉","体","环"], qts: ["气","神","时"], lg: ["眼","耳","意","舌"] },
  "KQ30": { jtx: ["行"], qts: ["场","时"], lg: ["身"] },
  "KQ31": { jtx: ["行"], qts: ["场","时"], lg: ["身"] },
  "KQ32": { jtx: ["行"], qts: ["场","时"], lg: ["身"] },
  "KQ33": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
  "KQ34": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
  "KQ35": { jtx: ["行"], qts: ["神","场","时"], lg: ["身"] },
  "KQ36": { jtx: ["行"], qts: ["场","时"], lg: ["身"] },
  "KQ37": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
  "KQ38": { jtx: ["行"], qts: ["场","时"], lg: ["身"] },
  "KQ39": { jtx: ["觉","行"], qts: ["场","时"], lg: ["眼","身"] },
  "KQ40": { jtx: ["觉","行"], qts: ["神","场","时"], lg: ["眼","身"] },
  "KQ41": { jtx: ["觉","社"], qts: ["神","场"], lg: ["眼","鼻"] },
  "KQ42": { jtx: ["觉","行"], qts: ["神","场","时"], lg: ["眼","身"] },
  "KQ43": { jtx: ["觉","社"], qts: ["神","场"], lg: ["眼","鼻"] },
  "KQ44": { jtx: ["觉","社"], qts: ["神","场"], lg: ["眼","鼻"] },
  "KQ45": { jtx: ["觉","社"], qts: ["神","场"], lg: ["眼","鼻"] },
  "KQ46": { jtx: ["觉","行"], qts: ["神","场","时"], lg: ["眼","身"] },
  "KQ47": { jtx: ["觉","体","环"], qts: ["气","神"], lg: ["眼","耳","意"] },
  "KQ48": { jtx: ["觉","行"], qts: ["神","场","时"], lg: ["眼","身"] },
  "KQ49": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
  "KQ50": { jtx: ["行","社"], qts: ["神","场","时"], lg: ["身","鼻"] },
  "KQ51": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
  "KQ52": { jtx: ["社"], qts: ["场"], lg: ["鼻"] },
  "KQ53": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
  "KQ54": { jtx: ["行","社"], qts: ["气","场"], lg: ["身","鼻"] },
  "KQ55": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
  "KQ56": { jtx: ["社"], qts: ["场"], lg: ["鼻"] },
  "KQ57": { jtx: ["行","社"], qts: ["场","时"], lg: ["身","鼻"] },
};
/* ===== /FHES三套理论维度标注 ===== */

module.exports = {
  DIM_TAGS_V39124,
  TANWEI_QUICK_INDICES,
  TANWEI_QUICK_QUESTIONS,
  TANWEI_QUICK_TOTAL,
  TANWEI_QUICK_KARMA_IDS,
  TANWEI_QUICK_SCALE_OPTIONS,
  QUICK_DEEP_DIVE_MAP,
  drawQuickSurvey,
  calcQuickResult,
};
