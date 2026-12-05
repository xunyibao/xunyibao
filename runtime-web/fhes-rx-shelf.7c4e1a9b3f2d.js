/* FHES R×S 阶段货架引擎（外置资产 · 避免 family.html 资产闸）
 * 对应《FHES 产品体系阶段化升级方案（R×S 货架）V1.0》(2026-11-01)
 * 机制：货架即进度条——每个角色每个阶段 = 主包件 + 可选 + 升阶赠品钩子
 * 约束：阶段包仅打包陈列（零新增 SKU）；所有逻辑外置，family.html 余量仅 112B
 * 挂载：本资产经 <script src> 载入后，自动把阶段货架注入 #productList（MutationObserver 自挂载，零内联钩子）
 * 依赖（均为全局）：FHES_RS_FRAMEWORK.fhesRsStage / FHES_SKU / fhesSkuView / evStore / curLevel / lvlRank / ROLE_SKU_MIN
 */
(function(){
  'use strict';
  var STAGES=['S1','S2','S3','S4'];
  var ROLE_OF_LEVEL={L1:'R1',L2:'R2',L3:'R3',L4:'R4'};
  var ROLE_INTENT={R1:'personal',R2:'family',R3:'entrepreneur',R4:'advisor'};
  var RANK={R1:1,R2:2,R3:3,R4:4,S1:1,S2:2,S3:3,S4:4};

  // 阶段包（仅打包陈列）：key = 'R{role}·S{stage}'
  // main/optionals 均为线上 FHES_SKU 现有键（附件 F 码偏差已映射到实际键）
  var PACKS={
    'R1·S1':{name:'看清包',main:['P3'],optionals:['P9','N10','N13','N15'],gift:'完成探微基线(F4)→N03 减¥20'},
    'R1·S2':{name:'跑起来包',main:['N03'],optionals:['P4','N09','N11','N13'],gift:'打卡满21天→P5 首单¥680'},
    'R1·S3':{name:'突破包',main:['P5'],optionals:['P6','N05','N06','N12','N14','N15'],gift:'复评+5分→N04 半价'},
    'R1·S4':{name:'年度包',main:['N04'],optionals:[],gift:'转介绍成1人→年度服务权益'},
    'R2·S1':{name:'家底包',main:['N01'],optionals:[],gift:'建档≥2人→F2 周表协同开'},
    'R2·S2':{name:'家规包',main:['N03'],optionals:['P9','P1','P2','N07'],gift:'周表连续4周→N02 体验价'},
    'R2·S3':{name:'修复包',main:['N02'],optionals:['P7','N06','N08'],gift:'共识≥65 且红旗清零→P8 邀约'},
    'R2·S4':{name:'家族包',main:['P8'],optionals:['P10','N04'],gift:'家族≥2人建档→席位扩容'},
    'R3·S1':{name:'双轴测绘包',main:['B01'],optionals:['W01','N13'],gift:'FBIN 完成→决策树开放'},
    'R3·S2':{name:'30天行动包',main:['B01','W02'],optionals:['N03','P4'],gift:'30天闭环→P5 双轴精读价'},
    'R3·S3':{name:'平衡突破包',main:['P5'],optionals:['P6','N12','N15','P10'],gift:'双轴同验→W03 席位'},
    'R3·S4':{name:'生态位包',main:['B01','W03'],optionals:['P8'],gift:'带教1名→联盟权益'}
  };
  // R4 不陈列商品货架（交付侧执业配置）

  // 练习包补挂（PR/MP 已存在于线上 FHES_SKU，§2.5 缺口已解）
  var PR_BY_ROLE={R1:['PR1','PR2'],R2:['PR3'],R3:['PR1','PR2']};
  var MP_PACKS=['MP01','MP02','MP03','MP04','MP05','MP06','MP07','MP08','MP09'];
  var MP_BY_ROLE={R1:MP_PACKS,R2:MP_PACKS,R3:MP_PACKS};

  function esc(s){s=String(s==null?'':s);return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function skuName(id){try{var v=(typeof fhesSkuView==='function')?fhesSkuView(id):null;if(v&&v.name)return v.name;if(window.FHES_SKU&&FHES_SKU[id])return FHES_SKU[id].name;}catch(e){}return id;}
  function skuPrice(id){try{var v=(typeof fhesSkuView==='function')?fhesSkuView(id):null;if(v&&v.price)return v.price;if(window.FHES_SKU&&FHES_SKU[id])return FHES_SKU[id].price;}catch(e){}return '';}

  function currentRoleKey(){
    try{ if(typeof curLevel==='function'){var lv=curLevel();return ROLE_OF_LEVEL[lv]||'R1';} }catch(e){}
    return 'R1';
  }
  function currentStage(roleKey){
    try{
      if(window.FHES_RS_FRAMEWORK&&typeof FHES_RS_FRAMEWORK.fhesRsStage==='function'){
        var ev=(typeof evStore==='function')?evStore():{};
        var st=FHES_RS_FRAMEWORK.fhesRsStage(ev,ROLE_INTENT[roleKey]||'personal');
        if(st&&STAGES.indexOf(st)>=0)return st;
      }
    }catch(e){}
    return 'S1';
  }
  function fhesRsShelf(roleKey,stage){
    roleKey=roleKey||'R1';stage=stage||'S1';
    if(roleKey==='R4')return {role:'R4',stage:stage,isAdvisor:true,pack:null,pr:[],mp:[]};
    var pack=PACKS[roleKey+'·'+stage]||null;
    return {role:roleKey,stage:stage,isAdvisor:false,pack:pack,
      pr:PR_BY_ROLE[roleKey]||[],mp:MP_BY_ROLE[roleKey]||[]};
  }
  function fhesRsShelfForCurrent(){
    var rk=currentRoleKey();
    return fhesRsShelf(rk,currentStage(rk));
  }
  function renderRsShelfHtml(roleKey,stage){
    var sh=fhesRsShelf(roleKey,stage);
    var wrap='<div class="rs-shelf-card" style="border:1px solid var(--border,#e2e8f0);border-radius:12px;padding:14px;margin:10px 0;background:#fff">';
    if(sh.isAdvisor){
      return wrap+'<div style="font-size:15px;font-weight:600;color:var(--text,#0E1B19)">咨询师·机构（交付侧执业配置，非商品货架）</div>'
        +'<div style="font-size:13px;color:var(--text-light,#64748b);margin-top:4px">S1 通法 → S2 验案 → S3 独立 → S4 督导，按阶段开放交付与邀约权。</div></div>';
    }
    if(!sh.pack)return '';
    var p=sh.pack, html=wrap;
    html+='<div style="font-size:15px;font-weight:600;color:var(--text,#0E1B19)">阶段货架 · '+esc(roleKey)+' '+esc(stage)+' · '+esc(p.name)+'</div>';
    // 升阶赠品钩子（达成判据接阶段进度：当前阶段已超过本阶段即视为已解锁）
    var giftReady=(RANK[sh.stage]||1) < (RANK[currentStage(roleKey)]||1);
    html+='<div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">';
    html+='<span style="font-size:12px;color:var(--text-light,#64748b);align-self:center">主包件：</span>';
    (p.main||[]).forEach(function(id){ html+='<span style="font-size:13px;padding:3px 10px;border-radius:14px;background:var(--color-brand-deep,#1e6b5e);color:#fff">'+esc(skuName(id))+' '+esc(skuPrice(id))+'</span>'; });
    html+='</div>';
    if(p.optionals&&p.optionals.length){
      html+='<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0"><span style="font-size:12px;color:var(--text-light,#64748b);align-self:center">可选（按短板定向）：</span>';
      p.optionals.forEach(function(id){ html+='<span style="font-size:13px;padding:3px 10px;border-radius:14px;background:#f1f5f9;color:var(--text,#0E1B19)">'+esc(skuName(id))+' '+esc(skuPrice(id))+'</span>'; });
      html+='</div>';
    }
    if(p.gift) html+='<div style="font-size:13px;color:'+(giftReady?'#15803d':'#b45309')+';margin-top:6px">'+(giftReady?'✅ 升阶赠品已解锁：':'🔒 升阶赠品（完成本阶段升阶动作后解锁）：')+esc(p.gift)+'</div>';
    if(sh.pr&&sh.pr.length){
      html+='<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px"><span style="font-size:12px;color:var(--text-light,#64748b);align-self:center">练习包：</span>';
      sh.pr.forEach(function(id){ html+='<span style="font-size:12px;padding:2px 8px;border-radius:12px;background:#faf5ff;color:#7c3aed">'+esc(skuName(id))+' '+esc(skuPrice(id))+'</span>'; });
      html+='</div>';
    }
    if(sh.mp&&sh.mp.length){
      html+='<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px"><span style="font-size:12px;color:var(--text-light,#64748b);align-self:center">每日练习：</span>';
      sh.mp.forEach(function(id){ html+='<span style="font-size:12px;padding:2px 8px;border-radius:12px;background:#f0fdf4;color:#15803d">'+esc(skuName(id))+'</span>'; });
      html+='</div>';
    }
    html+='</div>';
    return html;
  }

  window.FHES_RS_SHELF={
    STAGES:STAGES,ROLE_OF_LEVEL:ROLE_OF_LEVEL,ROLE_INTENT:ROLE_INTENT,RANK:RANK,
    PACKS:PACKS,PR_BY_ROLE:PR_BY_ROLE,MP_PACKS:MP_PACKS,MP_BY_ROLE:MP_BY_ROLE,
    currentRoleKey:currentRoleKey,currentStage:currentStage,
    fhesRsShelf:fhesRsShelf,fhesRsShelfForCurrent:fhesRsShelfForCurrent,
    renderRsShelfHtml:renderRsShelfHtml,esc:esc,skuName:skuName,skuPrice:skuPrice
  };

  // —— 自挂载：把阶段货架注入 #productList（与 R-S 徽章同构的 MutationObserver 方案，零内联钩子）——
  var _rsShelfInit=false;
  function _rsInjectShelf(){
    if(!window.FHES_RS_SHELF)return;
    var box=document.getElementById('productList');
    if(!box)return;
    if(box.querySelector('.rs-shelf-card'))return; // 已存在（renderProducts 每次重渲会清空，故可重新注入）
    var sh=window.FHES_RS_SHELF.fhesRsShelfForCurrent();
    var html=window.FHES_RS_SHELF.renderRsShelfHtml(sh.role,sh.stage);
    if(html)box.insertAdjacentHTML('afterbegin',html);
  }
  function _rsInitShelf(){
    if(_rsShelfInit)return; _rsShelfInit=true;
    _rsInjectShelf();
    var box=document.getElementById('productList');
    if(box){
      var _o=new MutationObserver(function(){ _rsInjectShelf(); });
      _o.observe(box,{childList:true,subtree:false});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',_rsInitShelf);
  else _rsInitShelf();
  // #productList 可能晚于本脚本出现：监听 body 直到其出现再初始化一次
  var _b=new MutationObserver(function(){ if(document.getElementById('productList'))_rsInitShelf(); });
  if(document.body)_b.observe(document.body,{childList:true,subtree:true});
  else document.addEventListener('DOMContentLoaded',function(){ if(document.body)_b.observe(document.body,{childList:true,subtree:true}); });
})();
var SLEEP_Q=[
  {id:'S1',t:'近两周平均入睡时长',o:['≤15 分钟','15-30 分钟','30-45 分钟','45-60 分钟','>60 分钟'],w:[5,4,3,2,1]},
  {id:'S2',t:'夜间醒来 / 易醒频次',o:['几乎不起夜','偶尔 1 次','每周 2-3 次','几乎每晚 1-2 次','整夜睡不安稳'],w:[5,4,3,2,1]},
  {id:'S3',t:'晨起后精力',o:['精神饱满','基本够用','略疲惫','常犯困','像没睡过'],w:[5,4,3,2,1]},
  {id:'S4',t:'周末与工作日作息差',o:['<1 小时','1-2 小时','2-3 小时','3-4 小时','>4 小时 / 昼夜颠倒'],w:[5,4,3,2,1]},
  {id:'S5',t:'睡前 1 小时屏幕使用',o:['基本不用','偶尔','每天 30 分钟','1 小时左右','手机不离手'],w:[5,4,3,2,1]},
  {id:'S6',t:'咖啡因 / 夜宵习惯',o:['都没有','偶傍晚茶','每天咖啡','常夜宵','咖啡+夜宵'],w:[5,4,3,2,1]},
  {id:'S7',t:'白天补觉依赖',o:['从不','偶尔','每周 2-3 次','几乎每天','必须午睡/躺平'],w:[5,4,3,2,1]},
  {id:'S8',t:'睡醒后自我恢复感',o:['完全恢复','较好','一般','较差','毫无恢复'],w:[5,4,3,2,1]}
];
var PAIN_CONCURRENT = {
  sleep:{ coreName:'睡眠障碍', risks:[
    {id:'emotion', name:'情绪波动', s:'高', why:'昼夜节律紊乱致神经递质失衡'},
    {id:'energy', name:'精力透支', s:'高', why:'互为因果的恶性循环'},
    {id:'pain', name:'疼痛不适', s:'高', why:'痛-醒循环'},
    {id:'resilience', name:'压力管理与情绪恢复力', s:'高', why:'皮质醇夜间不降'}
  ]},
  child:{ coreName:'情绪波动', risks:[
    {id:'loneliness', name:'社交连接与孤独感', s:'高', why:'催产素/内啡肽缺乏→情绪失稳'},
    {id:'meaning', name:'意义感缺失', s:'高', why:'存在性焦虑'},
    {id:'stress', name:'工作压力', s:'高', why:'HPA轴持续激活'},
    {id:'sleep', name:'睡眠障碍', s:'高', why:'皮质醇节律紊乱'}
  ]},
  couple:{ coreName:'社交连接与孤独感', risks:[
    {id:'emotion', name:'情绪波动', s:'高', why:'催产素/内啡肽缺乏'},
    {id:'stress', name:'工作压力', s:'高', why:'HPA轴持续激活'},
    {id:'social', name:'社交回避', s:'高', why:'社会疼痛激活'},
    {id:'meaning', name:'意义感缺失', s:'中', why:'归属感是意义基石'}
  ]},
  home:{ coreName:'环境适应力下降', risks:[
    {id:'seasonal', name:'季节敏感', s:'高', why:'自主神经调节滞后'},
    {id:'sleep', name:'睡眠障碍', s:'中', why:'昼夜节律锚点丢失'},
    {id:'stress', name:'工作压力', s:'中', why:'慢性应激'}
  ]},
  mind:{ coreName:'情绪波动', risks:[
    {id:'pain', name:'疼痛不适', s:'中', why:'中枢敏化'},
    {id:'cognition', name:'认知模糊', s:'中', why:'执行功能下降'},
    {id:'energy', name:'精力透支', s:'高', why:'交感神经过度激活'},
    {id:'stress', name:'工作压力', s:'高', why:'HPA轴持续激活'}
  ]}
};
const SYMPTOM_KWS={
sleep:['失眠','睡不着','入睡','睡眠','早醒','夜醒','多梦','熬夜'],
emotion:['情绪','烦躁','焦虑','低落','抑郁','易怒','心情','发脾气'],
energy:['累','疲惫','疲劳','精力','没劲','乏力','困倦','透支'],
digestion:['胃','消化','腹胀','反酸','嗳气','食欲'],
pain:['痛','疼','酸痛','僵硬','颈肩','腰','背','关节'],
respiration:['呼吸','气短','胸闷','喘','打鼾','鼻塞','咳嗽'],
skin:['皮肤','干燥','痒','痘痘','痤疮','湿疹','泛红'],
metabolism:['体重','血糖','血脂','腰围','肥胖','代谢'],
immunity:['感冒','免疫','抵抗力','疱疹','伤口'],
cognition:['注意力','记忆','脑雾','反应慢','走神','专注'],
social:['社交','回避','独处','孤独','不想见人','聚会'],
motivation:['拖延','动力','不想动','没动力','行动力'],
meaning:['意义','没意思','空洞','价值','无意义','空虚'],
diet:['甜食','嗜甜','饮食','偏食','重口味'],
addiction:['成瘾','手机','短视频','游戏','依赖'],
environment:['环境','噪音','空气','装修','光线','温度'],
stress:['压力','工作','加班','倦怠','过劳','焦虑工作'],
seasonal:['换季','季节','秋冬','春夏','节气','怕冷'],
exercise:['运动','久坐','不运动','锻炼','僵硬'],
bowel:['排便','大便','便秘','腹泻','肠镜','胀气','肠鸣','腹痛','里急后重','排便不尽'],
oral:['牙龈','口腔','牙齿','口臭','智齿','刷牙出血','口腔黏膜'],
nutrition:['营养','贫血','维生素','微量元素','饮水量','营养不良'],
rhythm:['三餐','不吃早餐','饮食不规律','暴饮暴食','夜宵','进食时间','外卖'],
weight:['体重变化','增重','减重','发胖','变瘦','体型','BMI'],
hair:['脱发','掉发','白发','发际线','头皮','发质','指甲易断'],
headache:['头痛','偏头痛','头晕','头胀','太阳穴','紧张性头痛'],
stamina:['体能','耐力','爬楼','气喘吁吁','体力不支','体力下降'],
activity:['活动量','运动量','步数','健身','跑步','静坐','快走'],
substance:['酒精','饮酒','喝酒','咖啡因','咖啡','浓茶','吸烟','烟','助眠相关','戒酒'],
digital:['屏幕','用眼','低头族','电子产品','刷手机','屏幕时间'],
loneliness:['孤独','孤立','寂寞','没人陪','独居','缺乏连接'],
eye:['眼睛','视力','眼干','眼涩','近视','视疲劳','看不清','干眼'],
posture:['体态','驼背','颈椎','脊柱','骨盆','圆肩','坐姿'],
resilience:['恢复力','减压','放松','紧绷','松弛','周末综合征','抗压']
};
var EVAL_SIGNALS=[
{id:'A1',mod:'A 五层能量场',item:'体·生理机能层',src:'34项主键/探微问卷/睡眠打卡',a0:'长期失眠或食欲紊乱、精力耗竭',a2:'睡眠/食欲不稳、易疲',a3:'节律基本可维持',a4:'多数天精力稳定',a5:'睡眠饮食规律、恢复力强',tip:'优先看耳(水)维度分→身心和谐'},
{id:'A2',mod:'A 五层能量场',item:'觉·感官体验层',src:'情绪日记/报告反查',a0:'情绪麻木或失控、认知混乱',a2:'常模糊描述感受',a3:'能命名部分情绪',a4:'能较清晰表达状态',a5:'情绪觉察敏锐、认知清晰',tip:'对应眼(木)→洞察判断力'},
{id:'A3',mod:'A 五层能量场',item:'行·能量管理层',src:'微练习启动/streak',a0:'无行动意愿、拖延严重',a2:'偶有行动难持续',a3:'行动时断时续',a4:'多数能按计划执行',a5:'主动执行且热情稳定',tip:'对应身(土)→活力指数'},
{id:'A4',mod:'A 五层能量场',item:'社·身心投射层',src:'家道问卷/访谈',a0:'人际冲突频繁、边界失守',a2:'易受他人情绪牵动',a3:'有边界但偶失守',a4:'关系稳定、边界清晰',a5:'关系自洽、低防御',tip:'对应鼻(金)→生活丰盈度'},
{id:'A5',mod:'A 五层能量场',item:'环·身心平衡层',src:'生活化指数/空间自察',a0:'无方向感、环境混乱',a2:'意义感低、空间杂乱',a3:'方向模糊',a4:'有目标且环境有序',a5:'意义清晰、人宅同构',tip:'舌+意两根聚合,满分30;落点环+觉→神'},
{id:'B1',mod:'B 家道六维',item:'气·家庭动力',src:'家道六维Gate 27题',a0:'家庭冷场、无共同事务',a2:'动力弱、各过各的',a3:'偶有共同活动',a4:'常有家庭协作',a5:'全家目标同频、动力足',tip:'家庭级Gate,不得换算为六指数'},
{id:'B2',mod:'B 家道六维',item:'形·家庭秩序',src:'家务分工/作息',a0:'分工混乱、责任推诿',a2:'分工不均',a3:'基本有分工',a4:'分工清晰可执行',a5:'分工自洽、互相补位',tip:'家庭级Gate'},
{id:'B3',mod:'B 家道六维',item:'神·家庭情感',src:'亲子夫妻沟通',a0:'情感疏离、频繁冷战',a2:'沟通表层化',a3:'能就事沟通',a4:'有情感交流与倾听',a5:'情感流动、彼此支持',tip:'家庭级Gate'},
{id:'B4',mod:'B 家道六维',item:'场·家庭场域',src:'共练/仪式频率',a0:'无家庭仪式',a2:'极少共处',a3:'偶有共处时刻',a4:'有固定共处仪式',a5:'共练共餐高频、场域温暖',tip:'家庭协同力核心输入'},
{id:'B5',mod:'B 家道六维',item:'时·家庭节律',src:'家庭时间分配',a0:'时间被工作占满',a2:'共处时间少',a3:'有周末共处',a4:'工作日也有共处节律',a5:'家庭节律稳定、质量高',tip:'家庭级Gate'},
{id:'B6',mod:'B 家道六维',item:'空·家庭空间',src:'空间秩序/边界',a0:'空间拥挤无个人区',a2:'空间压抑',a3:'基本可用',a4:'空间有序有共享/私密区',a5:'空间滋养关系、人宅同构',tip:'环境心理学/人宅同构'},
{id:'C1',mod:'C 生活化指数',item:'身心和谐',src:'六指数harmony',a0:'失衡<50',a2:'50-69预警',a3:'70临界',a4:'70-84充足',a5:'≥85满格',tip:'加权模型A/B/C,权重下限10%'},
{id:'C2',mod:'C 生活化指数',item:'活力指数',src:'六指数vitality',a0:'失衡<50',a2:'50-69预警',a3:'70临界',a4:'70-84充足',a5:'≥85满格',tip:'含温度基线混合w=0.25'},
{id:'C3',mod:'C 生活化指数',item:'自我成长',src:'六指数growth',a0:'失衡<50',a2:'50-69预警',a3:'70临界',a4:'70-84充足',a5:'≥85满格',tip:'反思/行动/进化'},
{id:'C4',mod:'C 生活化指数',item:'生活丰盈度',src:'六指数abundance',a0:'失衡<50',a2:'50-69预警',a3:'70临界',a4:'70-84充足',a5:'≥85满格',tip:'资产存量/流量/心智'},
{id:'C5',mod:'C 生活化指数',item:'洞察判断力',src:'六指数insight',a0:'失衡<50',a2:'50-69预警',a3:'70临界',a4:'70-84充足',a5:'≥85满格',tip:'感知/理解/行动'},
{id:'C6',mod:'C 生活化指数',item:'社会影响力',src:'六指数influence',a0:'失衡<50',a2:'50-69预警',a3:'70临界',a4:'70-84充足',a5:'≥85满格',tip:'价值/链接/贡献'},
{id:'D1',mod:'D 身心觉察',item:'身体感受描述精度',src:'访谈/身心觉察记录',a0:'只说不舒服',a2:'能指部位',a3:'能描述性质',a4:'能联系诱因',a5:'能描述强度节律',tip:'低分先教身体扫描'},
{id:'D2',mod:'D 身心觉察',item:'情绪命名能力',src:'情绪日记',a0:'情绪词贫乏/压抑',a2:'只用好坏二分',a3:'常用基础情绪词',a4:'能细分情绪层次',a5:'能命名复合情绪',tip:'接调环节复盘'},
{id:'D3',mod:'D 身心觉察',item:'觉察开启频率',src:'身心觉察记录',a0:'从不记录',a2:'偶尔记录',a3:'每周1-2次',a4:'多数天有觉察',a5:'每日主动觉察',tip:'决定能否进入深度方案'},
{id:'D4',mod:'D 身心觉察',item:'身心联动识别',src:'访谈/报告反查',a0:'不见身心关联',a2:'偶有联想',a3:'能察觉部分联动',a4:'常识别情绪→身体',a5:'系统掌握自身联动',tip:'高联动识别适合三魂七魄切入'},
{id:'E1',mod:'E 六根五蕴',item:'眼·木·觉(色蕴)',src:'六根18题/洞察',a0:'≥10失衡',a2:'10-12',a3:'9',a4:'7-8',a5:'≤6充沛',tip:'眼→觉层→洞察判断力'},
{id:'E2',mod:'E 六根五蕴',item:'耳·水·体(受)',src:'六根18题/和谐',a0:'≥10失衡',a2:'10-12',a3:'9',a4:'7-8',a5:'≤6充沛',tip:'耳→体层→身心和谐'},
{id:'E3',mod:'E 六根五蕴',item:'鼻·金·社(想)',src:'六根18题/丰盈',a0:'≥10失衡',a2:'10-12',a3:'9',a4:'7-8',a5:'≤6充沛',tip:'鼻→社层→生活丰盈度'},
{id:'E4',mod:'E 六根五蕴',item:'舌·火·环(识)',src:'六根18题/成长',a0:'≥10失衡',a2:'10-12',a3:'9',a4:'7-8',a5:'≤6充沛',tip:'舌→环层→自我成长'},
{id:'E5',mod:'E 六根五蕴',item:'身·土·行(空)',src:'六根18题/活力',a0:'≥10失衡',a2:'10-12',a3:'9',a4:'7-8',a5:'≤6充沛',tip:'身→行层→活力指数'},
{id:'E6',mod:'E 六根五蕴',item:'意·水·场(道)',src:'六根18题/影响',a0:'≥10失衡',a2:'10-12',a3:'9',a4:'7-8',a5:'≤6充沛',tip:'意→环层→社会影响力'},
{id:'F1',mod:'F 三魂七魄',item:'本源能量(3值)',src:'本源问卷/deriveHunpo',a0:'三值全面失衡',a2:'两值偏弱',a3:'临界',a4:'多数充足',a5:'三值充足',tip:'对外称本源能量;高敏感,标参考解读'},
{id:'F2',mod:'F 三魂七魄',item:'身体能量(7系统)',src:'身体能量七系统',a0:'多系统失衡',a2:'多系统偏弱',a3:'临界',a4:'多数系统充足',a5:'七系统均衡',tip:'对应原七魄;仅作深层叙事线索,不作定命'},
];
var EVAL_LAYER_META=[
{name:'体',full:'生理机能层',func:'生存与代谢',wuyun:'色(物质)',roots:'耳(水)',idxs:'身心和谐',max:'15',th:'明显失衡≥round(满分×0.67); 偏弱≥round(满分×0.47)'},
{name:'觉',full:'感官体验层',func:'认知与情绪',wuyun:'受(感受)',roots:'眼(木)',idxs:'洞察判断力',max:'15',th:'明显失衡≥round(满分×0.67); 偏弱≥round(满分×0.47)'},
{name:'行',full:'能量管理层',func:'动力与热情',wuyun:'想/行(意志)',roots:'身(土)',idxs:'活力指数',max:'15',th:'明显失衡≥round(满分×0.67); 偏弱≥round(满分×0.47)'},
{name:'社',full:'身心投射层',func:'防御与本能',wuyun:'识(分别)',roots:'鼻(金)',idxs:'生活丰盈度',max:'15',th:'明显失衡≥round(满分×0.67); 偏弱≥round(满分×0.47)'},
{name:'环',full:'身心平衡层',func:'意义与方向',wuyun:'道/真如(统摄)',roots:'舌(火)+意(水·场)',idxs:'自我成长·社会影响力',max:'30',th:'明显失衡≥round(满分×0.67); 偏弱≥round(满分×0.47)'},
];
var EVAL_LEI_SUBS_META=[
{k:'juecha',n:'觉察力',w:0.15,src:'探微36题/家道27题/34项激活≥1/身心觉察开启',lang:'我第一次真正看清自己',pass_:'完成即点亮, 激活≥5优秀'},
{k:'renzhi',n:'认知力',w:0.15,src:'报告完整阅读/四角度反查≥1/高风险项知晓/顾问解读',lang:'我看懂了报告在说什么',pass_:'4角度全展开优秀'},
{k:'xingdong',n:'行动力',w:0.15,src:'微练习启动≥1/单练习streak≥7天/日完成率≥60%',lang:'我真的开始做了',pass_:'streak≥21天、完成率≥80%优秀'},
{k:'tiaozheng',n:'调整力',w:0.15,src:'第7/14/21天复盘≥2/调整期先记录交顾问/响应新方案',lang:'我会根据反馈调整自己',pass_:'3节点全参与达标'},
{k:'jianchi',n:'坚持力',w:0.15,src:'每日打卡/周沟通/21天完成率/断点恢复',lang:'我坚持下来了',pass_:'21天完成率≥80%优秀'},
{k:'zizhu',n:'自主管理力',w:0.15,src:'微壹生固定18题对比/sixBase基线提升/达标线',lang:'我自己会管自己了',pass_:'综合健康分提升≥10或升一档=有效'},
{k:'jiating',n:'家庭协同力',w:0.1,src:'家道六维场环/家庭仪式频率/成员档案完整度',lang:'我们全家都在变',pass_:'家庭计划激活时计入, 否则置0'},
];
var EVAL_GUIDE_ROWS=[
['FHES 客户评定表 v1',''],
['定位','六模块统一框架的客户评定表：一套表覆盖五层能量场 / 家道六维 / 生活化指数 / 身心觉察 / 六根五蕴 / 三魂七魄，AI 可直接调用打分，顾问做最终校准。'],
['适用对象','FHES 家庭健康赋能系统 · 探微/问道/微壹生 阶段的客户切入与初评；疾病与病理指标不在评估范围（建档层疾病名仅用于安全侧禁忌过滤）。'],
['评分统一口径','每个信号项按 0-5 五档打分（0=无证据/失衡，2=轻度，3=临界，4=较好，5=优）。换算分 = 校准分 / 5 × 100。AI 先出候选评分，顾问在【人工校准】列覆盖为最终分。'],
['模块得分','模块得分 = 该模块全部信号项换算分的均值（0-100）。'],
['主从关系','五层能量场=唯一主判断；34项体感信号=唯一权威主键；生活化指数/六根/本源身体能量=辅证；六链=分类不计分；家道六维=家庭级切面，不得换算为六指数。'],
['AI 打分三原则','1) AI 只输出候选解释与候选分，不直接定级、不做医疗/命运判断；2) 输出必须附命中证据（客户原话/打卡/问卷字段）；3) 高敏感项（三魂七魄/能量场/家道冲突）标注为参考解读，最终解释权留顾问。'],
['合规红线','FHES 只评估生活方式与能量/协同状态，绝不评估任何疾病、病理指标、心理疾病状态；输出仅为生活参考，不替代医院检查与执业医师判断。'],
['【AI 调用输出 Schema（供开发对接）】','每客户一次评定，AI 回传如下结构（信号编号对应主表 B 列）：'],
['signal_scores','[{id:"A1", module:"五层能量场", item:"体·生理机能层", ai_score:2, evidence:"入睡困难>30min、白天乏力", flags:["疑似睡眠节律"]}, ...]'],
['module_scores','{energetic_field:{体,觉,行,社,环}, family_sixdim:{气,形,神,场,时,空}, six_index:{harmony,vitality,growth,abundance,insight,influence}, awareness:{}, liugen:{eye,ear,nose,tongue,body,mind}, hunpo:{origin3, body7}}'],
['top3_priority','AI 从全部信号中挑出得分最低/证据最强的 3 项作为优先干预切入（对应探图法：睡不好→身心觉察；孩子叛逆→家道六维；家里吵→能量场与空间秩序）。'],
['calibrate_flag','凡 ai_score 与顾问人工校准差≥2 的信号记入需人工复核清单，回灌为训练语料。'],
['工作簿结构','0_使用说明  |  1_六模块评定主表(AI打分)  |  2_五层能量场层分  |  3_生活化指数加权  |  4_LEI赋能指数'],
];
var FHES_PAIN_MAP = {
  sleep:{label:'😴 睡不好',sku:['P4'],form:'干预',desc:'精力回充·安睡计划，先补回身体根基。',tier:'L1-L2',
    tasks:[
      {label:'睡眠快测（3 分钟）',note:'8 题快评：节律 / 入睡 / 夜醒 / 晨起精力',go:"painSleepQuiz()"},
      {label:'六根体感·作息维',note:'六根体感 18 题，作息与能量场显形',go:"startQuiz('liugen')"},
      {label:'探微初查',note:'36 题身心基线，输出五层能量场与六指数',go:"startQuiz('tanwei')"},
      {label:'家能量周自查',note:'探微·周自查，每周记录睡眠与家庭能量',go:"switchTab('tanwei');twSubSet(2)"}
    ]},
  child:{label:'👶 孩子情绪低落',sku:['P2'],form:'干预',desc:'青少年情绪守护，先疏情绪、再修关系。',tier:'L2-L3',
    tasks:[
      {label:'青少年情绪守护',note:'为孩子做专属情绪自查',go:"startQuiz('child')"},
      {label:'家道 Gate·场（关系场域）',note:'家庭地基评估，直达「场」环（亲子 / 夫妻 / 代际）',go:"switchTab('tanwei');twSubSet(1);gateGoDim(4)"}
    ]},
  couple:{label:'💔 夫妻冷战',sku:['N02','P8'],form:'家道',desc:'家庭地基改善（L4）/ 家族年度顾问（L5），改善关系底盘。',tierSplit:true,tier:'L4/L5',
    tasks:[
      {label:'家道 Gate·场（关系场域）',note:'家庭地基评估，直达「场」环（夫妻 / 代际）',go:"switchTab('tanwei');twSubSet(1);gateGoDim(4)"},
      {label:'家道 Gate·神（情绪代谢）',note:'情绪疏达与积压信号（含红旗题）',go:"switchTab('tanwei');twSubSet(1);gateGoDim(3)"}
    ]},
  home:{label:'🏠 家里乱',sku:['P10'],form:'干预',desc:'人宅同构·环境气场评估，理顺居住能量。',tier:'L4',
    tasks:[
      {label:'家道 Gate·空（空间布局）',note:'家庭地基评估，直达「空」环（采光 / 杂物 / 卧室功能）',go:"switchTab('tanwei');twSubSet(1);gateGoDim(5)"},
      {label:'人宅同构·居住环境自察（环层 A5）',note:'A5 环·身心平衡层，7 组 21 项自察；只测这一项即可，无需全测 34 项',go:"openDwellingCheck()"}
    ]},
  mind:{label:'🌪️ 身心不舒',sku:['P9'],form:'干预',desc:'身心里外不调和带来的说不清的不舒服——用身心觉察与本源能量自评，把它翻译成可调整的信号。',tier:'L1-L2',
    tasks:[
      {label:'身心觉察·每日自检',note:'身体紧绷点 + 情绪状态，2 分钟记录',go:"switchTab('jiadao');jdSubSet(0);ebHubShow(3)"},
      {label:'探微初查（含三魂七魄本源能量）',note:'36 题实测本源 / 身体能量 10 值',go:"startQuiz('tanwei')"},
      {label:'微壹生 F7·日新回顾',note:'长期陪伴状态回顾（需完成问道后解锁）',go:"startQuiz('weiyisheng')"}
    ]}
};
var WEALTH_SHEETS=[
  {id:'finance',name:'财务压力自查',desc:'梳理财务压力对身心负荷的影响，为 W01 财务压力疏解 提供前置基线。',
    qs:[
      {q:'过去一个月，您对家庭/个人收支的整体感受是？',t:'c',r:1,o:'宽松从容□基本平衡□偶有紧张□持续焦虑'},
      {q:'是否有「不敢看账单 / 回避财务沟通」的情况？',t:'c',r:1,o:'几乎没有□偶尔□经常□总是'},
      {q:'财务压力是否已影响到睡眠或情绪？',t:'c',r:1,o:'没有□轻微□明显□严重'},
      {q:'面对突发支出（医疗/维修等），您的缓冲能力？',t:'c',r:0,o:'充足□够用□紧张□几乎没有'},
      {q:'您是否有应对财务压力的明确小步计划？',t:'c',r:0,o:'有且在执行□有但没动□想过没行动□完全没想过'},
      {q:'财务焦虑是否在身体上有反应（心慌/胃痛/肩颈紧）？',t:'c',r:1,o:'没有□偶尔□经常□总是'},
      {q:'您与家人/伴侣就金钱话题的沟通状态？',t:'c',r:0,o:'开放顺畅□偶尔谈□回避□冲突频'},
      {q:'您最希望改善的财务方面（简要描述）？',t:'t',r:0}
    ]},
  {id:'career',name:'事业能量自查',desc:'评估事业能耗与决策卡点，为 W02 事业能量调养 提供前置基线。',
    qs:[
      {q:'最近三个月，您对事业/工作的整体能量感？',t:'c',r:1,o:'充沛□平稳□疲惫□耗竭'},
      {q:'是否常感「决策疲劳」（小事也难决断）？',t:'c',r:1,o:'几乎没有□偶尔□经常□总是'},
      {q:'工作是否侵占了您恢复能量的时间？',t:'c',r:0,o:'没有□轻微□明显□严重'},
      {q:'您清楚自己事业上的核心方向吗？',t:'c',r:0,o:'非常清楚□大致清楚□模糊□迷茫'},
      {q:'事业压力是否带来身体信号（头痛/失眠/肠胃）？',t:'c',r:1,o:'没有□偶尔□经常□总是'},
      {q:'您是否有可持续的「充电」方式？',t:'c',r:0,o:'有且规律□偶尔□很少□几乎没有'},
      {q:'事业与家庭/健康之间，您目前的状态？',t:'c',r:0,o:'平衡□略偏事业□明显失衡□严重失衡'},
      {q:'您最想调养的事业能量卡点（简要描述）？',t:'t',r:0}
    ]},
  {id:'abundance',name:'丰盛观自查',desc:'觉察丰盛感与配得感，为 W03 丰盛显化营 提供前置基线。',
    qs:[
      {q:'总体而言，您对「我值得拥有丰盛」的认同度？',t:'c',r:1,o:'高度认同□较认同□不太确定□常感不配得'},
      {q:'是否常有过往「付出多、回报少」的匮乏感？',t:'c',r:1,o:'几乎没有□偶尔□经常□总是'},
      {q:'面对机会时，您的第一反应倾向？',t:'c',r:0,o:'主动把握□犹豫后行动□观望□习惯性退缩'},
      {q:'您对金钱/资源的「接收」是否顺畅？',t:'c',r:0,o:'顺畅□一般□阻滞□强烈抗拒'},
      {q:'您是否有清晰想创造的丰盛目标？',t:'c',r:0,o:'有且具体□有方向□模糊□没有'},
      {q:'日常是否练习感恩或富足心念？',t:'c',r:0,o:'每天□经常□偶尔□从不'},
      {q:'「配得感」低的时候，身体感受是？',t:'c',r:1,o:'紧缩□沉重□麻木□无明显感受'},
      {q:'您最想显化的丰盛面向（简要描述）？',t:'t',r:0}
    ]}
];
var FHES_MEMBER = {
  M0:{level:'M0',name:'访客',tier:0,benefit:'仅可走 F1–F8 免费自查',unlock:'获客库入口',priceTier:'—'},
  M1:{level:'M1',name:'觉知会员',tier:1,benefit:'基线报告 + 短板预警',unlock:'F 库全开（F1–F8）',priceTier:'—'},
  M2:{level:'M2',name:'启动会员',tier:2,benefit:'21 天打卡 + 轻干预折扣',unlock:'P3 / P4 / P9 / N03',priceTier:'—'},
  M3:{level:'M3',name:'笃行会员',tier:3,benefit:'顾问精读权益 + 专项折扣',unlock:'P5 / P6 / N05 / N06',priceTier:'—'},
  M4:{level:'M4',name:'自主会员',tier:4,benefit:'家庭协同席位 + 长辈/环境专项',unlock:'P7 / P10 + 家庭周表',priceTier:'—'},
  M5:{level:'M5',name:'共益会员',tier:5,benefit:'家族年度顾问 + 转介绍权益',unlock:'P8 + 生态位',priceTier:'—'},
  M6:{level:'M6',name:'顶阶用户',tier:5,benefit:'年度服务顶阶权益',unlock:'P8 之上的运营顶档',priceTier:'—'}
};
var EVAL_SIGNAL_EV={
  A1:function(c){
    
    var parts=[],num=0,den=0;
    var abn=[];
    try{abn=rptAbnormalOf(c.mid)}catch(e){}
    var SLEEP_RE=/睡|眠|作息|精神|疲|乏力|没劲|食欲|消化|胃|肠|胀/;
    var hit=abn.filter(function(x){return SLEEP_RE.test(String(x.name||''))});
    if(abn.length){
      
      var h=Math.round(100-hit.length/abn.length*100);
      parts.push('34项主键：睡眠/消化类异常 '+hit.length+'/'+abn.length+' 项');num+=h;den++;
    }
    var hp=c.hp&&c.hp.vals;
    if(hp&&(hp.shigou!=null||hp.fushi!=null)){
      var hv=[hp.shigou,hp.fushi].filter(function(x){return x!=null});
      var avg=hv.reduce(function(a,b){return a+b},0)/hv.length;
      parts.push('睡眠觉醒 '+Math.round(hp.shigou||0)+' / 代谢净化 '+Math.round(hp.fushi||0)+'（'+(c.hp.src||'')+'）');
      num+=avg;den++;
    }
    var ck=(c.lei&&c.lei.evd&&c.lei.evd.ckDays21)||0;
    if(ck>0){parts.push('近 21 天打卡 '+ck+' 天');num+=Math.min(100,Math.round(ck/21*100));den++}
    if(!den)return null;
    return {v:Math.round(num/den),ev:parts.join(' · ')};
  },
  A2:function(c){
    var s=c.ix.scores.insight;
    if(s==null)return null;
    var parts=['洞察判断力 '+s+' 分（生活化指数·'+(c.ix.src||'')+'）'];
    var eb=c.aw;
    if(eb.records>0){parts.push('情绪日记 '+eb.records+' 次 · 可命名情绪 '+eb.avgEmo+' 个/次')}
    return {v:s,ev:parts.join(' · ')};
  },
  A3:function(c){
    var a=c.lei&&c.lei.byKey?c.lei.byKey['xingdong']:null;
    if(!a||a.score==null)return null;
    var d=a.evd||{};
    return {v:a.score,ev:'微练习启动 '+d.launch+' 项 · 最长 streak '+d.streak+' 天 · 近 7 日完成率 '+Math.round((d.rate||0)*100)+'%'};
  },
  A4:function(c){
    var s=c.ix.scores.abundance;
    if(s==null)return null;
    var parts=['生活丰盈度 '+s+' 分（生活化指数·'+(c.ix.src||'')+'）'];
    var gateEv=evalGateEv(c,'chang','场·关系场域');
    if(gateEv)parts.push('家庭协同 '+gateEv.v+' 分');
    return {v:s,ev:parts.join(' · ')};
  },
  A5:function(c){
    var g=c.ix.scores.growth,i=c.ix.scores.influence;
    var kong=evalGateEv(c,'kong','空·空间布局');
    if(g==null&&i==null&&!kong)return null;
    var vs=[g,i].filter(function(x){return x!=null});
    var avg=vs.length?vs.reduce(function(a,b){return a+b},0)/vs.length:(kong?kong.v:0);
    var parts=[];
    if(vs.length)parts.push('自我成长 '+(g==null?'—':g)+' / 社会影响力 '+(i==null?'—':i)+'（舌+意两根聚合口径）');
    if(kong)parts.push('空间秩序 '+kong.v+' 分');
    return {v:Math.round(avg),ev:parts.join(' · ')};
  },
  B1:function(c){return evalGateEv(c,'qi','气·摄入转化')},
  B2:function(c){return evalGateEv(c,'xing','形·形体流通')},
  B3:function(c){return evalGateEv(c,'shen','神·神志疏达')},
  B4:function(c){
    var r=evalGateEv(c,'chang','场·关系场域');
    if(!r)return null;
    var wh=0;try{wh=weeklyHistory().length}catch(e){}
    return {v:r.v,ev:r.ev+'；家庭周自查 '+wh+' 次'};
  },
  B5:function(c){return evalGateEv(c,'shi','时·时间节律')},
  B6:function(c){return evalGateEv(c,'kong','空·空间布局')},
  C1:function(c){return evalIxEv(c,'harmony','身心和谐','C1')},
  C2:function(c){return evalIxEv(c,'vitality','活力指数','C2')},
  C3:function(c){return evalIxEv(c,'growth','自我成长','C3')},
  C4:function(c){return evalIxEv(c,'abundance','生活丰盈度','C4')},
  C5:function(c){return evalIxEv(c,'insight','洞察判断力','C5')},
  C6:function(c){return evalIxEv(c,'influence','社会影响力','C6')},
  D1:function(c){
    
    var a=c.aw;if(!a.records||a.avgBody==null)return null;
    var bBody=evalBandOrd(a.avgBody,[0.5,1.5,2.5,99]);   
    var bNote=evalBandOrd(a.avgNote,[9,24,49,99]);        
    var ord=evalBandMin(bBody,bNote);
    return {v:Math.min(100,Math.round(a.avgBody*22+a.avgNote*2.2)),ord:ord,
            ev:'觉察记录 '+a.records+' 次 · 平均身体感觉 '+a.avgBody+' 项/次 · 平均描述 '+a.avgNote+' 字/次'};
  },
  D2:function(c){
    
    var a=c.aw;if(!a.records||a.avgEmo==null)return null;
    var ord=evalBandOrd(a.avgEmo,[0.5,1.5,2.5,99]);
    return {v:Math.min(100,Math.round(a.avgEmo*25)),ord:ord,
            ev:'情绪日记平均可命名情绪 '+a.avgEmo+' 个/次 · 有命名记录占比 '+Math.round(a.emoRecRatio*100)+'%'};
  },
  D3:function(c){
    
    var a=c.aw;if(!a.records)return null;
    var ord=(a.days21>=21)?5:evalBandOrd(a.days21,[2,6,20,99]);
    return {v:Math.min(100,Math.round(a.days21/21*100)),ord:ord,
            ev:'近 21 天有觉察记录 '+a.days21+' 天（共 '+a.records+' 次记录）'};
  },
  D4:function(c){
    
    var a=c.aw;if(!a.linkN)return null;
    var ord=evalBandOrd(a.linkAvg,[1,2,3,99]);
    return {v:Math.round(a.linkAvg/4*100),ord:ord,
            ev:'身心联动 3 题（同步/命名/识别）均值 '+a.linkAvg+' / 4'};
  },
  E1:function(c){return evalRootEv(c,'eye','眼·木')},
  E2:function(c){return evalRootEv(c,'ear','耳·水')},
  E3:function(c){return evalRootEv(c,'nose','鼻·金')},
  E4:function(c){return evalRootEv(c,'tongue','舌·火')},
  E5:function(c){return evalRootEv(c,'body','身·土')},
  E6:function(c){return evalRootEv(c,'mind','意·水·场')},
  F1:function(c){
    var h=c.hp&&c.hp.vals;if(!h)return null;
    var ks=['taiguang','shuangling','youjing'];
    var vs=ks.map(function(k){return h[k]}).filter(function(x){return x!=null});
    if(!vs.length)return null;
    var avg=vs.reduce(function(a,b){return a+b},0)/vs.length;
    return {v:Math.round(avg),ev:'本源 3 值（意识清晰/思维有序/生命热忱）均值 '+Math.round(avg)+'（'+(c.hp.src||'')+'）'};
  },
  F2:function(c){
    var h=c.hp&&c.hp.vals;if(!h)return null;
    var ks=HUNPO_KEYS.filter(function(k){return k.grp==='shenti'}).map(function(k){return k.key});
    var vs=ks.map(function(k){return h[k]}).filter(function(x){return x!=null});
    if(!vs.length)return null;
    var avg=vs.reduce(function(a,b){return a+b},0)/vs.length;
    return {v:Math.round(avg),ev:'身体能量 '+vs.length+' 系统均值 '+Math.round(avg)+'（'+(c.hp.src||'')+'）'};
  }
};
var EVAL_TANTU=[
  {kw:['睡不好','睡不着','失眠','入睡困难','多梦','易醒','睡不安','熬夜'],tg:[['D 身心觉察',['D1','D3','A1']]],sug:'先立睡眠与精力基线：连续 7 天记录入睡时长、晨起精力与身体扫描感受，再谈作息调整。'},
  {kw:['累','疲惫','没劲','乏力','精神差','犯困','提不起','透支'],tg:[['D 身心觉察',['D1','D3']]],sug:'先做身体感受描述训练（部位/性质/强度/节律），把「累」拆成可观测信号。'},
  {kw:['情绪','焦虑','烦躁','低落','易怒','emo','压力','崩溃'],tg:[['D 身心觉察',['D2','D4','A2']]],sug:'从情绪命名与身心联动切入：把「情绪」翻译成身体信号与具体场景。'},
  {kw:['孩子叛逆','孩子不听话','厌学','顶嘴','不写作业','青春期','不好好学'],tg:[['B 家道六维',['B3','B4','B5']]],sug:'家道六维·神（家庭情感）与场（家庭场域）：先看沟通与固定共处仪式，再谈规则。'},
  {kw:['夫妻','老公','老婆','伴侣','沟通','冷战','吵架'],tg:[['B 家道六维',['B3','B5']]],sug:'家道六维·神与时：建立固定的家庭时间与倾听机制，边界先于技巧。'},
  {kw:['家里吵架','老是吵架','家里乱','很乱','空间乱','东西乱','收不到','没规矩'],tg:[['A 五层能量场',['A5']],['B 家道六维',['B6','B2']]],sug:'能量场与空间秩序：环层（意义与空间）+ 家道空维（空间布局），先做物理归位与动线。'},
  {kw:['家务','分工','没人做','责任','甩锅'],tg:[['B 家道六维',['B2','B1']]],sug:'家道六维·形（家庭秩序）：把分工写成可执行清单并定期复盘。'},
  {kw:['想转运','转运','开运','运气','命理','风水','方位'],tg:[['C 生活化指数',['C4','C6']]],sug:'把「转运」落到可测维度：生活丰盈度与社会影响力，先做资产/连接/贡献三条线盘点。'},
  {kw:['想系统调养','调养','想改','整体','全面','从头'],tg:[['A 五层能量场',['A1','A5']],['C 生活化指数',['C1','C3']]],sug:'全案路径：五层能量场定主判断 → 六指数定辅证 → 家道定家庭级切面，三层同步推进。'},
  {kw:['没方向','迷茫','意义','不知道要什么'],tg:[['A 五层能量场',['A5']],['C 生活化指数',['C3']]],sug:'环层与自我成长：先定 21 天可见的小目标，让环境与目标同构。'},
  {kw:['人脉','资源','影响力','推广','生意'],tg:[['C 生活化指数',['C6','C4']]],sug:'社会影响力与生活丰盈度：把存量资源转成可见的连接与贡献。'},
  {kw:['三魂','七魄','本源','灵魂','精气神'],tg:[['F 三魂七魄',['F2']]],sug:'本源/身体能量属高敏感项：仅作参考解读，须结合探微实测与顾问面谈，不作定命。'}
];
var POST_SAFETY={emotion:{n:'自伤/自杀', q:'过去两周内，您是否出现过自伤或自杀的念头/计划？', opts:[['从未出现','none'],['偶尔闪过，无计划','risk'],['频繁出现，有计划','critical']]}, diet:{n:'进食障碍', q:'过去三个月内，您是否出现过以下情况？（多选）', opts:[['催吐（饭后主动引发呕吐）','risk'],['导泻（使用泻/灌肠）','risk'],['暴食发作（短时间内大量进食，难以控制）','risk'],['以上均无','none']]}, addiction:{n:'CAGE 物质依赖', q:'以下 4 题任一项选「是」即计 1 分，总分≥2 建议转介专科：\n①是否曾觉得需要减少饮酒/相关使用？\n②是否因别人批评饮酒/相关使用而烦恼？\n③是否对饮酒/相关使用感到过罪恶感？\n④是否有用「晨起睁眼即饮/相关使用」来稳定神经或缓解戒断？', opts:[['①是','score'],['②是','score'],['③是','score'],['④是','score'],['均否（0 分）','none']]}};
var ELDER_TIPS={
sleep:['固定起床时间比固定上床时间更有效，白天尽量不补觉','睡前一小时不看手机、不看电视，可以听点舒缓的','如果夜里频繁醒且打鼾严重，建议做一次睡眠呼吸'],
stamina:['每天固定时间走 15-20 分钟，「少量多次」比一次走很久更安全','家里卫生间加个扶手、地面防滑，比吃补品更能防住风险','饭量小就把三餐改成五小餐，保证蛋白质（蛋、奶、豆制品）'],
body:['把血压/血糖记在同一张纸上，下次线下服务时带上，比口头描述准','疼痛不要硬扛，长期忍痛会让活动量进一步下降，形成恶性循环','体重一个月内非刻意下降超过 2 公斤，建议尽早做一次'],
mood:['每周固定几次「有人陪着说话」的时间，孤独感比身体不适更影响状态','给老人安排一件能被需要的家务（择菜、浇花），比反复劝慰有用','不要把情绪低落简单理解成「老了都这样」，持续两周以上建议找专业评估'],
cognition:['把常用物品固定放在同一个位置，减少「找不到」带来的挫败感','用便签/白板写下今天的安排，比反复口头提醒更不容易起冲突','如果近事遗忘在半年内明显加重，建议到记忆相关线下服务做一次了解']
};
var CARE_RX={
mind:[
 {sku:'MP01',how:'每日 1 次 · 睡前或晨起 10 分钟：平躺闭眼，从头顶到脚底逐部位扫描，紧绷处停留 3 口呼吸，只觉察不评判',goal:'连续 7 天：肩颈紧绷发作天数下降，能更快说出「我现在哪里紧、什么情绪在憋」',retest:'第 14 天复测身心觉察，对比身体/情绪信号变化'},
 {sku:'MP03',how:'紧绷或情绪上来时随时做：4 秒吸气—7 秒屏息—8 秒呼气，循环 4 轮（约 2 分钟）',goal:'2 周后：紧绷/烦躁出现时 5 分钟内可自行缓解',retest:'复测时对比情绪信号占比是否下降'}],
sleep:[
 {sku:'MP03',how:'睡前平躺做 4 轮 4-7-8 呼吸，再做 5 分钟身体扫描放松',goal:'连续 7 天：入睡时间缩短、夜醒次数减少',retest:'第 14 天复测睡眠自查，对比最弱环节'},
 {sku:'MP07',how:'固定起床锚点＋睡前 30 分钟隔离屏幕，连续 21 天逐日打卡',goal:'节律稳定：多数天可自然醒、白天精力回升',retest:'第 21 天复测睡眠自查'}],
child:[
 {sku:'MP02',how:'与孩子每晚 5 分钟「身体情绪天气预报」：各自说一个身体感觉＋一种情绪，不打分不追问',goal:'2 周后：孩子愿主动说情绪，对抗性沟通减少',retest:'复测青少年情绪自查五维'},
 {sku:'MP08',how:'每天 10 分钟词汇联想对话：帮孩子把「烦」换成更准确的情绪词',goal:'孩子能准确命名情绪（从「烦」到「是担心还是委屈」）',retest:'复测情绪维度得分'}],
couple:[
 {sku:'MP07',how:'每周 1 次 30 分钟「不带评判的对话」：只说感受与需要，不追责；连续 4 周',goal:'争执后恢复时间缩短，能各自说出对方本周 1 个压力点',retest:'复测家庭地基·关系场域'},
 {sku:'MP01',how:'各自每日 10 分钟身体扫描，先安顿自己的神经紧张再沟通',goal:'自身紧绷下降后，对话中情绪爆点减少',retest:'复测关系评估'}],
home:[
 {sku:'MP07',how:'每天 15 分钟整理 1 个角落：杂物归位、卧室功能回归，连续 21 天',goal:'最困扰的 1 个角落恢复功能，进门紧绷感下降',retest:'复测人宅同构最低维'},
 {sku:'MP06',how:'每晚睡前 2 分钟经络拍打（肩颈/手臂外侧）微习惯',goal:'睡眠与晨起状态改善',retest:'复测居住环境气场评估'}],
finance:[
 {sku:'MP09',how:'每周 30 分钟行业信息源扫描：只收集不决策，记 3 条观察',goal:'财务输入从焦虑刷屏变为定时定量',retest:'第 30 天复测财务压力自查'},
 {sku:'MP08',how:'每日 5 分钟：把「钱不够」的模糊焦虑翻译成具体数字＋期限',goal:'焦虑变成可执行清单（至少 3 条行动）',retest:'复测财务压力自查对比'}],
career:[
 {sku:'MP09',how:'每周 30 分钟信息源扫描＋本周落地 1 个小行动',goal:'事业卡顿从「想」推进到「做」',retest:'第 30 天复测事业能量自查'},
 {sku:'MP07',how:'每日 1 个核心动作打卡（21 天习惯固化）',goal:'关键动作连续 21 天不断链',retest:'复测事业能量自查'}],
abundance:[
 {sku:'MP08',how:'每日 5 分钟词汇联想：把「不配得/匮乏」表述换成具体事实表述',goal:'丰盛观表述从情绪化转向事实化',retest:'第 30 天复测丰盛观自查'},
 {sku:'MP01',how:'每日 10 分钟身体扫描，觉察匮乏感出现的身体位置',goal:'能提前识别匮乏焦虑的身体信号并平复',retest:'复测丰盛观自查'}],
generic:[
 {sku:'MP01',how:'每日 1 次 · 10 分钟身体扫描冥想：从头到脚逐部位觉察，紧绷处多停 3 口呼吸',goal:'连续 7 天：身体紧绷与情绪积压可被自己及时识别',retest:'第 14 天复测对应自查，带着打卡记录对比'},
 {sku:'MP03',how:'每日 2 轮 4-7-8 呼吸（4 秒吸—7 秒屏—8 秒呼）',goal:'紧绷出现时 5 分钟内可自行缓解',retest:'复测对比情绪/身体信号'},
 {sku:'MP07',how:'选 1 个核心习惯（作息/运动/记录）连续 21 天打卡固化',goal:'关键习惯 21 天不断链',retest:'复测时以打卡连续天数作为「改变证据」'}]
};
var KID_BANK=[

{id:'KD01',ix:'focus',l3:'持续注意',t:'我上课或者写作业时容易走神',pt:'孩子上课或写作业时容易走神'},
{id:'KD02',ix:'focus',l3:'启动能力',t:'我明知道该去做了，却总拖着不想开始',pt:'孩子明知道该去做了，却总拖着不想开始'},
{id:'KD03',ix:'focus',l3:'记忆与条理',t:'我经常忘带东西，或者忘了要做的事',pt:'孩子经常忘带东西，或者忘了要做的事'},
{id:'KD04',ix:'focus',l3:'多动倾向',t:'我坐着的时候总想动来动去',pt:'孩子坐着的时候总想动来动去'},
{id:'KD05',ix:'focus',l3:'抗干扰',t:'一点声音或动静就能让我分心',pt:'一点声音或动静就能让孩子分心'},

{id:'KD06',ix:'mood',l3:'情绪稳定性',t:'我的情绪说变就变，自己也控制不住',pt:'孩子的情绪说变就变，很难劝住'},
{id:'KD07',ix:'mood',l3:'易激惹',t:'我最近很容易因为小事烦躁、发脾气',pt:'孩子最近很容易因为小事烦躁、发脾气'},
{id:'KD08',ix:'mood',l3:'兴趣减退',t:'以前喜欢的事，我现在提不起兴趣',pt:'以前喜欢的事，孩子现在提不起兴趣'},
{id:'KD09',ix:'mood',l3:'低落哭泣',t:'我常常觉得心里难受，想哭',pt:'孩子常常闷闷不乐，或者容易哭'},
{id:'KD10',ix:'mood',l3:'自我评价',t:'我常觉得自己不够好，什么都做不好',pt:'孩子常说「我不行」「我笨」这类话'},
{id:'KD11',ix:'mood',l3:'紧张担心',t:'我总担心一些还没发生的事，心里不踏实',pt:'孩子总担心一些还没发生的事，显得不踏实'},

{id:'KD12',ix:'energy',l3:'精力水平',t:'我总是觉得没劲儿，容易累',pt:'孩子总是没精打采，容易喊累'},
{id:'KD13',ix:'energy',l3:'入睡困难',t:'我躺在床上很久才能睡着',pt:'孩子躺在床上很久才能睡着'},
{id:'KD14',ix:'energy',l3:'睡眠时长',t:'我睡得比较晚，白天总睡不够',pt:'孩子睡得晚，早上起不来'},
{id:'KD15',ix:'energy',l3:'睡眠质量',t:'我睡觉容易醒，或者老做梦',pt:'孩子睡觉不踏实，容易醒或老做梦'},
{id:'KD16',ix:'energy',l3:'日间困倦',t:'白天我总想打瞌睡，提不起劲',pt:'孩子白天总犯困，活动一会儿就喊累'},

{id:'KD17',ix:'body',l3:'饮食',t:'我最近不太想吃东西，或者很挑食',pt:'孩子最近胃口不好，或者很挑食'},
{id:'KD18',ix:'body',l3:'疼痛不适',t:'我经常会肚子疼或者头疼',pt:'孩子经常会喊肚子疼或者头疼'},
{id:'KD19',ix:'body',l3:'免疫力',t:'我比身边同学更容易感冒生病',pt:'孩子比同龄孩子更容易感冒生病'},
{id:'KD20',ix:'body',l3:'生长发育',t:'最近我的体重或者身高变化很明显',pt:'最近孩子的体重或者身高变化很明显'},

{id:'KD21',ix:'social',l3:'社交退缩',t:'我不太想出门，也不太想见同学',pt:'孩子不太愿意出门，也不愿意见同学'},
{id:'KD22',ix:'social',l3:'同伴关系',t:'我和同学相处时经常觉得别扭、不自在',pt:'孩子和同学相处时显得别扭或不自在'},
{id:'KD23',ix:'social',l3:'上学意愿',t:'我有时会找理由不想去学校',pt:'孩子有时会找理由不想去学校'},
{id:'KD24',ix:'social',l3:'亲子冲突',t:'我和家里人经常说不到两句就吵起来',pt:'孩子和家里人经常说不到两句就吵起来'}
];
var ELDER_BANK=[

{id:'ED01',ix:'sleep',l3:'入睡困难',t:'我躺在床上很久才能睡着',kt:'老人家躺在床上很久才能睡着'},
{id:'ED02',ix:'sleep',l3:'夜间易醒',t:'我夜里总是醒，醒了就很难再睡着',kt:'老人家夜里总是醒，醒了就很难再睡着'},
{id:'ED03',ix:'sleep',l3:'早醒',t:'我天还没亮就醒了，再也睡不回去',kt:'老人家天还没亮就醒了，再也睡不回去'},
{id:'ED04',ix:'sleep',l3:'睡眠时长',t:'我每天真正睡着的时间明显不够',kt:'老人家每天真正睡着的时间明显不够'},
{id:'ED05',ix:'sleep',l3:'日间困倦',t:'白天我总是打瞌睡、没精神',kt:'老人家白天总是打瞌睡、没精神'},

{id:'ED06',ix:'stamina',l3:'乏力',t:'我总觉得身上没劲儿，走几步就累',kt:'老人家总觉得身上没劲儿，走几步就累'},
{id:'ED07',ix:'stamina',l3:'活动量',t:'我现在出门活动比以前少很多',kt:'老人家现在出门活动比以前少很多'},
{id:'ED08',ix:'stamina',l3:'腿脚平衡',t:'我走路不太稳当，腿脚不利索',kt:'老人家走路不太稳当，腿脚不利索'},
{id:'ED09',ix:'stamina',l3:'活动耐力',t:'我做点家务就气喘，得歇一歇',kt:'老人家做点家务就气喘，得歇一歇'},
{id:'ED10',ix:'stamina',l3:'食欲',t:'我最近吃饭不香，吃得比以前少',kt:'老人家最近吃饭不香，吃得比以前少'},

{id:'ED11',ix:'body',l3:'疼痛',t:'我身上经常这儿疼那儿疼',kt:'老人家身上经常这儿疼那儿疼'},
{id:'ED12',ix:'body',l3:'血压',t:'我的血压偏高，或者一直不太平稳',kt:'老人家的血压偏高，或者一直不太平稳'},
{id:'ED13',ix:'body',l3:'血糖',t:'我的血糖偏高，或者一直不太平稳',kt:'老人家的血糖偏高，或者一直不太平稳'},
{id:'ED14',ix:'body',l3:'消化排便',t:'我常常便秘，或者肠胃不舒服',kt:'老人家常常便秘，或者肠胃不舒服'},
{id:'ED15',ix:'body',l3:'呼吸',t:'我稍微活动就喘，或者夜里憋醒',kt:'老人家稍微活动就喘，或者夜里憋醒'},
{id:'ED16',ix:'body',l3:'体重变化',t:'最近我的体重变化很明显',kt:'最近老人家的体重变化很明显'},

{id:'ED17',ix:'mood',l3:'情绪低落',t:'我常常觉得心里不舒坦，高兴不起来',kt:'老人家常常闷闷不乐，高兴不起来'},
{id:'ED18',ix:'mood',l3:'兴趣减退',t:'以前爱做的事，我现在提不起兴趣',kt:'以前爱做的事，老人家现在提不起兴趣'},
{id:'ED19',ix:'mood',l3:'孤独感',t:'我常常觉得孤单，没人说话',kt:'老人家常常觉得孤单，没人说话'},
{id:'ED20',ix:'mood',l3:'无用感',t:'我觉得自己老了，没什么用了',kt:'老人家常说自己老了、没什么用了'},
{id:'ED21',ix:'mood',l3:'担心害怕',t:'我总担心身体出问题，心里不踏实',kt:'老人家总担心身体出问题，心里不踏实'},

{id:'ED22',ix:'cognition',l3:'近事遗忘',t:'刚发生的事我转头就忘',kt:'刚发生的事，老人家转头就忘'},
{id:'ED23',ix:'cognition',l3:'找词困难',t:'话到嘴边，我常常想不起要说什么',kt:'话到嘴边，老人家常常想不起要说什么'},
{id:'ED24',ix:'cognition',l3:'重复言行',t:'同一件事我会反复问、反复说',kt:'同一件事，老人家会反复问、反复说'},
{id:'ED25',ix:'cognition',l3:'定向',t:'有时候我会一下子想不起今天是几号',kt:'有时候老人家会一下子想不起今天是几号'}
];
var TW_L3_SPEC={"内在指引感知度": ["cognition", "meaning"], "思绪干扰度（反向）": ["emotion", "cognition"], "静心入定能力": ["emotion", "cognition", "resilience"], "意识清晰·生命活力意志": ["energy", "stamina", "motivation", "activity"], "生命热忱·本能平衡度": ["emotion", "diet", "addiction", "substance", "digital", "nutrition"], "收束题·自我评价": ["emotion", "meaning"], "思维有序·智慧直觉": ["cognition", "eye"], "灵性体验频率": ["meaning"], "精元管理意识": ["energy", "resilience"], "睡眠觉醒·睡眠警觉系统": ["sleep", "rhythm"], "代谢净化·消化转化系统": ["digestion", "bowel", "oral", "nutrition", "rhythm"], "生殖内分泌·生殖能量系统": ["metabolism", "weight", "hair"], "免疫防御·免疫清除系统": ["immunity", "oral"], "散结化解系统": ["pain", "headache", "posture"], "排泄净化·净化代谢系统": ["skin", "metabolism", "weight", "bowel"], "呼吸循环·呼吸节律系统": ["respiration"], "核心支持者评估": ["social", "loneliness"], "消耗性关系识别": ["social", "emotion", "loneliness"], "核心家庭状态": ["emotion", "stress"], "家族位置确认": ["meaning", "environment"], "职业定位清晰度": ["motivation", "stress"], "工作能量收支": ["stress", "energy"], "运动与身体活动": ["exercise", "activity"], "季节节律敏感度": ["seasonal"]};
var REPORT_ITEM_MICROACTION={
sleep:'今晚固定就寝锚点，睡前 30 分钟放下屏幕，记录入睡难易与夜醒次数。',
emotion:'每天挑 1 个情绪波动点，用 3 句话写下发生了什么、身体哪里紧。',
energy:'午后做 1 次 3 分钟站立拉伸，觉察精力起伏与恢复节奏。',
digestion:'每餐留 5 分钟细嚼，记一次饭后腹胀或沉重感。',
pain:'每天用 1 分钟给身上最明显的紧绷处做温热敷贴或轻揉。',
respiration:'每天 2 次腹式呼吸，每次 1 分钟，记录呼吸深浅变化。',
skin:'每天观察 1 处皮肤状态，记录干痒或泛红是否随作息波动。',
metabolism:'固定三餐时间窗，连续 3 天记录饭后 2 小时的状态。',
immunity:'每天记录一次是否易累或易着凉，连续 5 天看趋势。',
cognition:'每天做 1 次 3 分钟正念书写，记注意力集中时长。',
social:'本周主动约 1 次低压力见面，记录相处后的身体松紧。',
motivation:'每天写 1 件「今天我为自己做的小事」，重建行动感。',
meaning:'每晚记一句「今天让我安心的一个瞬间」，重建归属。',
diet:'连续 3 天记录一顿最匆忙的饭，下次提前 10 分钟开饭。',
addiction:'给手机设一段「无屏时间」，记录冲动次数与替代动作。',
environment:'每周做 1 次小环境整理，通风并挪走 1 件杂物。',
stress:'每天挑 1 个压力点，写一句「我能做的一个小调整」。',
seasonal:'记录换季时身体最敏感的部位，提前 1 周做防护。',
exercise:'固定每周 3 次 15 分钟散步，记录走后睡意变化。',
bowel:'固定晨起如厕窗口，记录是否规律与顺畅度。',
oral:'每天睡前用 1 分钟检查口腔与口气，记录变化。',
nutrition:'连续 3 天记录一顿最不均衡的饭，下次补 1 样蔬果。',
rhythm:'固定起床与入睡窗口（±30 分钟），记录白天清醒度。',
weight:'每周固定一天清晨称重并记录，不每天纠结数字。',
hair:'每周 2 次头皮放松按揉，记录掉发与作息关联。',
headache:'记录头痛发作的时间与当天睡眠，找一次诱因。',
stamina:'每天做 1 次 1 分钟深蹲或靠墙站，记录耐力变化。',
activity:'每天固定 1 段活动（散步/家务），记录后的轻松感。',
substance:'给一杯饮品设减量目标，记录替代动作与冲动。',
digital:'睡前 30 分钟离屏，记录脑子清爽与睡意变化。',
loneliness:'每周写 3 句「今天和谁有过一次真实对话」。',
eye:'每用眼 40 分钟做 1 分钟远眺，记录眼干与酸胀。',
posture:'每坐 1 小时做 1 次扩胸与肩颈放松，记录紧绷感。',
resilience:'每天记 1 次「我没被难倒的一件小事」，积累复原感。',
generic:'每天花 5 分钟觉察身体信号，记录一处最明显的感受。'
};
var WEK_ITEMS=[
{dim:'qi',mod:'生理机能层',item:'睡眠质量',q:'本周平均每晚睡够7小时吗？入睡是否困难？'},
{dim:'qi',mod:'生理机能层',item:'饮食健康',q:'三餐是否规律？是否过多摄入加工食品或外卖？'},
{dim:'qi',mod:'生理机能层',item:'运动锻炼',q:'本周是否有至少3次30分钟以上的有效运动？'},
{dim:'qi',mod:'生理机能层',item:'精力状态',q:'白天是否经常感到疲惫？午后是否严重犯困？'},
{dim:'qi',mod:'生理机能层',item:'慢性不适',q:'是否有长期忽视的头痛、胃痛、腰酸等不适？'},
{dim:'qi',mod:'能量管理层',item:'压力水平',q:'本周压力是否在可承受范围内？是否有失眠焦虑？'},
{dim:'qi',mod:'能量管理层',item:'休息质量',q:'是否有真正的休息日？还是休息时也在刷手机/操心？'},
{dim:'qi',mod:'能量管理层',item:'欲望控制',q:'是否有过度消费、熬夜、暴饮暴食等耗能行为？'},
{dim:'xing',mod:'关键关系',item:'伴侣/夫妻关系',q:'本周是否有高质量的二人时光？沟通是否顺畅？'},
{dim:'xing',mod:'关键关系',item:'亲子关系',q:'是否与孩子有深度交流？孩子是否有情绪问题？'},
{dim:'xing',mod:'关键关系',item:'家庭沟通氛围',q:'家里最近是欢声笑语多，还是争吵沉默多？'},
{dim:'xing',mod:'关键关系',item:'冲突处理',q:'本周是否有未解决的冲突？是否有人「忍着不说」？'},
{dim:'xing',mod:'关键关系',item:'长辈关怀',q:'是否联系了双方父母？老人是否有健康/情绪问题？'},
{dim:'xing',mod:'身心投射层',item:'情绪觉察',q:'是否有人长期处于焦虑/抑郁/烦躁状态？'},
{dim:'xing',mod:'身心投射层',item:'家庭情绪传染',q:'一个人的坏情绪是否会迅速蔓延到全家？'},
{dim:'shen',mod:'事业价值',item:'事业方向',q:'目前的工作/事业方向是否清晰？是否有成就感？'},
{dim:'shen',mod:'事业价值',item:'财务状态',q:'家庭收支是否平衡？是否有不必要的焦虑？'},
{dim:'shen',mod:'事业价值',item:'学习成长',q:'本周是否有学习新技能或阅读？认知是否在更新？'},
{dim:'shen',mod:'事业价值',item:'人脉资源',q:'是否有主动维护重要的人脉关系？'},
{dim:'shen',mod:'信息交互',item:'决策质量',q:'本周的家庭重大决定是否经过充分沟通？'},
{dim:'shen',mod:'信息交互',item:'信息获取',q:'是否关注了行业趋势/健康资讯/理财知识？'},
{dim:'family',mod:'家族价值',item:'家族传承',q:'是否有为子女教育/家族财富做规划？'},
{dim:'family',mod:'家族价值',item:'家庭仪式感',q:'本周是否有家庭聚餐/活动/共同仪式？'},
{dim:'family',mod:'场-时-空',item:'家居环境',q:'家中是否整洁有序？是否有需要维修/更换的物品？'},
{dim:'family',mod:'场-时-空',item:'时机把握',q:'是否有pending的重要决定迟迟未做？'}
];
const PRAC_DETAIL={
'F6':{free:3,priceNote:'43 式 · 全年跟练 · 含顾问带练 4 次',
desc:'坐着、躺着就能练的古法导引，把呼吸和动作配起来，随时可练、可打卡',
deliver:['43 式导引图谱（分 15 组 · 动作 + 呼吸节拍）','闭息呼吸法入门带练 2 次','按自查结果生成个人跟练单（8 式）','顾问每周 1 次跟练纠偏','21 天打卡与状态回顾'],
fit:['久坐少动、身上发沉','睡不沉、醒后不解乏','肩颈腰背发紧','手脚冰凉、气色偏暗','情绪憋闷、叹气多'],
avoid:['饭后 1 小时内不做闭息类式子','孕期不做腰腹挤压类式子','酒后、发热期不练','动作中出现明显不适立即停下']},
'PR1':{free:0,priceNote:'关系链重点 3 式 · 全年跟练 · 含顾问带练 1 次',
desc:'围绕关系紧绷、孤僻回弹、误会积压三类关系议题的专项导引练习包',
deliver:['关系链 3 式导引（说话留息 / 在场不离 / 事实+感受表达）','顾问带练纠偏 1 次','21 天关系觉察打卡'],
fit:['一说话就累、关系紧绷','不想见人、社交回避','话说不清、误会积压'],
avoid:['情绪激烈冲突时先不练','酒后不练']},
'PR2':{free:0,priceNote:'身体能量链重点 3 式 · 全年跟练 · 含顾问带练 1 次',
desc:'围绕数字过载、节律紊乱、环境压抑三类身体能量议题的专项导引练习包',
deliver:['身体能量链 3 式导引（无屏时间 / 固定节律 / 小环境整理）','顾问带练纠偏 1 次','21 天能量节律打卡'],
fit:['手机放不下、数字过载','昼夜颠倒、节律紊乱','回家就闷、环境压抑'],
avoid:['发热期不练','动作中明显不适立即停下']},
'PR3':{free:0,priceNote:'家庭链重点 3 式 · 全年跟练 · 含顾问带练 1 次',
desc:'围绕家庭耗能、意义断裂、代际摩擦三类家庭议题的专项导引练习包',
deliver:['家庭链 3 式导引（不评价家人 / 安心瞬间 / 我担心的是…）','顾问带练纠偏 1 次','21 天家庭氛围打卡'],
fit:['一回家就累、家庭耗能','在家找不到位置、意义断裂','代际摩擦、说不到一块'],
avoid:['激烈争执时先不练','酒后不练']}
};
const DW_SECTIONS=[
{id:'qi',n:'宅之气 · 空间能量质感',tip:'对应能量管理层——空间里看不见的流动感',items:[
{id:'qi1',n:'开窗通风后，屋里空气清新、没有滞闷感'},
{id:'qi2',n:'白天自然光充足，光线让人放松'},
{id:'qi3',n:'温度冷暖适中，待着不闷不燥'}]},
{id:'xing',n:'宅之形 · 空间结构骨架',tip:'对应生理机能层——看得见的形态与结构',items:[
{id:'xing1',n:'户型方正完整，没有让人别扭的异形角落'},
{id:'xing2',n:'走动路线顺畅，通行时不局促、不绕弯'},
{id:'xing3',n:'床与常用座位上方没有压抑感（如横梁、悬吊柜）'}]},
{id:'shen',n:'宅之神 · 空间精神气质',tip:'对应身心平衡层与感官体验层——整体的心理暗示',items:[
{id:'shen1',n:'待在里面心神安定，容易放松下来'},
{id:'shen2',n:'有「家」的归属感，而不是旅馆感'},
{id:'shen3',n:'住进来之后心里踏实，没有莫名的不安'}]},
{id:'field',n:'场 · 宏观环境',tip:'外部环境校准之一——空间之外的氛围与干扰',items:[
{id:'field1',n:'周边安静，噪音干扰少'},
{id:'field2',n:'开窗可见的景象让人放松'},
{id:'field3',n:'社区氛围与邻里关系让人安心'}]},
{id:'time',n:'时 · 时间节律',tip:'外部环境校准之二——时间维度上的感受差异',items:[
{id:'time1',n:'白天与夜晚待着都舒服'},
{id:'time2',n:'换季时身体感受没有明显波动'},
{id:'time3',n:'住得越久，状态越稳而不是越差'}]},
{id:'space',n:'空 · 空间布局',tip:'外部环境校准之三——具体方位与安排',items:[
{id:'space1',n:'床的位置让我睡得踏实'},
{id:'space2',n:'书桌或主要活动位让我能专注'},
{id:'space3',n:'常用动线上没有别扭的绕行或正对'}]},
{id:'person',n:'人的当下状态',tip:'人宅同构的另一半——居住者自身的气形神',items:[
{id:'person1',n:'最近精力还算充裕'},
{id:'person2',n:'最近睡得还算踏实'},
{id:'person3',n:'最近情绪总体平稳'}]}
];
var EB_CENTERS=[
{id:'ext',n:'左肩·外部压力',src:'来自外部的要求、期待与评判：压抑想法、委屈自己、负担沉重',keys:['合理拒绝能力','边界入侵防御能力'],m176:'合理拒绝能力、边界入侵防御能力',lv:'L4',layer:'身心投射层',relief:'边界可视化冥想，想象保护罩弹开他人情绪，练习说不',rel:['stress','resilience'],sensitive:false},
{id:'int',n:'右肩·内部压力',src:'来自内部的自我施压与苛求：替人承担、过度共情、情绪过载',keys:['付出与索取平衡度','消耗型关系识别能力'],m176:'付出与索取平衡度；消耗型关系识别能力',lv:'L3',layer:'能量管理层',relief:'每日 15 分钟「独处静音时间」，只关注自己的呼吸',rel:['emotion','energy'],sensitive:false},
{id:'throat',n:'咽喉区',src:'自我表达问题、不敢说出感觉',keys:['喉咙异物感对应情绪','自身需求表达能力'],m176:'喉咙异物感；自身需求表达能力',lv:'L4',layer:'身心投射层',relief:'哼鸣练习震动声带；朗诵诗歌或大声唱歌',rel:['social','emotion'],sensitive:false},
{id:'heart',n:'心脏中心',src:'悲伤、孤独、失望、爱的缺失',keys:['孤独感出现频率','情感联结强度'],m176:'孤独感出现频率；情感联结强度',lv:'L3',layer:'能量管理层',relief:'慈悲冥想先祝福自己；抚摸胸口说「我看见你的痛苦，我陪你」',rel:['loneliness','emotion'],sensitive:false},
{id:'fear',n:'恐惧中心',src:'不安、焦虑、害怕失控',keys:['核心内心恐惧类型','压力耐受阈值'],m176:'核心内心恐惧类型；压力耐受阈值',lv:'L2',layer:'感官体验层',relief:'5-4-3-2-1 着陆法；双脚用力踩地找回掌控感',rel:['emotion','resilience'],sensitive:false},
{id:'anger',n:'愤怒中心',src:'对他人或自己的愤怒、嫉妒',keys:['胸闷触发情绪','阴影特质接纳度'],m176:'胸闷触发情绪（未释放的愤怒）；阴影特质接纳度',lv:'L4',layer:'身心投射层',relief:'拳击、撕纸、跑步等动态释放，冷静后问「愤怒背后真正的需求」',rel:['emotion','respiration'],sensitive:false},
{id:'guilt',n:'内疚与羞耻',src:'自我批评、不配得感',keys:['自我配得感水平'],m176:'自我配得感水平',lv:'L5',layer:'身心平衡层',relief:'镜子练习「我是足够好的」；列出 5 个自己的优点',rel:['emotion','meaning'],sensitive:false},
{id:'trauma',n:'旧创伤中心',src:'过往伤害、童年创伤（需专业引导）',keys:['内在小孩识别力','代际创伤传递情况'],m176:'内在小孩识别力；代际创伤传递情况',lv:'L5',layer:'身心平衡层',relief:'安全屋想象技术；寻求专业心理咨询支持',rel:['emotion','resilience'],sensitive:true},
{id:'support',n:'支援中心',src:'缺乏资金或情感支持',keys:['核心支持系统规模','情感资源支持力度'],m176:'核心支持系统规模、情感资源支持力度',lv:'L3',layer:'能量管理层',relief:'写感恩日记；主动向信任的人请求一个小帮助，练习「接受」',rel:['loneliness','social'],sensitive:false},
{id:'reject',n:'拒绝中心',src:'被抛弃、被批评、内耗',keys:['内在小孩识别力','人际关系信任基线'],m176:'内在小孩识别力；人际关系信任基线',lv:'L5',layer:'身心平衡层',relief:'内在小孩疗愈：让成年的自己拥抱那个被批评的小孩',rel:['social','loneliness'],sensitive:false},
{id:'betray',n:'背叛中心',src:'被辜负、难以信任',keys:['人际关系信任基线','与原生家庭边界清晰度'],m176:'人际关系信任基线；与原生家庭边界清晰度',lv:'L5',layer:'身心平衡层',relief:'从信任的小事开始重建；区分「过去」与「现在」',rel:['social','resilience'],sensitive:false},
{id:'survive',n:'生存中心',src:'安全感不足、担心生存稳定',keys:['世界安全性认知','应急储备充足度'],m176:'世界安全性认知；应急储备充足度',lv:'L5',layer:'身心平衡层',relief:'赤脚踩地亲近自然；整理财务清单，用理性对抗恐慌',rel:['stress','energy'],sensitive:false}
];
var EB_PARTS_ATTR={
 jaw:{phy:['颞下颌关节','夜磨牙'],bio:['晚餐过饱','咖啡酒'],env:['冷风直吹','空调低'],psy:['忍下的怒'],eng:['胃经上扰']},
 neck:{phy:['颈椎变直','长期低头'],bio:['睡眠不足','缺拉伸'],env:['空调冷风','桌椅高'],psy:['不愿回头'],eng:['督脉受阻']},
 shoulder:{phy:['斜方肌劳','圆肩'],bio:['运动不足','恢复差'],env:['桌面高','冷气吹'],psy:['内外加压'],eng:['胆经淤堵']},
 chest:{phy:['肋间肌紧','含胸'],bio:['呼吸浅','心肺低'],env:['空气差','闷热'],psy:['悲伤孤独'],eng:['宗气不足']},
 abdomen:{phy:['腹壁紧','核心弱'],bio:['进食快','菌群乱'],env:['生冷','饮水少'],psy:['焦虑揪心'],eng:['脾胃气滞']},
 waist:{phy:['腰椎退变','腰肌劳'],bio:['体重负荷','运动少'],env:['床垫','湿冷'],psy:['缺支撑'],eng:['命门火弱']},
 hip:{phy:['臀肌失活','久坐压'],bio:['活动低','循环差'],env:['硬椅','驾驶久'],psy:['不愿前'],eng:['膀胱经滞']},
 hands:{phy:['腱鞘劳','重复动'],bio:['末梢差','营养低'],env:['寒冷','键鼠高'],psy:['控制欲'],eng:['心包经阻']},
 knee:{phy:['半月板磨','力线偏'],bio:['体重','肌力低'],env:['硬地','爬楼'],psy:['不肯屈'],eng:['胃胆经阻']},
 head:{phy:['颈源头痛','视疲劳'],bio:['睡眠差','脱水'],env:['强光','屏久'],psy:['思虑过载'],eng:['肝阳上扰']},
 back:{phy:['胸椎僵','竖脊肌劳'],bio:['久坐','呼吸浅'],env:['座椅','湿冷'],psy:['缺支持'],eng:['督脉不畅']},
 arm:{phy:['肩肘腕劳','重复负'],bio:['循环偏','恢复差'],env:['负重','温度'],psy:['放不下'],eng:['三焦不畅']},
 leg:{phy:['力线偏','静脉差'],bio:['电解质','恢复差'],env:['久站','鞋不合'],psy:['前行阻'],eng:['经下行滞']},
 foot:{phy:['足弓塌','筋膜劳'],bio:['末梢','体重'],env:['鞋不合','地硬'],psy:['不安全'],eng:['涌泉肾经']},
 eye:{phy:['久视耗神','干眼'],bio:['睡眠差','节律乱'],env:['蓝光','干燥'],psy:['不愿直视'],eng:['肝血不足']},
 ear:{phy:['耳道炎','噪声伤'],bio:['睡眠差','血压波'],env:['噪音','气压'],psy:['拒聆听'],eng:['肾虚耳鸣']},
 nose:{phy:['鼻炎','过敏'],bio:['生冷','免疫波'],env:['冷空气','花粉'],psy:['浅交往'],eng:['肺气不宣']},
 hypo:{phy:['肋间紧','胸椎弯'],bio:['不节','咖啡酒'],env:['含胸','空气差'],psy:['憋火'],eng:['肝气郁结']},
 lower:{phy:['核心弱','循环差'],bio:['生冷','菌群乱'],env:['生冷','久坐'],psy:['焦虑坠'],eng:['下焦虚寒']}
};
var EB_REDFLAG=[
 {k:'压榨性胸痛放射',t:'胸痛呈压榨感，放射至左臂、下颌或背部',act:'立即就医，不归因、不建议自行处理',kw:['压榨','胸痛','放射','左臂','下颌痛']},
 {k:'突发剧烈头痛呕吐',t:'突发剧烈头痛，或伴喷射性呕吐',act:'立即就医',kw:['剧烈头痛','喷射','呕吐']},
 {k:'单侧无力口角歪斜',t:'单侧肢体无力、口角歪斜、言语不清',act:'立即就医',kw:['肢体无力','口角歪斜','言语不清','半身']},
 {k:'持续消瘦低热',t:'不明原因持续消瘦、长期低热',act:'尽早就医排查',kw:['消瘦','低热','持续低烧']},
 {k:'红肿热痛伴发热',t:'局部红肿热痛伴发热',act:'尽早就医',kw:['红肿','热痛','红肿热']},
 {k:'夜间痛醒便血',t:'夜间痛醒、便血或黑便',act:'尽早就医',kw:['夜间痛醒','便血','黑便']},
 {k:'症状>2周加重',t:'任何症状持续两周以上且进行性加重',act:'建议就医评估',kw:['两周以上','进行性加重','越来越重']},
 {k:'孕产术后新发',t:'孕产期、术后、慢性病用药期间的新发症状',act:'先咨询主诊医生',kw:['孕产','术后','用药期间新发']}
];
var EB_LINK=[
{id:'C01',dim:'身心同步',q:'情绪发生明显变化时，您的身体是否会先出现反应（如胸闷、肩紧、胃部不适）？',min:0,max:4,opts:['从不','很少','有时','经常','总是'],key:'情绪-身体映射敏感度',chain:'身体能量链',idx:'身心和谐'},
{id:'C02',dim:'首发部位',q:'压力增大时，最先出现不适的身体部位是？',part:true,key:'情绪-身体映射敏感度',chain:'身体能量链',idx:'活力'},
{id:'C03',dim:'情绪命名',q:'身体不适时，您能否说出它对应的情绪（如委屈、愤怒、害怕）？',min:0,max:4,opts:['完全说不出','勉强','大致能','比较清楚','很清楚'],key:'未命名情绪捕捉力',chain:'身体能量链',idx:'身心和谐'},
{id:'C04',dim:'信号觉察',q:'您能否快速识别身体发出的情绪信号？',min:0,max:4,opts:['完全不能','较慢','一般','较快','很快'],key:'情绪信号觉察能力',chain:'身体能量链',idx:'身心和谐'},
{id:'C05',dim:'缓解有效',q:'缓解动作（拉伸/呼吸/书写等）后，不适感的缓解程度是？',min:0,max:4,opts:['无缓解','轻微','一般','明显','完全缓解'],key:'快速能量恢复方法',chain:'身体能量链',idx:'活力'},
{id:'C06',dim:'整体紧绷',q:'近一周，您整体的身体紧绷感程度是？',min:1,max:5,opts:['很放松','较轻','中等','较紧','很紧'],key:'身体淤堵主观感知',chain:'身体能量链',idx:'活力'},
{id:'C07',dim:'肯定语完成',q:'解码器给出的肯定语，您近一周实际默念或书写完成的程度是？',min:1,max:5,opts:['未做','偶尔','约一半','大部分','每天完成'],key:'限制性信念改写力',chain:'生命本源链',idx:'自我成长'},
{id:'C08',dim:'行动执行',q:'解码器给出的行动建议，您近一周实际执行的情况是？',min:0,max:3,opts:['未执行','一次','两三次','四次以上'],key:'执行稳定性表现',chain:'生命本源链',idx:'自我成长'}
];
var PLAIN_TERM_MAP={
 '五层能量场':'身体的五个层面',
 '五层能量场层分':'身体五个层面的分值',
 '三魂七魄':'身心的底层动力',
 '魂魄十维':'身心动力的十个方面',
 '魂魄':'身心动力',
 '本源能量':'身体的原动力',
 '身体能量':'身体的日常能量',
 '六根五蕴':'六个身心通道',
 '五蕴':'身心的五个成分',
 '换算分':'百分制分值',
 '家道六维':'家庭六个方面',
 '阈值算法':'',
 '信号项':'观察指标',
 '锚点':'评分参考点',
 '换算':'折算',
 '段位':'你所在的阶段',
 '模块得分':'这一类的得分',
 '子指数':'分项得分',
 '探微':'摸清自己的起点',
 '探微初查':'起点摸底',
 '问道':'练习与答疑',
 '日新':'每周状态回顾',
 '后置调查表':'补充问卷',
 '前置调查表':'基础问卷',
 '切面':'当时的状况',
 '赋能指数':'成长指数',
 '生活赋能指数':'成长指数',
 '三源比对':'多方印证',
 '失衡':'明显偏低',
 '偏弱':'有点偏低',
 '无数据':'还没测',
 '未自查':'还没测',
 '待提升':'可以再好一点',
 '生理机能层':'身体的运转',
 '感官体验层':'身体的感受',
 '能量管理层':'身体的能量调度',
 '身心投射层':'情绪的表达',
 '身心平衡层':'整体的平衡',
 '本源':'身体的原动力',
 '辅证':'参考',
 '主判断':'主要依据',
 '候选分':'初步分数',
 '人工校准':'顾问复核',
 '探图法':'从你说的那句话切入',
 '异常信号':'需要留意的身体感受'
};
var PLAIN_ACTION_LIB={
 juecha:{label:'觉察力',src:'关键指标：完成起点摸底 + 基础问卷 + 身体信号记录',acts:[
  {kind:'routine',t:'今晚 22:30 前放下手机',d:'把手机放到客厅充电，卧室只留一个小本子和一支笔。躺下后用 3 分钟写下今天身体的一个具体部位感觉（例如「右侧肩膀发紧」），只写部位和感觉，不写评价。'},
  {kind:'check',t:'明天午休时做 1 分钟身体扫描',d:'从头顶到脚依次问自己「这里现在是什么感觉」，答不出来就直接跳过下一个部位。全程 60 秒，重点是每天都做，不是做得准。'},
  {kind:'space',t:'本周把卧室床头清出一块空',d:'睡前 5 分钟，把床头 30 公分范围内的杂物清空，只留水杯和台灯。空间变了，下一次记录会更容易。'}
 ]},
 renzhi:{label:'认知力',src:'关键指标：报告解读 + 练习答疑 + 生活化六项自查',acts:[
  {kind:'check',t:'今晚花 15 分钟只看报告的「结论页」',d:'不要从头读。只看结论页和「我该做什么」那一段，读完用一句话写在便签上：我这周最需要改的一件事是 ___。写不出来就说明还没读懂，明天问顾问。'},
  {kind:'talk',t:'明天午休时问顾问一个问题',d:'只问一个具体问题，例如「我这个分数里，哪一项拖得最多」。问完把答案记在便签上。'},
  {kind:'routine',t:'明天晚饭后用 10 分钟做生活化六项自查',d:'按平时的真实状态填，不修饰。做完后对比上一次，找出变化最大的一项。'}
 ]},
 xingdong:{label:'行动力',src:'关键指标：已开始练习数 + 练习日覆盖率（近 7 天）',acts:[
  {kind:'practice',t:'今晚 21:00 打开练习页，只做 1 个',d:'只做 1 个练习，5 分钟以内就停。做完后在打卡里点「完成」。目标是启动，不是做满。'},
  {kind:'routine',t:'明天固定一个 5 分钟动作，绑在已有习惯后面',d:'例如「刷完牙就做 5 分钟拉伸」。绑在旧习惯后面比单靠意志力更省力。连续做 3 天再谈加量。'},
  {kind:'diet',t:'明天晚饭后全家散步 20 分钟',d:'晚饭后下楼，全家一起走 20 分钟，不看手机。走完再说一句今天各自做对的一件小事。'}
 ]},
 tiaozheng:{label:'调整力',src:'关键指标：每周状态回顾完成轮次（建议 ≥3 轮形成闭环）',acts:[
  {kind:'check',t:'本周做 1 次每周状态回顾',d:'选一个固定时间（例如周日晚上 20:00），10 分钟，对比上一次的两项：最改善的一项、最需要再调的一项，各写一句话。'},
  {kind:'practice',t:'明天把一个「做不到」的动作改小一半',d:'例如「每天运动 30 分钟」改成「每天动 10 分钟」。动作小到不会失败，先把连续性做出来。'},
  {kind:'talk',t:'今晚睡前和家人说一件你最近的调整',d:'具体到动作，例如「我最近把睡觉时间提前了半小时」。家人知道才可能配合你。'}
 ]},
 jianchi:{label:'坚持力',src:'关键指标：21 天打卡天数 + 连续天数 + 打卡断点（断点=连续记录中断）',acts:[
  {kind:'routine',t:'明早 07:30 起床后先完成今天的打卡',d:'把打卡放在起床后第一件事之前，早于洗漱和看手机。先保住一天，再谈 21 天。'},
  {kind:'check',t:'今晚 21:00 找出你最近一次打卡断点',d:'打开打卡记录，找到最后一次中断是哪一天、那天发生了什么（加班 / 生病 / 忘了）。只写事实，不写自责。断点是坚持力的关键指标，不是失败。'},
  {kind:'practice',t:'本周设一个 7 天连续目标',d:'连续 7 天、每天同一时间、同一件事，例如每晚 21:00 练习 5 分钟。第 7 天再看要不要加量。'}
 ]},
 zizhu:{label:'自主管理力',src:'关键指标：起点复评达标 + 段位升档 + 维度目标达成数',acts:[
  {kind:'practice',t:'今晚自己排一次下周的计划',d:'不看顾问，自己写三行：下周我要做的 1 件事、要在几点做、失败了怎么补。写完再决定要不要问顾问。'},
  {kind:'space',t:'明天固定一个 5 分钟的收尾动作',d:'例如睡前 5 分钟把明天要用的东西摆好（衣服、早餐、水杯）。自主管理是从「提前准备」开始的，不是从「意志力」开始的。'},
  {kind:'check',t:'本周自己看一次分数变化',d:'对比上一次与这一次的分项得分，找出变化最大的一项，并说出原因。看得懂变化，才算真的会管自己。'}
 ]},
 jiating:{label:'家庭协同力',src:'关键指标：家庭六个方面 + 家庭仪式 + 成员参与人数',acts:[
  {kind:'talk',t:'今晚睡前 5 分钟：每人轮流说一句「我今天最感谢你的一件事」',d:'一人一句，30 秒以内，不评价、不反驳。四口之家大约 2 分钟。这是本周最容易启动的家庭仪式。'},
  {kind:'routine',t:'明天晚饭后全家散步 20 分钟',d:'下楼走 20 分钟，不带手机。走完一人分享一件今天观察到的好事。'},
  {kind:'space',t:'本周和家人一起整理一个抽屉或一个角落',d:'限时 15 分钟，全家一起做，一人负责一个区域。整理完一起坐下说说感受。家庭协同力的可见证据，就是家里多了几个被整理过的地方。'}
 ]}
};

var MERIDIAN_PB={
'睡眠体感不佳':{j:'心经·肾经·心包经',x:'神门、太溪、内关、安眠、涌泉',f:'艾灸 + 穴位按摩 + 冥想',t:'心肾不交、阳不入阴'},
'情绪波动':{j:'肝经·心经·心包经·胆经',x:'太冲、神门、内关、膻中',f:'拍打 + 按摩 + 冥想 + 运动',t:'肝气郁结、心火亢盛'},
'精力透支':{j:'肾经·脾经·胃经',x:'关元、足三里、肾俞',f:'艾灸 + 泡脚 + 作息调整',t:'作息与休息不足'},
'消化不适':{j:'脾经·胃经·大肠经',x:'足三里、中脘、天枢、脾俞',f:'艾灸 + 敲打 + 饮食习惯调整 / 日常行为优化',t:'脾胃不和、运化失职'},
'疼痛不适':{j:'循行部位对应经络',x:'阿是穴 + 对应经络原穴',f:'刮痧 + 拔罐 + 艾灸 + 按摩',t:'不通则痛、不荣则痛'},
'呼吸相关体感反馈':{j:'肺经·肾经',x:'太渊、肺俞、太溪',f:'呼吸训练 + 刮痧 + 艾灸',t:'肺肾气虚、宣降失常'},
'皮肤问题':{j:'肺经·大肠经',x:'尺泽、曲池、合谷',f:'刮痧 + 泡浴 + 饮食习惯调整 / 日常行为优化',t:'肺主皮毛、风热犯表'},
'代谢相关生活状态参考':{j:'脾经·胃经·肾经',x:'足三里、关元、肾俞',f:'艾灸 + 运动 + 饮食',t:'脾肾阳虚、运化失司'},
'免疫低下':{j:'肺经·膀胱经·三焦经',x:'大椎、肺俞、合谷',f:'艾灸 + 晒背 + 刮痧',t:'卫外不固、肺脾虚弱'},
'认知模糊':{j:'心经·脾经·肾经',x:'神门、百会、太溪',f:'冥想 + 按摩 + 睡眠生活节律重建',t:'痰浊蒙窍、心肾不交'},
'社交回避':{j:'肺经·胆经',x:'太渊、风池、太冲',f:'运动 + 渐进社交 + 按摩',t:'魄弱胆虚、肺卫不固'},
'动力缺失':{j:'肾经·肝经',x:'太溪、太冲、命门',f:'艾灸 + 运动 + 作息',t:'肾志不足、肝失疏泄'},
'意义感缺失':{j:'心经·心包经·督脉',x:'神门、内关、百会',f:'冥想 + 人生叙事书写 + 晒背',t:'心神失养、阳气不升'},
'饮食偏嗜':{j:'脾经·胃经',x:'足三里、中脘、章门',f:'饮食习惯调整 / 日常行为优化 + 按摩',t:'脾胃失调、五味偏嗜'},
'成瘾倾向':{j:'心包经·肝经·肾经',x:'内关、太冲、太溪',f:'替代行为 + 运动 + 冥想',t:'神不守舍、相火妄动'},
'环境适应':{j:'肺经·膀胱经',x:'肺俞、大椎、风门',f:'艾灸 + 保暖 + 呼吸训练',t:'卫外不固、腠理不密'},
'工作压力':{j:'心经·肝经·心包经',x:'神门、太冲、内关',f:'冥想 + 按摩 + 呼吸',t:'心肝火旺、气机郁滞'},
'季节敏感':{j:'肺经·肾经·膀胱经',x:'肺俞、肾俞、大椎',f:'艾灸 + 晒背 + 保暖',t:'卫外不固、肺肾两虚'},
'运动不足':{j:'脾经·胆经',x:'足三里、阳陵泉、环跳',f:'导引 + 拍打 + 拉伸',t:'脾主四肢、胆主决断'},
'肠道不适':{j:'大肠经·脾经',x:'合谷、天枢、上巨虚',f:'按摩 + 艾灸 + 导引',t:'传导失职、脾虚湿盛'},
'口腔问题':{j:'胃经·大肠经',x:'下关、颊车、合谷',f:'按摩 + 刮痧 + 饮食',t:'胃火上炎、大肠经热'},
'营养失衡':{j:'脾经·胃经',x:'足三里、中脘、脾俞',f:'饮食习惯调整 / 日常行为优化 + 按摩 + 作息',t:'脾胃虚弱、气血生化不足'},
'作息紊乱':{j:'胆经·肝经·心经',x:'风池、太冲、神门',f:'定时作息 + 子午流注 + 按摩',t:'少阳枢机不利、阴阳失交'},
'体重波动':{j:'脾经·胃经·带脉',x:'足三里、带脉穴、天枢',f:'敲带脉 + 艾灸 + 摩腹',t:'脾虚湿盛、带脉不束'},
'毛发状态':{j:'肾经·肺经·肝经',x:'太溪、太冲、肺俞',f:'按摩 + 食疗 + 作息',t:'发为血之余、肾其华在发'},
'头痛头晕':{j:'胆经·肝经·膀胱经',x:'风池、率谷、太冲',f:'拍打 + 按摩 + 转颈',t:'少阳经气不利、肝阳上亢'},
'体能下降':{j:'脾经·肾经',x:'足三里、太溪、脾俞',f:'运动 + 艾灸 + 饮食',t:'脾主肌肉、肾主骨'},
'活动不足':{j:'脾经·胆经·膀胱经',x:'足三里、阳陵泉、委中',f:'导引 + 拍打 + 日晒',t:'脾主四肢、阳气不展'},
'物质依赖':{j:'心包经·肝经·肾经',x:'内关、太冲、太溪',f:'替代行为 + 运动 + 社群支持',t:'神不守舍、相火妄动'},
'数字过载':{j:'肝经·心经·胆经',x:'太冲、神门、风池、光明',f:'闭目养神 + 绿色疗法 + 信息减量',t:'久视伤血、肝火上炎'},
'孤独感':{j:'心经·肺经·胆经',x:'神门、太渊、膻中',f:'社群连接 + 运动 + 呼吸',t:'心肺气郁、少阳不舒'},
'视疲劳':{j:'肝经·胆经',x:'太冲、光明、风池',f:'按摩 + 护眼 + 疏肝茶',t:'肝血不足、肝火上炎'},
'体态不良':{j:'膀胱经·胆经·督脉',x:'委中、风池、命门',f:'拉伸 + 靠墙站立 + 艾灸',t:'经筋失养、督脉不挺'},
'恢复力弱':{j:'肾经·脾经·心经',x:'太溪、足三里、神门',f:'睡眠生活节律重建 + 艾灸 + 冥想',t:'脾肾不足、心神失养'}
};
var FHES_BUY_TIP='联系客服：19537956841，或者到汇啊商城去购买';
window.FHES_CHANGELOG_ARCHIVE='V5.0.24 ① fid 家庭数据模型落地（Wave 2+ 首刀）：D-08 家庭级云键统一为 wb_fhes_fid_<fid>_* 族（Gate 落 _gate/_gatehist/_gatedraft，周表落 _weekly 家庭级一份）；D-09 同步前缀白名单纳入 fid_（上云零丢失）；D-11 _famMergeGroup 补 checkins/reportsHistory 按 id 并集合并；附启动期一次性迁移 legacy fhes_gate_f_*/wb_fhes_weekly_energy → 新键族。② 顾问端家庭主索引已可经云端按 g.id 导航家庭级数据（云侧 test_id 不变）。 V5.0.23 ① 家庭授权撤回合规化（B2/G3）：doWithdrawFamilyConsent 由硬删身高/体重/疾病/诉求等字段改为置 consent_status=withdrawn 并 auditlog 留痕、原数据冻结保留（不删轨迹），配套 _smoke_v3960 同步更正为冻结保留断言。 V5.0.22 ① 快查区精简（信息架构去重）：移除「快查速览」子模块——其专项调养产品陈列与能量站方案目录完全重复（能量站覆盖 SPECIAL_SKU_IDS 全集含 B01，且按人群/成员个性化匹配、按钮更全），故零增量价值，已整体移除；「详细自查·34项」保留（逐项清单 + 引导模式 + 34 项自查综合报告为其独有能力）。 V5.0.21 ① 角色导航分层（家庭主理人工作台内容归集）：L2 家庭工作台新增二级分区（家庭总览 / 家庭数据 / 家庭行动 / 家庭报告），迁入家庭看板与家庭报告并复用既有原语（零重复实现）；个人侧家庭级只读块按 R2 开通态隐藏（非删除），新增轻引导卡与归属说明卡；订正 L2 共识视图跨容器写缺陷（抽离 famConsensusInnerHtml，根除字面量 undefined）。 V5.0.20 ① 身心觉察模块字号放大（可读性升级）：详情面板部位名（顶部 23px → 手机 21px）、层级标签 12px → 14/15px、正文各行 14px → 16/17px、本源指标折叠项 16/17px、绑定卡 14px → 17px、产品卡标题 16px → 20px + 副说明 13px → 15px，六视图 tab 按钮 15px + 横向可滚动（overflow-x:auto），数据与交互零变更，不影响其余模块。 V5.0.19 ① 测评页沉浸单题视觉层（借鉴微信小程序「健康测评」蓝白单题版式）：蓝色渐变舞台卡 + 白色内卡；题干升级为大字双色（黑色主体 + 蓝色关键词，题干主体自动高亮首个核心短语）；选项改为浅蓝无边框大块（触控高度≥48px）+ 蓝色单选圈；左上「区块名 题序/总数」、右上「‹ 上一题」、底部蓝色主按钮「下一题」；桌面端题干 28px / 手机端 24px，单屏可完成作答。 V5.0.18 ① 家庭连接请求记录（我发出的请求 / 收到的请求）不再恒为 0：famLinks 随家庭 store 与云端家庭 blob 双向透传（本地 store 重建保留 + 云端并集合并 outgoing/decisions）。② 手机号已是该家庭成员时提示「您已经是这个家庭成员」（邀请家人 / 申请加入两条路径）+ 待处理重复请求拦截 + 手机号归一（+86 与分隔符）。 V5.0.17 ① 手机端验证码登录/注册「云端未就绪」处置（WorkBuddyCloud SDK 由 jsdelivr @dev CDN 改为同源本地自托管 workbuddy-cloud-sdk.js，消除国内移动网络 jsdelivr 不可达导致 SDK 未加载、fhesCloud() 返 null、OTP 登录被拦截）. V5.0.16 ① 家庭连接：邀请家人 / 加入家庭（按手机号跨用户检索 + 双方同意握手，复用现有 /api/users 目录，零新增后端表）. V5.0.15 ① 未成年/周自查类自测解锁自查报告（quizSelfReportUnlocked 增 weeklyHistory/睡不好/青少年情绪守护 解锁信号；自查报告末尾附家能量周自查自测报告段）. V5.0.14 ② R×S 阶段货架上线（角色×阶段 12 组合 + PR/MP 补挂 + P1/P2/P7→R2 门控）。V5.0.13 ② 解决方案 Hub 去重重构（六卡仅保留合成建议语 + 一键展开下方对应抽屉的引导，不再内嵌与抽屉重复的完整渲染；⑥ 转介文案更克制）。V5.0.11 创业者工作台「解决方案」6 模块落地（① 事业-健康平衡方案 / ② 风险缓释 R001-R008 / ③ 财富创造行动包 / ④ 生态位定位建议 / ⑤ 深度测评洞察报告 / ⑥ 顾问转介入口；合成既有双轴·风险·财富·生态位·深度测评数据，纯行动觉察不越界医疗/投资）。V5.0.10 角色体系通顺化（① 角色中心 L2/L3「去开通」改直连授权码通道；③ 创业者一级 tab 随激活身份动态切换：个人隐藏，家庭/创业/顾问显示对应目录）。V5.0.9 创业者工作台升为顶层 tab（与快查/探微/能量站/家主页同级·主界面聚焦创业心力测评·其余六区块改为抽屉按钮展开·事业健康红线去除内部内容语言，改为专业客户视角表述）。V5.0.8 四角色独立工作台（L1 个人/L2 家庭/L3 创业/L4 服务者 各自独立全屏覆盖页·页内定位不改同步链·「我的」改为角色中心入口+探索其他产品引导·复用既有工作台函数·roleSwitchTo 改开覆盖层）。V5.0.7 角色登录与资质识别落地（登录自动识别角色·首登四选一·L2 家庭主理人/L3 创业者/L4 咨询师 凭角色授权码解锁·家庭与创业者并行可同时持有·顾问端收回码即关入口·登录后直达角色专属工作台并记忆上次页；角色授权码云端核验、跨冷启动 fail-closed、码通道只进判定层不落 fhesLevelState；L4 双通道 OR 与 SVC_GRANT_MEM 并存）。V5.0.6 L3 FBIN 深度创业题库落地（FBIN 深度创业题库 136 题·顾问端导出/导入人工更新·客户端普通测评+深度测评双模式·深度分回灌创业生态位视图与平衡红线，不覆盖普通基线）。V5.0.5 L4 服务者操作台 SVC 台 UI 落地（#svcWorkbench 四模块：执业身份 readonly / 服务包脱敏聚合 clients_agg / 自有履历可写登记 / 合规自检零付费；canShowSvc 闸门 fail-closed；svc/SVC_ 命名域隔离）。V5.0.4 L3 自助解锁后门封堵（R1 同源可写·引入带签名 l3Commit 承诺·仅 G4 角色意向确认可写·裸 evStore 字段不再解锁 L2/L3）。V5.0.3 L4 服务者操作台授权通道与后门封堵（信任根切换·键域隔离·fail-closed TTL·顾问端同批升 V5.0.3 承载放行写侧）。V5.0.2 L3 创业者工作台落地（内容迁移+可见性过滤+双轴透支预警/风险决策树/B01 旅程/财富行动建议；P2 生态位视图与平衡红线以桩占位待 D1/D2；复用既有双轴/财富/B01/风险树原语，零新增孤立状态键）。V5.0.1 L2 家庭工作台落地（内容迁移+可见性过滤+六模块：成员管理/家庭总览红旗看板/任务分派/共识视图/合并报告/代答监护；B01 创业赋能门禁 L3+；canShowLevel 接入导航与 SKU）。四类客户架构 V5.0 大版本：客户端 G4 落地 + 客户端/顾问端同步升 5.0';

/* ===== FHES 数据可靠性 B 档 (C1/C2/E1) 修复助手 · V5.0.56 =====
 * 外置动机：客户端资产闸 1,850,000 B，改前余量仅 1,469 B，三项修复内联无处安放。
 * 本块为经典脚本顶层声明：rx-shelf 由 :551 先加载，主脚本 :556 后执行；
 * HTML 内原 selfCloudData / syncStageReportsCloud / pushSelfCloud 定义已删除，
 * 故调用点（裸名全局）在运行时解析到此处的外置修复版。
 * 外置函数体只引用主脚本顶层全局，不得引入同名局部变量遮蔽。
 */

/* ---------- C2：持久待同步队列（挂 window.FHES_DR） ---------- */
(function(){
var MAX_TRIES=3; // 最多自动重试 3 次，超限保留队列但停止自动重试
function qkey(){try{var n=(typeof cloudUid==='function'&&cloudUid())||(typeof entNid==='function'&&entNid())||'';return 'wb_fhes_u_'+n+'_writepending'}catch(e){return 'wb_fhes_u__writepending'}}
function readQ(){try{var a=JSON.parse(localStorage.getItem(qkey())||'[]');return (a&&Object.prototype.toString.call(a)==='[object Array]')?a:[]}catch(e){return []}}
function writeQ(a){try{localStorage.setItem(qkey(),JSON.stringify(a||[]));return true}catch(e){return false}}
function enqueue(path,obj){try{
  var q=readQ(),sig=JSON.stringify([path,obj]);
  for(var i=0;i<q.length;i++){try{if(JSON.stringify([q[i].path,q[i].body])===sig)return q.length}catch(e){}}
  q.push({path:path,body:obj||{},at:Date.now(),tries:0}); // 仅 path/body/at/tries，不含凭据
  writeQ(q);return q.length;
}catch(e){return 0}}
function size(){try{return readQ().length}catch(e){return 0}}
function flush(){try{
  var q=readQ();if(!q.length)return Promise.resolve(0);
  var left=[],done=0,idx=0;
  function post(e){try{
    return (typeof fhesAiUserToken==='function'?fhesAiUserToken():Promise.resolve('')).then(function(tok){
      var h={'Content-Type':'application/json'};if(tok)h['x-fhes-user-token']=tok;
      var url=(typeof _relayUrl==='function')?_relayUrl(e.path):e.path;
      return fetch(url,{method:'POST',headers:h,body:JSON.stringify(e.body||{})}).then(function(r){
        if(!r||!r.ok)throw 0;
        done++;return true;
      });
    }).catch(function(){return false});
  }catch(err){return Promise.resolve(false)}}
  function next(){if(idx>=q.length){writeQ(left);return Promise.resolve(done)}
    var e=q[idx++],tries=Number(e.tries)||0;
    if(tries>=MAX_TRIES){left.push(e);return next()}
    // 指数退避：第 1 次立即、第 2 次 500ms、第 3 次 1000ms（上限 4s）
    var wait=tries===0?0:Math.min(500*Math.pow(2,tries-1),4000);
    return new Promise(function(res){setTimeout(res,wait)}).then(function(){return post(e)}).then(function(ok){
      if(!ok){e.tries=tries+1;left.push(e)}return next();
    });
  }
  return next();
}catch(e){return Promise.resolve(0)}}
window.FHES_DR={enqueue:enqueue,flush:flush,size:size};
})();

/* ---------- C1 / E1：三函数修复版（原 HTML 定义已删除） ---------- */
var SELF_SIZE_HARD=1000000;    // 1MB 阈值：JSON.stringify 后 UTF-8 实际字节口径
var RPT_CLOUD_BUDGET=520000;   // 报告云预算口径不变
var SELF_CHUNK_BYTES=500000;   // 分片块 UTF-8 字节上限 500KB（≤1MB 阈值一半，给 relay 合并与 header 留余量）

/* UTF-8 字节长度：TextEncoder 优先，缺失时用码元手工兜底（代理对计 4 字节） */
function _utf8Len(s){try{if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(s).length}catch(e){}var n=0;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);if(c<0x80)n+=1;else if(c<0x800)n+=2;else if(c>=0xD800&&c<=0xDBFF&&i+1<s.length&&s.charCodeAt(i+1)>=0xDC00&&s.charCodeAt(i+1)<=0xDFFF){n+=4;i++}else n+=3}return n}

/* 按 isSyncKey 分组拆块：data[k] 与其 mkts[k] 必须落在同一块；单键 value 超过块上限时独占一块（字符串不可再切） */
function _selfChunks(data,kts){
var keys=Object.keys(data||{}).sort(),out=[],cur={},ck={},size=2;
function flush(){if(Object.keys(cur).length){out.push({data:cur,kts:ck});cur={};ck={};size=2}}
for(var i=0;i<keys.length;i++){
  var k=keys[i],v=data[k],ik={};ik[k]=v;
  var add=_utf8Len(JSON.stringify(ik))+1;
  if(kts&&kts[k]!==undefined){var km={};km[k]=kts[k];add+=_utf8Len(JSON.stringify(km))+1}
  if(size+add>SELF_CHUNK_BYTES&&Object.keys(cur).length)flush();
  cur[k]=v;if(kts&&kts[k]!==undefined)ck[k]=kts[k];size+=add;
}
flush();return out.length?out:[{data:{},kts:{}}];
}

/* C1-part1：不再因体积静默 return null；全量数据照常返回，拆块在 pushSelfCloud 内完成 */
function selfCloudData(){
var u=curUser();if(!u)return null;
var nid=cloudUid()||(u&&u.id)||'';var data={};
try{
for(var i=0;i<localStorage.length;i++){
var k=localStorage.key(i);
if(k&&isSyncKey(u,k)&&k!==KEYS.archives&&k!==KEYS.keyts&&k!==KEYS.selfTs){try{data[k]=localStorage.getItem(k)}catch(e){}}
}
}catch(e){}
return data;
}

/* E1：原子替换——先写 temp 键，全写成功后覆盖正式键并删 temp；中途失败留 temp，下次进入先恢复 */
function syncStageReportsCloud(){
try{rptAutoGrantIfEntitled()}catch(e){}
var u=curUser();if(!u)return 0;
var pre=PREFIX+'u_'+entNid()+'_rpt_';var n=0;
try{
/* 恢复分支：上次原子替换中断（temp 已写、正式键未更新）→ 先把 temp 提交为正式键 */
var tks=[];
for(var j=localStorage.length-1;j>=0;j--){var tk=localStorage.key(j);if(tk&&tk.indexOf(pre)===0&&tk.slice(-5)==='__new')tks.push(tk)}
tks.forEach(function(tk){try{var tv=localStorage.getItem(tk);if(tv!==null)localStorage.setItem(tk.slice(0,-5),tv)}catch(e){}try{localStorage.removeItem(tk)}catch(e){}});

var base=0;try{base=JSON.stringify(selfCloudData()||{}).length}catch(e){base=0}
var budget=RPT_CLOUD_BUDGET,room=(SELF_SIZE_HARD-80000)-base;
if(budget>room)budget=room;
if(budget<20000)return 0;  /* E1 最小修复：删除循环已移出早退之前——预算不足时旧报告完整保留 */
var seen={},used=0,ms=[],omitted=[];
try{famStore().groups.forEach(function(g){(g.members||[]).forEach(function(m){if(m&&m.id&&!seen[m.id]){seen[m.id]=1;ms.push(m)}})})}catch(e){}
try{ms.sort(function(a,b){var ai=(a&&a.id==='me')?1:0,bi=(b&&b.id==='me')?1:0;if(ai!==bi)return bi-ai;return (rptLastTsOf(b.id)||0)-(rptLastTsOf(a.id)||0)})}catch(e){}
var pending=[];
ms.forEach(function(mm){
var ck=u.id+'@'+mm.id,sig=_rptSigOf(mm.id),hit=_rptHtmlCache[ck];
var rAll=(hit&&hit.sig===sig)?hit.r:rptStageReportHtml(mm.id);
_rptHtmlCache[ck]={sig:sig,r:rAll};
if(!rAll||!Object.keys(rAll).length)return;
var r={};
RPT_STAGES.forEach(function(s){if(rptConsentGet(mm.id,s.k)&&rAll[s.k])r[s.k]=rAll[s.k]});
if(!Object.keys(r).length)return;
var val=JSON.stringify({v:1,mid:mm.id,ts:Date.now(),name:(mm.id==='me')?(u.name||''):(mm.name||''),r:r});
if(used+val.length>budget){omitted.push({mid:mm.id,bytes:val.length});return;}
used+=val.length;
pending.push({key:pre+mm.id,tmp:pre+mm.id+'__new',val:val});
});
if(!pending.length)return 0;  /* 无报告内容：旧报告完整保留 */
var wrote=0;
for(var w=0;w<pending.length;w++){try{localStorage.setItem(pending[w].tmp,pending[w].val);wrote++}catch(e){}}
if(wrote!==pending.length){pending.forEach(function(p){try{localStorage.removeItem(p.tmp)}catch(e){}});return 0} /* 中途失败：只清本次 temp，正式键与旧值一律不动 */
pending.forEach(function(p){
  try{var tv=localStorage.getItem(p.tmp);if(tv!==null){localStorage.setItem(p.key,tv);localStorage.removeItem(p.tmp);n++}}catch(e){}
});
/* 清理已不在成员集合的陈旧报告键（仅此刻清理，全程无"旧已删新未写"空窗；temp 保留供下次恢复） */
var keep={};pending.forEach(function(p){keep[p.key]=1});
for(var d=localStorage.length-1;d>=0;d--){var dk=localStorage.key(d);if(dk&&dk.indexOf(pre)===0&&dk.slice(-5)!=='__new'&&!keep[dk]){try{localStorage.removeItem(dk)}catch(e){}}}
if(omitted.length){try{save(KEYS.rptOverflow,{at:Date.now(),omitted:omitted})}catch(e){}}
}catch(e){}
return n;
}

/* C1-part2 + C2 消费触发：按 isSyncKey 分组拆块，全部块成功才写 selfTs；失败块已由 apiPost 入队 */
function pushSelfCloud(){
try{if(window.FHES_DR&&typeof window.FHES_DR.flush==='function')window.FHES_DR.flush()}catch(e){}
var u=curUser();if(!u||!cloudReady())return;
if(!_selfPulled)return;
try{syncAsmtCloudKeys()}catch(e){}
try{syncStageReportsCloud()}catch(e){}
var local=selfCloudData();if(!local||!Object.keys(local).length)return;
  var _nid=cloudUid()||u.id;
  var ph=(qtAcctState()&&qtAcctState().phone)||(u&&u.phone)||'';
  if(!_nid&&!ph)return;
  if(!_nid&&ph){ try{ var _u=(window.__LAST_CLOUD_USERS__)||null; var _p=normPhone(ph); if(_u)Object.keys(_u).forEach(function(k){ if(!_nid&&normPhone((_u[k]||{}).phone)===_p) _nid=k; }); }catch(e){} }
  var ts=Date.now();
  apiGet('/api/users').then(function(users){
var rec=users&&(users[_nid]||users[u.phone]||users[u.id]);
var sd=rec&&rec.selfData;
var cloudData=(sd&&sd.data)||{};
var blobTs=(sd&&sd.ts)||0;
var localKts=_ktsRead();
var _ck=(sd&&sd.kts)||{}, _dirty=false;
for(var _l in local){ if((localKts[_l]||0)>(_ck[_l]||0)){_dirty=true;break} }
if(!_dirty){ for(var _s in local){ if(policyOf(_s)==='snapshot'&&cloudData[_s]===undefined){_dirty=true;break} } }
if(!_dirty)return null;
var ar=arbitratePush(local,_ktsRead(),cloudData,sd?sd.kts:null,blobTs);
/* 阈值按 JSON.stringify 后 UTF-8 实际字节判定（TextEncoder），不再用 JS .length（UTF-16 码元会低估中文 3×） */
var fullBytes=_utf8Len(JSON.stringify({id:_nid,selfData:{ts:ts,data:ar.merged,kts:ar.mkts},phone:ph||undefined}));
var chunks=fullBytes>SELF_SIZE_HARD?_selfChunks(ar.merged,ar.mkts):[{data:ar.merged,kts:ar.mkts}];
var tasks=chunks.map(function(c){
var body={id:_nid,selfData:{ts:ts,data:c.data,kts:c.kts}};
if(ph)body.phone=ph;
return apiPost('/api/user/'+_nid,body).then(function(r){
  if(!r)throw new Error('self chunk POST failed'); /* apiPost 失败已入 FHES_DR 持久队列 */
  return r&&r.json?r.json():null;
});
});
return Promise.all(tasks).then(function(dlist){
  /* 保留 A 档 C4 授时链：所有块 serverTs 取 max 写 _ktsRead */
  var s=0;(dlist||[]).forEach(function(d){var v=Number(d&&d.serverTs)||0;if(v>s)s=v});
  if(!s)return;
  var lk=_ktsRead(),u2=false,p;
  for(p in ar.merged)if((lk[p]||0)<s){lk[p]=s;u2=true}
  if(u2)_ktsWrite(lk)
});
}).then(function(){save(KEYS.selfTs,ts)}).catch(function(){});
}
