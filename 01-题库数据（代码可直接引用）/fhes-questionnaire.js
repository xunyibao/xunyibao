// data/fhes-questionnaire.js
// ============================================================
// FHES 19项健康异常特征快测问卷（小程序端）
// 每项 6 题 · 1-5 分制 · 总分 6-30 → 正常/轻度/中度/重度
// 题目源自《19项健康异常特征前置调查表 V1.1》核心调研题的精简提炼
// 评分范式与「第18项·季节敏感」(SQ1-SQ6) 完全一致
// ============================================================

// ============================================================
// 19项并发关系矩阵（COMORBID_MATRIX）— V2.2 补全
// 数据来源：前置调查表 V1.1「模块四：联动影响调研」19表实测联动题
//          + 《FHES19项生活体感信号自查_评分体系_V2.0》3.2 并发矩阵
//          + 交叉体感主从归属表 V1.3 + 顾问现场问询清单 106 问
// 方向语义（direction）：
//   out  = 本项异常 → 引发/加重目标项（如 睡眠不佳→疼痛阈值下降）
//   in   = 本项异常 ← 常由目标项引发/加重（如 免疫低下←熬夜）
//   both = 双向恶性循环（如 疼痛↔睡眠）
// 强度（strength）：high=强关联(高并发/明确因果) / medium=中关联 / low=弱关联(伴随)
// ============================================================

const COMORBID_MATRIX = {
  // ---- 01-13 核心异常特征 ----
  sleep: {
    name: '睡眠异常',
    links: [
      { target: 'pain',    direction: 'out',  strength: 'high',   reason: '睡眠不佳→疼痛阈值下降、原有疼痛加重', chain: '失眠→疼痛加重→更睡不着' },
      { target: 'emotion', direction: 'out',  strength: 'high',   reason: '睡眠不佳→烦躁、易怒、焦虑或情绪崩溃', chain: '睡不好→情绪烦躁→入睡更难' },
      { target: 'respiration', direction: 'out', strength: 'medium', reason: '睡眠不佳→呼吸变浅变快、胸闷气短', chain: '失眠→呼吸变浅→胸闷' },
      { target: 'energy',  direction: 'out',  strength: 'high',   reason: '睡眠不足消耗精力→白天精力透支', chain: '熬夜→精力透支→晨起无力' },
      { target: 'cognition', direction: 'out', strength: 'medium', reason: '睡眠差→脑雾、注意力下降', chain: '睡眠不足→认知模糊→效率下降' },
      { target: 'immunity', direction: 'out', strength: 'medium', reason: '熬夜/睡眠不足→免疫防御下降', chain: '睡眠差→免疫低下→易生病' },
      { target: 'addiction', direction: 'out', strength: 'medium', reason: '失眠→依赖酒精/安眠/屏幕助眠', chain: '入睡困难→靠酒精→依赖加深' },
      { target: 'seasonal', direction: 'out', strength: 'medium', reason: '换季/温度变化→入睡与觉醒节律紊乱', chain: '季节变化→作息紊乱→睡眠质量下降' },
    ],
  },
  emotion: {
    name: '情绪波动',
    links: [
      { target: 'sleep', direction: 'out',  strength: 'high',   reason: '情绪波动→入睡困难、夜醒增多、多梦噩梦', chain: '焦虑→失眠→更焦虑' },
      { target: 'pain',  direction: 'out',  strength: 'high',   reason: '情绪波动→疼痛感受放大、原有疼痛加重', chain: '情绪→肌肉紧张→疼痛→情绪更差' },
      { target: 'respiration', direction: 'out', strength: 'medium', reason: '情绪波动→呼吸变浅变快、胸闷、频繁叹气', chain: '焦虑→过度通气→胸闷' },
      { target: 'digestion', direction: 'out', strength: 'medium', reason: '情绪应激→胃部不适、腹胀、食欲改变', chain: '焦虑→消化不适→营养吸收差' },
      { target: 'social', direction: 'out', strength: 'medium', reason: '情绪低落→回避社交、自我封闭', chain: '低落→回避→孤独→更低落' },
      { target: 'diet',   direction: 'out',  strength: 'medium', reason: '情绪性进食→偏嗜甜食/重口味', chain: '压力→情绪进食→体重上升' },
      { target: 'addiction', direction: 'out', strength: 'medium', reason: '借烟酒/刷手机/游戏缓解情绪', chain: '情绪低落→成瘾行为→短暂缓解后更焦虑' },
      { target: 'motivation', direction: 'out', strength: 'medium', reason: '情绪低落→动力缺失、拖延', chain: '情绪差→不想动→任务积压→更焦虑' },
      { target: 'meaning', direction: 'out', strength: 'medium', reason: '持续低落→意义感流失、麻木', chain: '情绪低落→生活无意义感' },
      { target: 'immunity', direction: 'out', strength: 'low',  reason: '长期情绪压力→免疫调节下降', chain: '情绪耗竭→免疫低下' },
    ],
  },
  energy: {
    name: '精力透支',
    links: [
      { target: 'sleep', direction: 'both', strength: 'high',   reason: '精力透支与睡眠不足互为因果（晨起无力→睡眠主表）', chain: '透支→睡不好→更透支' },
      { target: 'cognition', direction: 'out', strength: 'high',   reason: '脑力透支→脑雾、专注力下降', chain: '精力透支→认知模糊→效率下降' },
      { target: 'motivation', direction: 'out', strength: 'medium', reason: '精力不足→拖延、行动迟缓', chain: '累→不想动→拖延加重' },
      { target: 'exercise', direction: 'out', strength: 'medium', reason: '精力不足→运动减少→体能下降', chain: '累→不运动→更累' },
      { target: 'social', direction: 'out', strength: 'low',  reason: '精力耗尽→无力社交、回避', chain: '透支→回避社交→关系疏远' },
      { target: 'immunity', direction: 'out', strength: 'medium', reason: '精力透支→免疫消耗', chain: '透支→一累就病' },
      { target: 'emotion', direction: 'out', strength: 'medium', reason: '长期疲惫→烦躁、情绪低落', chain: '透支→易怒→情绪波动' },
      { target: 'meaning', direction: 'out', strength: 'low',  reason: '持续透支→意义感磨损', chain: '透支→麻木→意义感下降' },
    ],
  },
  digestion: {
    name: '消化不适',
    links: [
      { target: 'sleep', direction: 'out',  strength: 'high',   reason: '腹胀/反酸/腹痛→影响入睡、夜间惊醒', chain: '睡前腹胀→入睡难→次日更疲惫' },
      { target: 'energy', direction: 'out', strength: 'medium', reason: '消化不适→营养吸收差→精力下降', chain: '消化差→吸收差→精力透支' },
      { target: 'metabolism', direction: 'out', strength: 'medium', reason: '消化吸收异常→代谢紊乱', chain: '消化差→代谢异常→体重波动' },
      { target: 'skin', direction: 'out', strength: 'low',  reason: '肠道屏障受损→皮肤暗沉、痤疮', chain: '肠漏→皮肤问题' },
      { target: 'emotion', direction: 'out', strength: 'medium', reason: '慢性消化不适→焦虑、烦躁', chain: '肠胃不适→情绪低落' },
      { target: 'diet', direction: 'in', strength: 'high',   reason: '饮食偏嗜→加重消化负担', chain: '偏嗜→消化不适加重' },
      { target: 'stress', direction: 'in', strength: 'high', reason: '工作压力→应激性消化不适', chain: '压力→胃痉挛→消化不适' },
      { target: 'immunity', direction: 'out', strength: 'low',  reason: '肠道免疫屏障下降', chain: '消化差→免疫低下' },
    ],
  },
  pain: {
    name: '疼痛不适',
    links: [
      { target: 'sleep', direction: 'both', strength: 'high',   reason: '疼痛→入睡困难/夜醒；睡不好→疼痛阈值下降', chain: '慢性疼痛→失眠→疼痛加重' },
      { target: 'emotion', direction: 'both', strength: 'high',   reason: '疼痛→烦躁焦虑；情绪→疼痛感受放大', chain: '疼痛→焦虑→疼痛阈值下降' },
      { target: 'respiration', direction: 'out', strength: 'medium', reason: '疼痛发作→不敢深呼吸、呼吸变浅', chain: '疼痛→屏息→胸闷' },
      { target: 'exercise', direction: 'out', strength: 'medium', reason: '疼痛→运动回避→体能下降', chain: '疼痛→不运动→僵硬→更痛' },
      { target: 'energy', direction: 'out', strength: 'low',  reason: '慢性疼痛消耗精力', chain: '疼痛→疲惫→精力透支' },
      { target: 'seasonal', direction: 'in', strength: 'medium', reason: '换季/寒冷→关节肌肉酸痛加重', chain: '气温骤降→关节痛加重' },
      { target: 'stress', direction: 'in', strength: 'medium', reason: '压力→肌肉紧张→疼痛加重', chain: '压力→颈肩紧绷→头痛' },
      { target: 'digestion', direction: 'out', strength: 'low',  reason: '止痛依赖→胃肠道负担', chain: '长期用相关方案→胃部不适' },
    ],
  },
  respiration: {
    name: '呼吸异常',
    links: [
      { target: 'sleep', direction: 'both', strength: 'high',   reason: '呼吸异常→憋醒/睡眠浅；睡不好→呼吸更浅', chain: '打鼾→憋醒→睡眠碎片化' },
      { target: 'emotion', direction: 'both', strength: 'medium', reason: '胸闷→焦虑恐惧；情绪→呼吸变浅', chain: '胸闷→濒死感→焦虑→更喘' },
      { target: 'pain', direction: 'out', strength: 'medium', reason: '呼吸模式异常→肌肉紧张→诱发头痛/颈肩痛', chain: '胸式呼吸→肩颈紧张→疼痛' },
      { target: 'energy', direction: 'out', strength: 'medium', reason: '呼吸不畅→供氧不足→精力下降', chain: '缺氧→乏力→精力透支' },
      { target: 'seasonal', direction: 'in', strength: 'medium', reason: '换季过敏/鼻炎→鼻塞、呼吸道敏感', chain: '花粉季→鼻炎→夜间呼吸不畅' },
      { target: 'environment', direction: 'in', strength: 'medium', reason: '空气质量差/装修污染→呼吸道刺激', chain: '环境差→咳嗽→呼吸不适' },
      { target: 'immunity', direction: 'out', strength: 'low',  reason: '呼吸道屏障下降→易感染', chain: '呼吸弱→易感冒' },
    ],
  },
  skin: {
    name: '皮肤问题',
    links: [
      { target: 'emotion', direction: 'both', strength: 'medium', reason: '皮肤问题→自卑焦虑；压力→皮肤敏感', chain: '痤疮→自卑→焦虑→痘痘更多' },
      { target: 'sleep', direction: 'out', strength: 'medium', reason: '瘙痒→入睡困难、夜间痒醒', chain: '瘙痒→失眠→皮肤恢复差' },
      { target: 'social', direction: 'out', strength: 'medium', reason: '外观困扰→回避社交', chain: '皮肤问题→不敢见人→社交回避' },
      { target: 'diet', direction: 'in', strength: 'medium', reason: '高糖/辛辣/乳制品→痤疮、敏感', chain: '甜食→痘痘→皮肤屏障受损' },
      { target: 'seasonal', direction: 'in', strength: 'medium', reason: '换季→干燥、瘙痒、起疹', chain: '秋冬→干痒→皮肤屏障弱' },
      { target: 'environment', direction: 'in', strength: 'medium', reason: '空气质量/化学物质→皮肤敏感', chain: '污染→泛红→敏感肌' },
      { target: 'digestion', direction: 'in', strength: 'low',  reason: '肠道健康→皮肤状态（肠皮轴）', chain: '消化差→皮肤暗沉' },
      { target: 'immunity', direction: 'in', strength: 'low',  reason: '免疫波动→湿疹、荨麻疹', chain: '免疫紊乱→过敏疹' },
    ],
  },
  metabolism: {
    name: '代谢异常',
    links: [
      { target: 'emotion', direction: 'out', strength: 'medium', reason: '代谢担忧→焦虑；激素波动→情绪', chain: '指标异常→担忧→焦虑' },
      { target: 'energy', direction: 'out', strength: 'medium', reason: '血糖波动→餐后困倦、乏力', chain: '糖代谢差→餐后嗜睡' },
      { target: 'sleep', direction: 'out', strength: 'low',  reason: '代谢异常→睡眠呼吸问题', chain: '代谢综合征→打鼾→睡眠差' },
      { target: 'diet', direction: 'in', strength: 'high',   reason: '饮食偏嗜→体重/血糖/血脂异常', chain: '高糖饮食→胰岛素抵抗→代谢异常' },
      { target: 'exercise', direction: 'in', strength: 'high', reason: '运动不足→代谢变慢、体重增加', chain: '久坐→代谢变慢→体重↑' },
      { target: 'digestion', direction: 'in', strength: 'medium', reason: '消化吸收异常→代谢紊乱', chain: '吸收差→营养失衡→代谢异常' },
      { target: 'seasonal', direction: 'in', strength: 'low',  reason: '换季代谢率波动', chain: '冬季代谢慢→体重上升' },
    ],
  },
  immunity: {
    name: '免疫低下',
    links: [
      { target: 'energy', direction: 'out', strength: 'medium', reason: '反复生病→精力消耗', chain: '免疫低→一累就病→更累' },
      { target: 'skin', direction: 'out', strength: 'medium', reason: '免疫低→皮肤反复感染/疱疹', chain: '免疫低→口疮/疱疹反复' },
      { target: 'digestion', direction: 'out', strength: 'low',  reason: '肠道免疫下降', chain: '免疫低→肠道敏感' },
      { target: 'sleep', direction: 'in', strength: 'high',   reason: '熬夜/睡眠不足→免疫防御下降', chain: '熬夜→NK细胞↓→易感冒' },
      { target: 'stress', direction: 'in', strength: 'high', reason: '压力大→皮质醇→免疫抑制', chain: '高压→免疫低→生病' },
      { target: 'exercise', direction: 'in', strength: 'medium', reason: '缺乏运动→免疫调节差', chain: '久坐→免疫低' },
      { target: 'diet', direction: 'in', strength: 'medium', reason: '营养不均→免疫原料不足', chain: '偏食→微量元素缺→免疫低' },
      { target: 'emotion', direction: 'in', strength: 'low',  reason: '情绪耗竭→免疫波动', chain: '情绪差→免疫低' },
    ],
  },
  cognition: {
    name: '认知模糊',
    links: [
      { target: 'emotion', direction: 'both', strength: 'medium', reason: '脑雾→自我怀疑焦虑；焦虑→注意力更差', chain: '脑雾→挫败→焦虑→脑雾加重' },
      { target: 'social', direction: 'out', strength: 'medium', reason: '认知下降→回避沟通、复杂任务', chain: '脑子转不动→回避社交' },
      { target: 'stress', direction: 'both', strength: 'medium', reason: '效率下降→工作压力；高压→脑雾', chain: '脑雾→效率低→压力→脑雾' },
      { target: 'sleep', direction: 'in', strength: 'high',   reason: '睡眠不足→脑雾、记忆下降', chain: '失眠→记忆差→脑雾' },
      { target: 'energy', direction: 'in', strength: 'medium', reason: '精力透支→脑力不足', chain: '透支→脑雾' },
      { target: 'meaning', direction: 'out', strength: 'low',  reason: '长期脑雾→意义感流失', chain: '脑雾→麻木→无意义感' },
    ],
  },
  social: {
    name: '社交回避',
    links: [
      { target: 'emotion', direction: 'both', strength: 'medium', reason: '回避→孤独空虚；情绪低落→更回避', chain: '回避→孤独→低落→更封闭' },
      { target: 'meaning', direction: 'out', strength: 'medium', reason: '关系疏离→意义感流失', chain: '回避→孤独→生活无意义' },
      { target: 'motivation', direction: 'out', strength: 'medium', reason: '社交断裂→外部动力缺失', chain: '回避→失去激励→动力下降' },
      { target: 'stress', direction: 'in', strength: 'medium', reason: '工作压力→无力社交', chain: '高压→下班只想独处' },
      { target: 'skin', direction: 'in', strength: 'low',  reason: '外观困扰→回避社交', chain: '皮肤问题→不敢社交' },
      { target: 'cognition', direction: 'in', strength: 'medium', reason: '认知下降→回避沟通', chain: '脑雾→怕说错→回避' },
    ],
  },
  motivation: {
    name: '动力缺失',
    links: [
      { target: 'emotion', direction: 'both', strength: 'high',   reason: '拖延→自责焦虑；情绪低落→更没动力', chain: '拖延→自责→更拖延' },
      { target: 'meaning', direction: 'both', strength: 'high',   reason: '没动力→生活停滞→意义感流失；无意义→更没劲', chain: '没动力→停滞→无意义→更没劲' },
      { target: 'social', direction: 'out', strength: 'medium', reason: '动力不足→回避社交、关系疏远', chain: '没劲→不社交→关系变淡' },
      { target: 'exercise', direction: 'out', strength: 'medium', reason: '动力不足→运动减少', chain: '没劲→不动→体能下降' },
      { target: 'energy', direction: 'in', strength: 'high',   reason: '精力透支→无力行动', chain: '透支→不想动→拖延' },
      { target: 'stress', direction: 'in', strength: 'medium', reason: '高压倦怠→动力耗尽', chain: '倦怠→躺平→压力更大' },
      { target: 'sleep', direction: 'in', strength: 'medium', reason: '睡眠差→行动力下降', chain: '睡不好→没精神→拖延' },
    ],
  },
  meaning: {
    name: '意义感缺失',
    links: [
      { target: 'motivation', direction: 'both', strength: 'high', reason: '无意义→行动瘫痪；停滞→意义感更低', chain: '无意义→什么都不想做→更空虚' },
      { target: 'emotion', direction: 'both', strength: 'high',   reason: '意义缺失→低落麻木；情绪差→意义感流失', chain: '无意义→低落→绝望感' },
      { target: 'social', direction: 'both', strength: 'medium', reason: '意义缺失→疏离；孤独→意义感下降', chain: '无意义→独处→更孤独' },
      { target: 'stress', direction: 'in', strength: 'medium', reason: '长期高压/倦怠→意义磨损', chain: '过劳→机器感→无意义' },
      { target: 'energy', direction: 'in', strength: 'low',  reason: '持续透支→麻木', chain: '透支→麻木→无意义' },
    ],
  },
  // ---- 14-19 补充观察特征 ----
  diet: {
    name: '饮食偏嗜',
    links: [
      { target: 'digestion', direction: 'both', strength: 'high', reason: '偏嗜→消化负担；肠胃不适→更挑食', chain: '重口味→胃负担→消化不适' },
      { target: 'metabolism', direction: 'out', strength: 'high', reason: '高糖/高脂→体重、血糖、血脂异常', chain: '甜食→胰岛素抵抗→代谢异常' },
      { target: 'energy', direction: 'out', strength: 'medium', reason: '餐后困倦→精力波动', chain: '高糖餐→血糖骤升骤降→犯困' },
      { target: 'emotion', direction: 'both', strength: 'medium', reason: '情绪性进食；血糖波动→情绪波动', chain: '压力→暴食→血糖过山车→情绪差' },
      { target: 'skin', direction: 'out', strength: 'medium', reason: '高糖/辛辣/乳制品→痤疮、敏感', chain: '甜食→痘痘→皮肤屏障受损' },
      { target: 'sleep', direction: 'out', strength: 'medium', reason: '夜间进食/睡前加餐→影响睡眠', chain: '夜宵→胃负担→入睡难' },
      { target: 'addiction', direction: 'both', strength: 'low',  reason: '食物成瘾与其他成瘾行为共存', chain: '糖瘾→烟酒依赖倾向' },
    ],
  },
  addiction: {
    name: '成瘾倾向',
    links: [
      { target: 'sleep', direction: 'both', strength: 'high',   reason: '刷屏/饮酒→熬夜失眠；失眠→更依赖', chain: '睡前刷手机→熬夜→白天困→依赖咖啡' },
      { target: 'emotion', direction: 'both', strength: 'high',   reason: '成瘾→短暂缓解后更焦虑；情绪差→借瘾逃避', chain: '压力→喝酒→更焦虑→更想喝' },
      { target: 'energy', direction: 'out', strength: 'medium', reason: '依赖物质→精力透支', chain: '咖啡依赖→透支→更累' },
      { target: 'stress', direction: 'in', strength: 'high', reason: '工作压力→成瘾行为', chain: '高压→刷手机/喝酒解压' },
      { target: 'social', direction: 'out', strength: 'medium', reason: '成瘾→社交圈窄化、应酬依赖', chain: '游戏成瘾→脱离现实社交' },
      { target: 'diet', direction: 'out', strength: 'low',  reason: '成瘾行为与饮食偏嗜常伴生', chain: '烟酒+高糖=成瘾共病' },
    ],
  },
  environment: {
    name: '环境适应',
    links: [
      { target: 'respiration', direction: 'out', strength: 'medium', reason: '空气质量/装修→呼吸道刺激', chain: '污染环境→咳嗽→呼吸不适' },
      { target: 'skin', direction: 'out', strength: 'medium', reason: '环境敏感→皮肤过敏', chain: '过敏原→皮疹→瘙痒' },
      { target: 'sleep', direction: 'out', strength: 'medium', reason: '环境不适→入睡难、睡眠浅', chain: '噪音/光污染→失眠' },
      { target: 'emotion', direction: 'out', strength: 'medium', reason: '长期环境不适→烦躁焦虑', chain: '环境压抑→情绪差' },
      { target: 'seasonal', direction: 'both', strength: 'medium', reason: '环境适应与季节敏感互相影响', chain: '环境差+换季→敏感叠加' },
      { target: 'energy', direction: 'out', strength: 'low',  reason: '环境消耗→精力下降', chain: '久待不适环境→疲惫' },
    ],
  },
  stress: {
    name: '工作压力',
    links: [
      { target: 'sleep', direction: 'out', strength: 'high',   reason: '压力→失眠、夜醒', chain: '工作焦虑→失眠→次日状态差' },
      { target: 'emotion', direction: 'out', strength: 'high',   reason: '压力→焦虑、易怒、压抑', chain: '高压→易怒→迁怒家人' },
      { target: 'energy', direction: 'out', strength: 'high',   reason: '压力→精力透支、疲惫', chain: '过劳→透支→效率低→更忙' },
      { target: 'addiction', direction: 'out', strength: 'high', reason: '压力→借酒/刷手机/吸烟', chain: '高压→酒精→依赖' },
      { target: 'digestion', direction: 'out', strength: 'medium', reason: '压力→应激性胃部不适', chain: '压力→胃痉挛→消化不适' },
      { target: 'cognition', direction: 'out', strength: 'medium', reason: '压力→脑雾、注意力差', chain: '高压→脑雾→效率低' },
      { target: 'meaning', direction: 'out', strength: 'medium', reason: '高压倦怠→意义感磨损', chain: '过劳→倦怠→无意义' },
      { target: 'motivation', direction: 'out', strength: 'medium', reason: '倦怠→动力缺失', chain: '倦怠→躺平→更焦虑' },
      { target: 'social', direction: 'out', strength: 'medium', reason: '压力→无力社交、把情绪带回家', chain: '高压→回避社交→关系紧张' },
    ],
  },
  seasonal: {
    name: '季节敏感',
    links: [
      { target: 'emotion', direction: 'both', strength: 'medium', reason: '换季→情绪低落；秋冬→季节性情绪障碍', chain: '秋冬日照少→低落→动力下降' },
      { target: 'sleep', direction: 'out', strength: 'medium', reason: '季节变化→入睡觉醒节律改变', chain: '换季→作息紊乱→睡眠差' },
      { target: 'respiration', direction: 'out', strength: 'medium', reason: '换季过敏/鼻炎→呼吸道敏感', chain: '花粉季→鼻炎→夜喘' },
      { target: 'skin', direction: 'out', strength: 'medium', reason: '换季→干燥、瘙痒、起疹', chain: '秋冬→干痒→皮肤屏障弱' },
      { target: 'pain', direction: 'out', strength: 'medium', reason: '寒冷→关节肌肉酸痛', chain: '气温降→关节痛→影响睡眠' },
      { target: 'environment', direction: 'both', strength: 'medium', reason: '环境适应与季节敏感互相影响', chain: '环境差+换季→敏感叠加' },
      { target: 'energy', direction: 'out', strength: 'low',  reason: '换季→精力波动', chain: '换季→困倦→精力下降' },
    ],
  },
  exercise: {
    name: '运动不足',
    links: [
      { target: 'metabolism', direction: 'both', strength: 'high', reason: '不运动→代谢变慢、体重增加；代谢差→更没劲', chain: '久坐→代谢慢→体重↑→更不想动' },
      { target: 'energy', direction: 'both', strength: 'medium', reason: '不运动→精力差；透支→不想动', chain: '不动→精力差→更不动' },
      { target: 'sleep', direction: 'out', strength: 'medium', reason: '缺乏运动→入睡难、睡眠浅', chain: '不运动→身体不困→失眠' },
      { target: 'pain', direction: 'both', strength: 'medium', reason: '久坐→僵硬酸痛；疼痛→不敢动', chain: '久坐→腰背痛→更不动→更僵' },
      { target: 'immunity', direction: 'out', strength: 'medium', reason: '缺乏运动→免疫调节差', chain: '不动→免疫低→易病' },
      { target: 'emotion', direction: 'out', strength: 'medium', reason: '缺乏运动→情绪低落', chain: '不动→内啡肽↓→情绪差' },
      { target: 'stress', direction: 'in', strength: 'medium', reason: '工作忙→无暇运动', chain: '忙→不运动→压力累积' },
      { target: 'motivation', direction: 'in', strength: 'medium', reason: '动力不足→不想动', chain: '没劲→不动→更没劲' },
    ],
  },
};

// 由异常项列表推导「建议补充自查的并发项」
// 输入：abnormalIds = 已确认异常的特征id数组（如快测结果中 severity!==normal 的项）
//       excludeIds = 可选，已测过且无需再提醒的特征id数组（如已测结果为 normal 的项）
// 返回：[{ featureId, name, icon, color, category, direction, strength, reason, chain, score: 关联强度分 }]
// 用途：完成某项测试后，提醒客户可能并发的其他项目，引导补充自查
function calcComorbidSuggestions(abnormalIds, excludeIds) {
  const suggestions = [];
  const seen = {};
  (abnormalIds || []).forEach((fid) => {
    const row = COMORBID_MATRIX[fid];
    if (!row) return;
    row.links.forEach((link) => {
      if (abnormalIds.includes(link.target)) return; // 目标项已测出异常，无需提醒
      if ((excludeIds || []).includes(link.target)) return; // 目标项已测过且正常，无需提醒
      if (seen[link.target]) return; // 已提醒过
      const feature = FHES_QUESTIONS.find((f) => f.id === link.target);
      if (!feature) return;
      seen[link.target] = true;
      const strengthScore = link.strength === 'high' ? 3 : link.strength === 'medium' ? 2 : 1;
      suggestions.push({
        featureId: feature.id,
        name: feature.name,
        icon: feature.icon,
        color: feature.color,
        category: feature.category,
        direction: link.direction,
        strength: link.strength,
        reason: link.reason,
        chain: link.chain,
        score: strengthScore,
      });
    });
  });
  return suggestions.sort((a, b) => b.score - a.score);
}

// 通用 1-5 分制选项
const SCALE_OPTIONS = [
  { value: 1, label: '从来没有', score: 1 },
  { value: 2, label: '偶尔（每月几次）', score: 2 },
  { value: 3, label: '有时（每周1-2次）', score: 3 },
  { value: 4, label: '经常（每周3-5次）', score: 4 },
  { value: 5, label: '几乎每天 / 总是', score: 5 },
];

// 严重度映射（总分 6-30）
const SEVERITY_LEVELS = [
  { key: 'normal',  name: '正常',   min: 6,  max: 12, color: '#10B981', desc: '该项无明显异常，保持良好习惯即可。' },
  { key: 'mild',    name: '轻度',   min: 13, max: 18, color: '#3B82F6', desc: '该项存在轻度信号，建议关注并尝试生活方式调整。' },
  { key: 'moderate',name: '中度',   min: 19, max: 24, color: '#F59E0B', desc: '该项需重点关注，建议深入了解并匹配专项健康服务。' },
  { key: 'severe',  name: '重度',   min: 25, max: 30, color: '#EF4444', desc: '该项信号明显，强烈建议深入分析并考虑专业支持。' },
];

// 每题 5 分计：严重程度打分（1-5）
// 部分题目为反向题（分数越高=越健康），以 reverse: true 标记

/**
 * 问卷结构：
 * {
 *   id,           // 异常特征id（与后置表/推荐引擎一致）
 *   name,         // 名称
 *   icon,         // 图标
 *   color,        // 主题色
 *   category,     // 归属：body(身体) / mind(心理) / behavior(行为) / environment(环境)
 *   summary,      // 一句话定义
 *   questions: [  // 6题
 *     { id: 'Q1', text: '...', reverse: false }
 *   ],
 *   suggestions: { // 按严重度给建议（付费报告展示）
 *     mild: '...', moderate: '...', severe: '...'
 *   },
 *   related: []   // 联动项id（交叉关联分析用）
 * }
 */

const FHES_QUESTIONS = [
  {
    id: 'sleep', name: '睡眠异常', icon: '😴', color: '#6366F1', category: 'body',
    summary: '入睡、维持与觉醒质量的整体状况',
    questions: [
      { id: 'SQ1', text: '入睡困难：躺下后需要 30 分钟以上才能睡着', reverse: false },
      { id: 'SQ2', text: '夜间觉醒：半夜醒来且难以再次入睡', reverse: false },
      { id: 'SQ3', text: '睡眠时长不足：平均每晚实际睡眠少于 6 小时', reverse: false },
      { id: 'SQ4', text: '晨起状态差：起床后感觉疲惫、乏力或烦躁', reverse: false },
      { id: 'SQ5', text: '日间受困：白天因困倦影响工作、学习或情绪', reverse: false },
      { id: 'SQ6', text: '多梦或睡眠浅：感觉整夜都在做梦、睡眠不解乏', reverse: false },
    ],
    suggestions: {
      mild: '尝试固定作息时间（含周末），睡前 1 小时远离屏幕，建立"睡前三件套"放松仪式。',
      moderate: '建议进行睡眠卫生全面调整，并记录 1 周睡眠日记（入睡时间/觉醒次数/晨起状态），找出干扰因素。',
      severe: '建议尽快咨询专业医疗机构，排查情绪与呼吸相关因素；记录 1 周睡眠模式，避免依赖助眠类产品。',
    },
    related: ['energy', 'emotion', 'cognition'],
  },
  {
    id: 'emotion', name: '情绪波动', icon: '🌊', color: '#8B5CF6', category: 'mind',
    summary: '情绪稳定性与内在平和度',
    questions: [
      { id: 'EQ1', text: '情绪起伏大：短时间内从平静突然变得烦躁、低落或焦虑', reverse: false },
      { id: 'EQ2', text: '易被激惹：小事就容易生气、不耐烦或与人起冲突', reverse: false },
      { id: 'EQ3', text: '莫名低落：无明显原因地感到情绪低沉或想哭', reverse: false },
      { id: 'EQ4', text: '难以平静：放松不下来，脑子里反复想事情（反刍思维）', reverse: false },
      { id: 'EQ5', text: '情绪恢复慢：一次不愉快之后，需要很久才能缓过来', reverse: false },
      { id: 'EQ6', text: '兴趣减退：对曾经喜欢的事情提不起劲', reverse: false },
    ],
    suggestions: {
      mild: '练习"情绪命名法"：当情绪波动时，先说出情绪的名字（愤怒/委屈/焦虑），命名能降低情绪强度。',
      moderate: '建议建立每日情绪日记（1-10 分打分+触发事件），识别情绪波动规律；尝试正念呼吸（每天 5 分钟）。',
      severe: '建议寻求心理咨询或情绪疏导专业支持；若伴随持续失眠、食欲改变或自伤念头，请务必尽快就医。',
    },
    related: ['sleep', 'stress', 'meaning'],
  },
  {
    id: 'energy', name: '精力透支', icon: '🔋', color: '#F59E0B', category: 'body',
    summary: '精力储备与恢复能力',
    questions: [
      { id: 'EN1', text: '持续性疲劳：即使没做重体力活，也经常感觉累', reverse: false },
      { id: 'EN2', text: '下午低谷：下午时段精力明显下降，需要硬撑或咖啡提神', reverse: false },
      { id: 'EN3', text: '恢复缓慢：休息或周末后，精力仍然恢复不过来', reverse: false },
      { id: 'EN4', text: '脑力透支：思考、专注之后感到异常疲惫', reverse: false },
      { id: 'EN5', text: '强撑运转：靠意志力硬撑完成日常事务，结束后"瘫掉"', reverse: false },
      { id: 'EN6', text: '晨起无力：早上醒来就像没睡过一样，浑身沉重', reverse: false },
    ],
    suggestions: {
      mild: '检查能量支出：识别最耗电的 1-2 个场景，每天安排 20 分钟"精力恢复时间"（散步/闭目/拉伸）。',
      moderate: '建议优化"睡眠-饮食-运动"三支柱：优先保障 7 小时睡眠与规律三餐，尝试微量运动（每天 15 分钟）。',
      severe: '建议关注睡眠、营养与运动三大基础，记录精力变化趋势；若长期无改善，可咨询专业生活方式管理机构。',
    },
    related: ['sleep', 'exercise', 'stress'],
  },
  {
    id: 'digestion', name: '消化不适', icon: '🍽️', color: '#F97316', category: 'body',
    summary: '消化系统功能与饮食吸收状况',
    questions: [
      { id: 'DG1', text: '餐后不适：饭后腹胀、嗳气、反酸或胃部不适', reverse: false },
      { id: 'DG2', text: '排便异常：便秘、腹泻或两者交替', reverse: false },
      { id: 'DG3', text: '食欲变化：食欲明显减退或异常亢进', reverse: false },
      { id: 'DG4', text: '敏感反应：某些食物后明显不适（乳制品/辛辣/油腻等）', reverse: false },
      { id: 'DG5', text: '腹部隐痛：不明原因的腹部胀痛或绞痛', reverse: false },
      { id: 'DG6', text: '压力关联：压力大时消化问题明显加重', reverse: false },
    ],
    suggestions: {
      mild: '规律三餐、细嚼慢咽，晚餐提前到睡前 3 小时，观察并记录"食物-不适表现"关联。',
      moderate: '建议进行饮食结构调整（减少刺激性食物），记录餐后反应与变化趋势。',
      severe: '若不适持续或加重，建议及时咨询专业医疗机构；避免长期自行使用缓解类产品。',
    },
    related: ['diet', 'stress', 'emotion'],
  },
  {
    id: 'pain', name: '疼痛不适', icon: '💢', color: '#DC2626', category: 'body',
    summary: '身体慢性疼痛与肌肉骨骼信号',
    questions: [
      { id: 'PN1', text: '颈肩腰背痛：颈部、肩部、腰部或背部经常酸痛僵硬', reverse: false },
      { id: 'PN2', text: '头痛：经常出现紧张性头痛或偏头痛', reverse: false },
      { id: 'PN3', text: '关节不适：膝、腕、踝等关节酸胀或疼痛', reverse: false },
      { id: 'PN4', text: '久坐加重：长时间坐着或保持一个姿势后疼痛明显', reverse: false },
      { id: 'PN5', text: '疼痛影响：疼痛干扰睡眠、工作或情绪', reverse: false },
      { id: 'PN6', text: '止痛依赖：需要经常依赖止痛相关或贴敷缓解', reverse: false },
    ],
    suggestions: {
      mild: '增加日常拉伸与微运动（每天 15-20 分钟），避免久坐超过 1 小时，注意坐姿与工位调整。',
      moderate: '建议调整工作姿势与工位，尝试拉伸、热敷等温和放松方式，排查久坐与劳损因素。',
      severe: '若疼痛持续加重，或伴肢体麻木、无力等情况，请及时咨询专业医疗机构。',
    },
    related: ['sleep', 'exercise', 'seasonal'],
  },
  {
    id: 'respiration', name: '呼吸异常', icon: '🫁', color: '#06B6D4', category: 'body',
    summary: '呼吸系统功能与通气状况',
    questions: [
      { id: 'RS1', text: '气短胸闷：稍微活动就气喘、胸闷或感觉气不够用', reverse: false },
      { id: 'RS2', text: '夜间呼吸：睡觉时打鼾明显，或有呼吸暂停、憋醒', reverse: false },
      { id: 'RS3', text: '频繁叹气：经常不自觉地深呼吸或叹气', reverse: false },
      { id: 'RS4', text: '鼻塞咽部不适：经常鼻塞、清嗓子或喉咙有痰', reverse: false },
      { id: 'RS5', text: '晨起口干：早晨醒来口干舌燥、咽痛', reverse: false },
      { id: 'RS6', text: '咳嗽：经常干咳或晨起咳痰', reverse: false },
    ],
    suggestions: {
      mild: '练习腹式呼吸（每天 3 次×5 分钟），保持室内通风，注意鼻部清洁。',
      moderate: '若打鼾明显或白天困倦，建议记录夜间呼吸情况，必要时咨询专业医疗机构进行系统排查。',
      severe: '若突发严重胸闷气短，请立即寻求紧急帮助；长期呼吸不适建议尽快咨询专业医疗机构。',
    },
    related: ['sleep', 'seasonal', 'environment'],
  },
  {
    id: 'skin', name: '皮肤问题', icon: '🧴', color: '#EC4899', category: 'body',
    summary: '皮肤状态与屏障健康',
    questions: [
      { id: 'SK1', text: '干燥瘙痒：皮肤经常干燥、发痒或起皮', reverse: false },
      { id: 'SK2', text: '痘痘痤疮：面部或背部反复长痘、粉刺', reverse: false },
      { id: 'SK3', text: '敏感泛红：皮肤容易泛红、刺痛或发热', reverse: false },
      { id: 'SK4', text: '皮疹湿疹：出现不明原因的皮疹、湿疹或荨麻疹', reverse: false },
      { id: 'SK5', text: '肤色暗沉：气色差、皮肤暗沉无光泽', reverse: false },
      { id: 'SK6', text: '脱发加重：近期脱发明显增多或发质变差', reverse: false },
    ],
    suggestions: {
      mild: '简化护肤流程（清洁-保湿-防晒），记录"皮肤-饮食-睡眠"关联，避免过度清洁。',
      moderate: '排查护肤习惯与饮食因素（高糖/辛辣/乳制品），记录变化趋势，必要时咨询专业生活方式管理师。',
      severe: '若皮疹迅速扩散或伴明显不适，请及时咨询专业医疗机构。',
    },
    related: ['diet', 'sleep', 'seasonal'],
  },
  {
    id: 'metabolism', name: '代谢异常', icon: '⚖️', color: '#A855F7', category: 'body',
    summary: '体重、血糖、血脂等代谢指标信号',
    questions: [
      { id: 'MT1', text: '体重波动：近期体重明显增加或下降（3 个月内 ±5kg 以上）', reverse: false },
      { id: 'MT2', text: '腰腹堆积：腰围明显增大，腹部脂肪堆积', reverse: false },
      { id: 'MT3', text: '餐后困倦：饭后特别困，需要小睡或"糖昏迷"', reverse: false },
      { id: 'MT4', text: '口渴尿频：经常口渴、喝水多、上厕所频繁', reverse: false },
      { id: 'MT5', text: '指标偏高：健康检查提示血糖、血脂、尿酸或血压偏高', reverse: false },
      { id: 'MT6', text: '乏力嗜甜：容易疲劳，特别想吃甜食或碳水', reverse: false },
    ],
    suggestions: {
      mild: '优化饮食结构：减少精制糖与精制碳水，增加优质蛋白与膳食纤维，餐后散步 10 分钟。',
      moderate: '建议定期通过健康检查了解血糖、血脂、尿酸等趋势，建立体重管理计划并持续记录。',
      severe: '若多项指标长期偏高，建议及时咨询专业医疗机构进行系统分析，并在专业人员指导下调整饮食与运动。',
    },
    related: ['diet', 'exercise', 'digestion'],
  },
  {
    id: 'immunity', name: '免疫低下', icon: '🛡️', color: '#0EA5E9', category: 'body',
    summary: '抵抗力与免疫防御水平',
    questions: [
      { id: 'IM1', text: '频繁感冒：一年感冒多次，或每次恢复很慢', reverse: false },
      { id: 'IM2', text: '易感染：口腔溃疡、唇疱疹、牙龈炎等小毛病反复', reverse: false },
      { id: 'IM3', text: '伤口难愈：小伤口愈合慢，容易发炎', reverse: false },
      { id: 'IM4', text: '易疲劳生病：过度劳累后必生病（"一累就病"）', reverse: false },
      { id: 'IM5', text: '淋巴结不适：经常感觉淋巴肿大或咽部不适', reverse: false },
      { id: 'IM6', text: '恢复期长：生病之后很久才能恢复到正常状态', reverse: false },
    ],
    suggestions: {
      mild: '保障睡眠（7 小时以上）、均衡营养、适度运动（每周 150 分钟），减少熬夜。',
      moderate: '排查生活方式短板（睡眠/营养/压力），必要时通过健康检查了解身体状态。',
      severe: '若反复出现明显不适、不明原因发热或体重明显下降，请及时咨询专业医疗机构。',
    },
    related: ['sleep', 'stress', 'exercise'],
  },
  {
    id: 'cognition', name: '认知模糊', icon: '🧠', color: '#6366F1', category: 'mind',
    summary: '专注力、记忆力与思维清晰度',
    questions: [
      { id: 'CG1', text: '注意力涣散：做事很难专注，容易走神', reverse: false },
      { id: 'CG2', text: '记忆减退：经常忘记刚发生的事、丢三落四', reverse: false },
      { id: 'CG3', text: '反应变慢：感觉脑子"转得慢"，反应不如从前', reverse: false },
      { id: 'CG4', text: '表达卡顿：经常想不起词，说话或写作不如以前流畅', reverse: false },
      { id: 'CG5', text: '决策困难：做决定时反复纠结、难以决断', reverse: false },
      { id: 'CG6', text: '脑雾感：感觉头脑昏沉、不清晰（"像隔着一层雾"）', reverse: false },
    ],
    suggestions: {
      mild: '进行"单任务训练"：一次只做一件事，配合番茄工作法；保证睡眠与水分摄入。',
      moderate: '排查睡眠质量、压力水平与营养因素（B 族维生素/Omega-3），减少多任务并行。',
      severe: '若注意力与记忆力下降持续加重或明显影响日常生活，建议及时咨询专业医疗机构进行排查。',
    },
    related: ['sleep', 'stress', 'meaning'],
  },
  {
    id: 'social', name: '社交回避', icon: '🚪', color: '#64748B', category: 'behavior',
    summary: '社交参与度与人际连接',
    questions: [
      { id: 'SC1', text: '回避社交：经常拒绝或逃避聚会、应酬等社交场合', reverse: false },
      { id: 'SC2', text: '联系减少：与亲友的联系明显减少，懒得回复消息', reverse: false },
      { id: 'SC3', text: '独处偏好：宁可一个人待着，也不想与人相处', reverse: false },
      { id: 'SC4', text: '社交疲惫：与人相处后感觉特别累（社交耗竭）', reverse: false },
      { id: 'SC5', text: '担心评价：在社交场合担心被评价、怕说错话', reverse: false },
      { id: 'SC6', text: '孤独感：虽然独处，但内心感到孤独、无人理解', reverse: false },
    ],
    suggestions: {
      mild: '设定"小剂量社交"目标：每周主动联系 1 位亲友，从低压力场合（散步/吃饭）开始。',
      moderate: '探索回避背后的原因（焦虑/抑郁/创伤），尝试心理咨询；从小圈子重建安全连接。',
      severe: '若社交回避伴随明显情绪困扰或影响正常生活，建议寻求专业心理支持或情绪疏导服务。',
    },
    related: ['emotion', 'meaning', 'motivation'],
  },
  {
    id: 'motivation', name: '动力缺失', icon: '📉', color: '#78716C', category: 'mind',
    summary: '行动力与目标驱动力',
    questions: [
      { id: 'MV1', text: '拖延加重：明明知道要做，却迟迟无法开始', reverse: false },
      { id: 'MV2', text: '行动迟缓：做事慢、被动，需要别人推着走', reverse: false },
      { id: 'MV3', text: '目标模糊：不清楚自己真正想要什么、往哪使劲', reverse: false },
      { id: 'MV4', text: '成就感缺失：做完事情也没有成就感和满足感', reverse: false },
      { id: 'MV5', text: '回避挑战：面对新任务或变化时本能地退缩', reverse: false },
      { id: 'MV6', text: '"算了"心态：经常用"算了""没意思"结束事情', reverse: false },
    ],
    suggestions: {
      mild: '把大目标拆成 5 分钟能启动的最小动作，用"先做 5 分钟"法则打破拖延惯性。',
      moderate: '梳理"动力卡点"：是目标不清、害怕失败，还是能量不足？对应调整方向或补充精力。',
      severe: '若持续动力不足并伴随情绪低落，建议寻求情绪疏导专业支持；同时关注睡眠与精力恢复。',
    },
    related: ['meaning', 'emotion', 'energy'],
  },
  {
    id: 'meaning', name: '意义感缺失', icon: '🌫️', color: '#6B7280', category: 'mind',
    summary: '生命意义感与价值连接',
    questions: [
      { id: 'MG1', text: '空洞感：感觉生活"没意思""空空的"，不知道为了什么', reverse: false },
      { id: 'MG2', text: '价值怀疑：怀疑自己做的事没有意义、没有价值', reverse: false },
      { id: 'MG3', text: '未来无望：很难对未来产生期待或向往', reverse: false },
      { id: 'MG4', text: '机械运转：像机器一样运转，没有"活着的感觉"', reverse: false },
      { id: 'MG5', text: '比较落差：羡慕别人的人生，觉得自己差很多', reverse: false },
      { id: 'MG6', text: '价值缺失：不知道自己为什么活着、什么最重要', reverse: false },
    ],
    suggestions: {
      mild: '做"意义回顾"：写下生命中 3 个最有意义的时刻，找出共同点——那是你的价值线索。',
      moderate: '进行核心价值观梳理（人生规划专项），从"角色/贡献/关系/成长"四个维度重建意义感。',
      severe: '若意义感持续缺失并伴随情绪低落，建议寻求情绪疏导或心理咨询专业支持。',
    },
    related: ['emotion', 'motivation', 'insight'],
  },
  {
    id: 'diet', name: '饮食偏嗜', icon: '🍬', color: '#FBBF24', category: 'behavior',
    summary: '饮食结构与口味偏好模式',
    questions: [
      { id: 'DT1', text: '嗜甜：经常想吃甜食、含糖饮料，难以控制', reverse: false },
      { id: 'DT2', text: '重口味：偏爱辛辣、高盐、油炸等重口味食物', reverse: false },
      { id: 'DT3', text: '情绪进食：心情不好或压力大时靠吃来缓解', reverse: false },
      { id: 'DT4', text: '偏食挑食：长期只吃特定几类食物，营养结构单一', reverse: false },
      { id: 'DT5', text: '夜间进食：经常睡前或深夜加餐、吃零食', reverse: false },
      { id: 'DT6', text: '饮食不规律：经常不吃早餐或三餐时间混乱', reverse: false },
    ],
    suggestions: {
      mild: '用"替换法"逐步调整：甜食→水果/坚果，重口味→天然香料；先保持每餐有优质蛋白。',
      moderate: '建立饮食记录（连续 3 天），识别触发偏嗜的情绪与场景；优先保证早餐与规律三餐。',
      severe: '若情绪性进食严重影响生活，建议寻求生活方式管理师与心理支持的专业帮助。',
    },
    related: ['digestion', 'emotion', 'metabolism'],
  },
  {
    id: 'addiction', name: '成瘾倾向', icon: '🎮', color: '#EF4444', category: 'behavior',
    summary: '对物质或行为的上瘾依赖',
    questions: [
      { id: 'AD1', text: '屏幕依赖：手机/短视频/游戏时间失控，明知该停却停不下来', reverse: false },
      { id: 'AD2', text: '酒精使用：经常喝酒，或需要喝酒才能放松/入睡', reverse: false },
      { id: 'AD3', text: '烟瘾：吸烟量增加，或戒烟屡次失败', reverse: false },
      { id: 'AD4', text: '物质依赖：依赖咖啡、功能饮料等提神物质', reverse: false },
      { id: 'AD5', text: '戒断反应：停止某行为/物质后出现烦躁、焦虑、不适', reverse: false },
      { id: 'AD6', text: '影响生活：上述依赖已影响睡眠、工作或人际关系', reverse: false },
    ],
    suggestions: {
      mild: '设置"数字宵禁"（睡前 1 小时无屏幕），用替代活动（阅读/运动/冥想）填充依赖时段。',
      moderate: '尝试"21 天替代计划"：用明确的新习惯替换旧依赖，必要时寻求家人监督或戒断支持。',
      severe: '若对酒精等物质依赖明显，建议寻求专业戒断支持；请勿突然自行停用长期使用的物质。',
    },
    related: ['sleep', 'stress', 'emotion'],
  },
  {
    id: 'environment', name: '环境适应', icon: '🌍', color: '#0891B2', category: 'environment',
    summary: '对生活环境的耐受与适应能力',
    questions: [
      { id: 'EV1', text: '环境敏感：对噪音、光线、温度变化特别敏感，易被干扰', reverse: false },
      { id: 'EV2', text: '化学不耐受：对装修气味、清洁剂、香水等化学气味不适', reverse: false },
      { id: 'EV3', text: '环境质量差：居住/办公环境通风差、潮湿或空气不佳', reverse: false },
      { id: 'EV4', text: '作息冲突：工作性质（夜班/倒班/长时间室内）影响身体状态', reverse: false },
      { id: 'EV5', text: '搬迁移居不适：更换居住地后长期难以适应（睡眠/情绪受影响）', reverse: false },
      { id: 'EV6', text: '环境关联：离开某个环境后不适感减轻（如出差反而状态变好）', reverse: false },
    ],
    suggestions: {
      mild: '优化微环境：改善通风、增加绿植、使用遮光窗帘，为自己创造"恢复性角落"。',
      moderate: '排查环境暴露因素（甲醛/霉菌/过敏原），必要时进行居家环境检测与改善。',
      severe: '若环境相关不适明显，建议记录暴露场景并调整居住与办公环境；持续不适可咨询专业机构。',
    },
    related: ['respiration', 'skin', 'seasonal'],
  },
  {
    id: 'stress', name: '工作压力', icon: '💼', color: '#D97706', category: 'environment',
    summary: '工作负荷与压力应对',
    questions: [
      { id: 'ST1', text: '工作负荷过载：任务多到做不完，长期处于赶工状态', reverse: false },
      { id: 'ST2', text: '难以放松：下班后脑子还在想工作，无法真正休息', reverse: false },
      { id: 'ST3', text: '情绪卷入：工作不顺时情绪受影响大，迁怒家人', reverse: false },
      { id: 'ST4', text: '身体应激：压力大时出现头痛、胃部不适、心慌等', reverse: false },
      { id: 'ST5', text: '职业倦怠：对工作失去热情，觉得没意义、没价值', reverse: false },
      { id: 'ST6', text: '边界模糊：工作与生活的边界被打破，随时在线待命', reverse: false },
    ],
    suggestions: {
      mild: '建立"下班仪式"（如换衣/散步 10 分钟）区隔工作与生活，练习番茄工作法管理任务。',
      moderate: '进行压力源盘点：区分"可改变/需接受"，设置工作边界；配合呼吸训练与规律运动。',
      severe: '若持续失眠、焦虑或情绪低落，建议寻求情绪疏导或心理咨询专业支持；必要时与管理者沟通调整工作量。',
    },
    related: ['emotion', 'sleep', 'cognition'],
  },
  {
    id: 'seasonal', name: '季节敏感', icon: '🍂', color: '#84CC16', category: 'environment',
    summary: '季节更替引发的身心反应',
    questions: [
      { id: 'SQ1', text: '季节反应：换季时（尤其秋冬）身体或情绪明显不适', reverse: false },
      { id: 'SQ2', text: '温度不耐：怕冷或怕热明显，手脚冰凉或怕吹空调', reverse: false },
      { id: 'SQ3', text: '敏感随季：花粉、尘螨等敏感反应随季节发作', reverse: false },
      { id: 'SQ4', text: '情绪随季：秋冬季节情绪低落、动力下降（情绪波动倾向）', reverse: false },
      { id: 'SQ5', text: '节气波动：节气前后身体不适、睡眠或情绪波动', reverse: false },
      { id: 'SQ6', text: '光照影响：阴天、日照少时状态明显变差', reverse: false },
    ],
    suggestions: {
      mild: '顺应节气调整作息：秋冬早睡晚起、春夏早起，增加户外日照时间（每天 20-30 分钟）。',
      moderate: '换季前 2 周主动调整：增加温和运动、饮食温补（秋冬）、注意保暖与湿度管理。',
      severe: '若季节性情绪低落影响明显，建议增加户外日照、规律作息，必要时寻求情绪疏导支持；敏感反应建议记录并规避触发因素。',
    },
    related: ['pain', 'skin', 'respiration'],
  },
  {
    id: 'exercise', name: '运动不足', icon: '🚶', color: '#22C55E', category: 'behavior',
    summary: '身体活动量与运动习惯',
    questions: [
      { id: 'EX1', text: '久坐不动：每天坐着超过 8 小时，很少起身活动', reverse: false },
      { id: 'EX2', text: '无运动习惯：一周几乎没有进行中等强度运动', reverse: false },
      { id: 'EX3', text: '体力下降：爬几层楼就气喘，体力明显不如以前', reverse: false },
      { id: 'EX4', text: '僵硬酸痛：身体僵硬、关节发紧，活动时"咔咔"响', reverse: false },
      { id: 'EX5', text: '无暇运动：知道该运动，但总是"没时间""太累"', reverse: false },
      { id: 'EX6', text: '代谢变慢：体重上升、容易困倦，感觉身体"生锈"', reverse: false },
    ],
    suggestions: {
      mild: '从"微运动"开始：每天 10 分钟快走或拉伸，每小时起身活动 3 分钟，先建立习惯。',
      moderate: '制定每周 150 分钟中等强度运动计划（快走/骑车/游泳），结合力量训练每周 2 次。',
      severe: '建议从低强度开始循序渐进，必要时在专业体能教练或生活方式管理师指导下启动，避免运动损伤。',
    },
    related: ['energy', 'metabolism', 'pain'],
  },
];

// 严重度计算：总分 6-30 → 级别
function calcSeverity(totalScore) {
  const level = SEVERITY_LEVELS.find((l) => totalScore >= l.min && totalScore <= l.max);
  return level || SEVERITY_LEVELS[0];
}

// 计算单项得分：answers = { qId: 1..5 }（reverse 题取反）
function calcFeatureScore(feature, answers) {
  let total = 0;
  feature.questions.forEach((q) => {
    let val = answers[q.id] || 1;
    total += val;
  });
  return total;
}

// 汇总计算：返回 { features: [{...feature, score, severity}], totals: { abnormalCount, mildCount, moderateCount, severeCount, totalScore, avgScore } }
function calcFhesResult(answersMap) {
  const features = FHES_QUESTIONS.map((f) => {
    const answers = answersMap[f.id] || {};
    const score = calcFeatureScore(f, answers);
    const severity = calcSeverity(score);
    return { ...f, score, severity };
  });

  const totals = {
    totalScore: Math.round(features.reduce((s, f) => s + f.score, 0) / features.length), // 平均项得分(6-30)取整
    abnormalCount: features.filter((f) => f.severity.key !== 'normal').length,
    mildCount: features.filter((f) => f.severity.key === 'mild').length,
    moderateCount: features.filter((f) => f.severity.key === 'moderate').length,
    severeCount: features.filter((f) => f.severity.key === 'severe').length,
  };

  return { features, totals };
}

// ============================================================
// 19项自查问卷（快测第一段）
// 每项 1 题 · 1-5 分制 · 对应不适发生频率
// 得分映射：1-2 正常 / 3 轻度 / 4 中度 / 5 重度
// ============================================================

const SCREENING_QUESTIONS = FHES_QUESTIONS.map((f, i) => ({
  id: `s${i + 1}`,
  featureId: f.id,
  text: f.questions[0].text,
  summary: f.summary,
  name: f.name,
  icon: f.icon,
  color: f.color,
  category: f.category,
  options: SCALE_OPTIONS,
}));

// 自测得分 → 级别映射（单题 1-5）
function screeningSeverity(val) {
  if (val <= 2) return { key: 'normal', name: '正常', color: '#10B981', desc: '该项无明显异常，保持良好习惯即可。' };
  if (val === 3) return { key: 'mild', name: '轻度', color: '#3B82F6', desc: '该项存在轻度信号，建议关注并尝试生活方式调整。' };
  if (val === 4) return { key: 'moderate', name: '中度', color: '#F59E0B', desc: '该项需重点关注，建议深入了解并匹配专项健康服务。' };
  return { key: 'severe', name: '重度', color: '#EF4444', desc: '该项信号明显，强烈建议深入分析并考虑专业支持。' };
}

// 自查结果汇总：answers = { s1: 1..5, ... }
function calcScreeningResult(answers) {
  const items = SCREENING_QUESTIONS.map((q) => {
    const val = answers[q.id] || 1;
    return { ...q, score: val, severity: screeningSeverity(val) };
  });

  const abnormal = items.filter((i) => i.severity.key !== 'normal');
  const totals = {
    abnormalCount: abnormal.length,
    mildCount: items.filter((i) => i.severity.key === 'mild').length,
    moderateCount: items.filter((i) => i.severity.key === 'moderate').length,
    severeCount: items.filter((i) => i.severity.key === 'severe').length,
    normalCount: items.filter((i) => i.severity.key === 'normal').length,
  };

  // 按严重度排序（重度→中度→轻度→正常）
  const orderMap = { severe: 0, moderate: 1, mild: 2, normal: 3 };
  const sorted = [...items].sort((a, b) => orderMap[a.severity.key] - orderMap[b.severity.key]);

  return { items, abnormal, totals, sorted };
}

module.exports = {
  FHES_QUESTIONS,
  SCALE_OPTIONS,
  SEVERITY_LEVELS,
  SCREENING_QUESTIONS,
  COMORBID_MATRIX,
  calcComorbidSuggestions,
  calcSeverity,
  calcFeatureScore,
  calcFhesResult,
  calcScreeningResult,
};
