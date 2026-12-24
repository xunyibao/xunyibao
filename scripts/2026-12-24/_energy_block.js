var FE_DISCLAIM="仅为生活方式自我观察参考，不构成医学或心理诊断。";
var FE_BATT=[{v:100,n:"满电",d:"醒来神清气爽，脑子转得快"},{v:60,n:"正常",d:"能干活，偶尔需要提神"},{v:30,n:"低电量",d:"下午三点开始犯困，开会走神"},{v:10,n:"关机边缘",d:"情绪紧绷、不想说话，效率明显下降"}];
var FE_DRAIN=[{n:"决策消耗",p:"约30%",d:"一天开多个会、频繁拍板"},{n:"情绪消耗",p:"约25%",d:"团队、客户与外部压力起伏"},{n:"身体消耗",p:"约25%",d:"久坐、应酬、睡眠不足"},{n:"无效消耗",p:"约20%",d:"反复确认、纠结小事、无目的刷屏"}];
var FE_QUAD=[
{k:"sleep",ic:"🌙",n:"睡眠",core:"看「恢复得深不深」，不只是「躺了多久」",
tasks:["晚上11点前把手机放客厅充电（放远，不是静音）","固定起床时间（含周末，误差尽量小）","记录：这周有几天做到了？"],
tiers:[["偏短","醒来仍容易发沉","白天常靠硬撑"],["基本够","白天尚可","午后易犯困"],["较充足","能支撑一天状态","思路较清楚"],["很充足","醒来清爽","整体状态更稳"]],
why:"把手机放远、起床时间固定，作息节律更容易稳住，醒来通常更清爽。"},
{k:"diet",ic:"🍵",n:"饮食",core:"进食节奏平稳，白天的状态也更平稳",
tasks:["早餐加一份蛋白质（鸡蛋/牛奶/豆浆），减少精制主食","午餐后先缓步走一走再工作","应酬时每杯酒配一杯水"],
why:"早餐搭配蛋白质、餐后缓步，上午的状态起伏通常更小。"},
{k:"move",ic:"🚶",n:"运动",core:"碎片化活动优先，比周末突击更容易坚持",
micro:[["上午10点","起身接水、拉伸肩颈","3分钟","缓解久坐僵硬"],["午餐后","缓步快走","10分钟","让午后更稳"],["下午3点","爬楼梯代替电梯","5分钟","替代硬撑提神"],["晚上回家","睡前放松或慢呼吸","10分钟","帮助安静下来"]],
tasks:["选一个最容易坚持的微活动，每天做","记录：做完后，下午的状态有变化吗？"],
why:"少量多次的活动更容易坚持，做完下午通常更有精神，比靠硬撑更稳。"},
{k:"emotion",ic:"🌬",n:"情绪",core:"不追求「不生气」，练的是「快恢复」",
steps:["识别：我现在是什么情绪？（紧绷/焦虑/委屈/无力）","暂停：慢呼吸5次，先不急着回应消息","转移：起身走动5分钟，或喝口水"],
tasks:["遇到「上头」的事，先慢呼吸5次再回应","记录：这周有几次「上头」？缓一缓后反应有变化吗？"],
why:"先缓一缓再回应，情绪更容易平复，也给自己留一点余地。"}];
var FE_CURVE=[["6-9am","上升期","重要决策、深度工作","刷手机、回消息"],["9-12am","高峰期","核心业务、客户沟通","行政琐事"],["12-2pm","下降期","午餐+缓步+小憩","重要会议"],["2-5pm","次优期","常规工作、团队沟通","需要创意的工作"],["5-8pm","低谷期","应酬、轻松事务","重大决策"],["8-11pm","恢复期","家庭时间、阅读","加班、刷屏"]];
var FE_WK=[["周一","11点前手机放客厅","早餐加鸡蛋","午后快走10分钟","深呼吸5次再回应"],["周二","固定7点起床","午餐后散步","爬楼梯5层","遇到上头先暂停"],["周三","11点前手机放客厅","应酬每杯酒配水","午后快走10分钟","睡前放松10分钟"],["周四","固定7点起床","早餐加牛奶","爬楼梯5层","深呼吸5次再回应"],["周五","11点前手机放客厅","午餐后散步","午后快走10分钟","遇到上头先暂停"],["周六","自然醒不晚于9点","正常饮食","陪家人散步30分钟","不聊工作"],["周日","11点前手机放客厅","准备下周早餐","休息或轻度活动","复盘本周情绪"]];
var FE_SCENE=[
{n:"场景A · 昨晚应酬后今天状态差",no:["硬撑着开重要会","靠提神饮品硬顶"],yes:["注意补水、清淡饮食","中午小憩20分钟（别超过30分钟）","下午只做不太费脑的事","晚上早点休息，别报复性熬夜"],tip:"状态恢复需要时间，今天别硬撑。"},
{n:"场景B · 连续加班后脑子转不动",no:["继续加班硬撑","靠奶茶/甜食顶神"],yes:["立刻停下，起身走动10分钟","吃一份蛋白质小食（坚果/鸡蛋/酸奶）","条件允许时午休20分钟","晚上早点收工"],tip:"脑子转不动多半是累过了，补点能量、歇一会儿，比继续硬撑更有帮助。"},
{n:"场景C · 重要会议前紧张",no:["反复演练越练越紧","喝提神饮品"],yes:["慢呼吸4-7-8法：吸气4拍、屏息7拍、呼气8拍，重复3次","喝温水","会前10分钟不看手机，闭目静一静"],tip:"慢呼吸帮助身心安静下来，再进场通常更稳。"},
{n:"场景D · 晚上睡不着、脑子停不下来",no:["刷手机","强迫自己睡"],yes:["起身离开卧室，到客厅坐10分钟","做「身体扫描」：从脚趾到头顶依次留意放松","约20分钟仍睡不着，起来看纸质书"],tip:"失眠容易陷入「睡不着→更焦虑→更睡不着」的循环，先离开床，比强迫自己睡更有帮助。"}];
var FE_SOS=[["下午犯困","快走10分钟 / 爬楼梯5层","提神饮品 / 甜食"],["情绪上头","慢呼吸5次 / 起身走动","马上回应 / 发消息"],["睡不着","离开床 / 身体扫描放松","刷手机 / 强迫自己睡"],["应酬后","补水 / 中午小憩20分钟","硬撑 / 继续喝"],["脑子转不动","补一份蛋白质 / 午休20分钟","继续加班 / 靠甜食"]];
var FE_SCORE=[{k:"wake",n:"早晨醒来状态",lo:"不想起",hi:"神清气爽"},{k:"pm",n:"下午精力水平",lo:"犯困明显",hi:"还能再战"},{k:"mood",n:"情绪稳定性",lo:"一点就着",hi:"心平气和"},{k:"dec",n:"决策清晰感",lo:"脑子发沉",hi:"思路清楚"}];
var FE_METRIC=[{k:"sleepH",n:"平均睡眠时长",u:"小时",goal:"≥ 7",ok:function(v){return Number(v)>=7}},{k:"deepMin",n:"深睡时长（可凭设备或主观感受记录）",u:"分钟",goal:"≥ 60",ok:function(v){return Number(v)>=60}},{k:"micro",n:"微活动次数",u:"次",goal:"≥ 5",ok:function(v){return Number(v)>=5}},{k:"upset",n:"情绪「上头」次数",u:"次",goal:"≤ 2",ok:function(v){return Number(v)<=2}}];

function feKey(m){return "fhes_energy_mgmt_"+(m||"me")}
function feLoad(m){try{return load(feKey(m))||{}}catch(e){return{}}}
function feSave(m,o){try{save(feKey(m),o)}catch(e){}}
function feEsc(x){return String(null==x?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
function feBadge(on){return on?"✓":"○"}
window.fhesEnergyAct=function(kind,a,b){
var m=(typeof activeSubject==="function"?activeSubject():"me")||"me",o=feLoad(m);
if("bat"===kind){o.bat=Number(a)}
else if("task"===kind){o.task=o.task||{};var tk=a+"_"+b;o.task[tk]=!o.task[tk]}
else if("check"===kind){o.check=o.check||{};var ck=a+"_"+b;o.check[ck]=!o.check[ck]}
else if("score"===kind){o.score=o.score||{};o.score[a]=Number(b)}
else if("metric"===kind){o.metric=o.metric||{};o.metric[a]=(""===b||null==b)?null:Number(b)}
feSave(m,o);var box=document.getElementById("fhesEnergyBody");if(box)box.innerHTML=fhesEnergyHtml(m)};

function fhesEnergyHtml(m){
var o=feLoad(m),h="";
h+='<div style="font-size:12px;color:var(--text-light);line-height:1.7;margin-bottom:10px">把精力当成「电量」来看，不谈道理，只做能落地的观察与小动作。以下全部为自我记录，仅存在本机浏览器，不进入健康评估结论。</div>';
h+='<div style="font-weight:700;margin:6px 0 6px">① 精力账户 · 今日电量</div>';
h+='<div style="font-size:12px;color:var(--text-light);margin-bottom:6px">目标不是「永远满电」，是「别让电量掉到关机边缘」。点选今天的状态：</div>';
h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">';
FE_BATT.forEach(function(b){var on=o.bat===b.v;
h+='<div onclick="fhesEnergyAct(\'bat\','+b.v+')" style="border:1px solid '+(on?"#0E7490":"#E2E8F0")+";background:"+(on?"#F0FDFA":"#fff")+';border-radius:10px;padding:9px 10px;cursor:pointer">';
h+='<div style="font-weight:700;color:'+(on?"#0E7490":"#334155")+'">'+b.v+"% · "+feEsc(b.n)+(on?" ✓":"")+"</div>";
h+='<div style="font-size:12px;color:#64748B;margin-top:3px">'+feEsc(b.d)+"</div></div>"});
h+="</div>";
h+='<div style="font-size:12px;margin:8px 0 4px;font-weight:600">电量常去哪了（经验性分类，仅作自我觉察，非测量值）</div>';
h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">';
FE_DRAIN.forEach(function(d){h+='<div style="border:1px solid #E2E8F0;border-radius:10px;padding:9px 10px;background:#F8FAFC">';
h+='<div style="font-weight:700;color:#334155">'+feEsc(d.n)+' <span style="color:#0E7490">'+feEsc(d.p)+"</span></div>";
h+='<div style="font-size:12px;color:#64748B;margin-top:3px">'+feEsc(d.d)+"</div></div>"});
h+="</div>";
h+='<div style="font-size:12px;color:#64748B;margin-top:6px">前两项难以消除，后两项更有可能优化。</div>';

h+='<div style="font-weight:700;margin:16px 0 6px">② 精力管理四象限 · 本周任务</div>';
FE_QUAD.forEach(function(q){
h+='<details class="home-detail-drawer" style="margin-bottom:8px"><summary style="font-weight:700;color:#0E7490">'+q.ic+" "+feEsc(q.n)+"（"+feEsc(q.core)+'）<span class="hdd-chev">▾</span></summary><div style="padding:10px 12px">';
if(q.tiers){h+='<div style="font-size:12px;color:#475569;margin-bottom:6px">恢复感分档（仅主观感受参考）</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px">';
q.tiers.forEach(function(t){h+='<div style="border:1px solid #E2E8F0;border-radius:8px;padding:7px 9px;background:#fff"><b>'+feEsc(t[0])+"</b>";
h+='<div style="font-size:12px;color:#64748B;margin-top:2px">'+feEsc(t[1])+" / "+feEsc(t[2])+"</div></div>"});h+="</div>"}
if(q.steps){h+='<div style="font-size:12px;color:#475569;margin-bottom:6px">情绪恢复三步法</div>';
q.steps.forEach(function(st,i){h+='<div style="font-size:13px;color:#334155;margin-bottom:3px">'+(i+1)+". "+feEsc(st)+"</div>"})}
if(q.micro){h+='<div style="font-size:12px;color:#475569;margin-bottom:6px">微活动时段表</div>';
h+='<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">';
h+='<tr style="background:#F0FDFA"><th style="text-align:left;padding:6px;border:1px solid #E2E8F0">时段</th><th style="text-align:left;padding:6px;border:1px solid #E2E8F0">微活动</th><th style="text-align:left;padding:6px;border:1px solid #E2E8F0">时长</th><th style="text-align:left;padding:6px;border:1px solid #E2E8F0">体感方向</th></tr>';
q.micro.forEach(function(r){h+="<tr>"+r.map(function(c){return'<td style="padding:6px;border:1px solid #E2E8F0;color:#334155">'+feEsc(c)+"</td>"}).join("")+"</tr>"});h+="</table></div>"}
h+='<div style="font-size:12px;color:#475569;margin:8px 0 4px;font-weight:600">本周任务（点选打卡）</div>';
q.tasks.forEach(function(t,i){var on=!!(o.task&&o.task[q.k+"_"+i]);
h+='<div onclick="fhesEnergyAct(\'task\',\''+q.k+'\','+i+')" style="display:flex;gap:8px;align-items:flex-start;border:1px solid '+(on?"#A7F3D0":"#E2E8F0")+";background:"+(on?"#F0FDF4":"#fff")+';border-radius:8px;padding:7px 9px;margin-bottom:5px;cursor:pointer"><span style="color:#0E7490;font-weight:700">'+feBadge(on)+"</span>";
h+='<span style="font-size:13px;color:#334155;line-height:1.5">'+feEsc(t)+"</span></div>"});
h+='<div style="font-size:12px;color:#64748B;margin-top:6px">为什么这样安排：'+feEsc(q.why)+"</div></div></details>"});

h+='<div style="font-weight:700;margin:16px 0 6px">③ 每日精力曲线与一周执行清单</div>';
h+='<div style="font-size:12px;color:#475569;margin-bottom:6px">把最重要的一件事安排在高峰期（9-12am），不太费脑的琐事放到次优期（2-5pm）。</div>';
h+='<div style="overflow-x:auto;margin-bottom:10px"><table style="width:100%;border-collapse:collapse;font-size:12px">';
h+='<tr style="background:#F0FDFA"><th style="padding:6px;border:1px solid #E2E8F0">时段</th><th style="padding:6px;border:1px solid #E2E8F0">精力水平</th><th style="padding:6px;border:1px solid #E2E8F0">适合做什么</th><th style="padding:6px;border:1px solid #E2E8F0">不适合做什么</th></tr>';
FE_CURVE.forEach(function(r){h+="<tr>"+r.map(function(c){return'<td style="padding:6px;border:1px solid #E2E8F0;color:#334155">'+feEsc(c)+"</td>"}).join("")+"</tr>"});h+="</table></div>";
h+='<div style="font-size:12px;color:#475569;margin-bottom:6px;font-weight:600">一周执行清单（点方格打卡）</div>';
h+='<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">';
h+='<tr style="background:#F0FDFA"><th style="padding:5px;border:1px solid #E2E8F0">日期</th><th style="padding:5px;border:1px solid #E2E8F0">睡眠</th><th style="padding:5px;border:1px solid #E2E8F0">饮食</th><th style="padding:5px;border:1px solid #E2E8F0">运动</th><th style="padding:5px;border:1px solid #E2E8F0">情绪</th><th style="padding:5px;border:1px solid #E2E8F0">完成度</th></tr>';
var QK=["sleep","diet","move","emotion"];
FE_WK.forEach(function(row,di){var done=0;for(var qi=0;qi<4;qi++)if(o.check&&o.check[QK[qi]+"_"+di])done++;
h+='<tr><td style="padding:5px;border:1px solid #E2E8F0;color:#334155">'+feEsc(row[0])+"</td>";
for(var qi=0;qi<4;qi++){var on=!!(o.check&&o.check[QK[qi]+"_"+di]);
h+='<td title="'+feEsc(row[qi+1])+'" onclick="fhesEnergyAct(\'check\',\''+QK[qi]+'\','+di+')" style="padding:5px;border:1px solid #E2E8F0;text-align:center;cursor:pointer;background:'+(on?"#DCFCE7":"#fff")+'">'+(on?"✓":"○")+"</td>"}
h+='<td style="padding:5px;border:1px solid #E2E8F0;text-align:center;color:#0E7490;font-weight:700">'+done+"/4</td></tr>"});
h+="</table></div>";

h+='<div style="font-weight:700;margin:16px 0 6px">④ 常见场景应对手册</div>';
FE_SCENE.forEach(function(sc){
h+='<details class="home-detail-drawer" style="margin-bottom:8px"><summary style="font-weight:700;color:#B45309">'+feEsc(sc.n)+'<span class="hdd-chev">▾</span></summary><div style="padding:10px 12px">';
h+='<div style="font-size:13px;color:#B91C1C;margin-bottom:4px"><b>不要做：</b>'+sc.no.map(feEsc).join(" / ")+"</div>";
h+='<div style="font-size:13px;color:#065F46;margin-bottom:4px"><b>要做：</b></div>';
sc.yes.forEach(function(y,i){h+='<div style="font-size:13px;color:#334155;margin-bottom:2px">'+(i+1)+". "+feEsc(y)+"</div>"});
h+='<div style="font-size:12px;color:#64748B;margin-top:6px">'+feEsc(sc.tip)+"</div></div></details>"});

h+='<div style="font-weight:700;margin:16px 0 6px">⑤ 精力仪表盘 · 每日自评与指标追踪</div>';
h+='<div style="font-size:12px;color:#475569;margin-bottom:6px">睡前花30秒，给今天的四项各打 1-10 分：</div>';
FE_SCORE.forEach(function(d){var cur=o.score&&null!=o.score[d.k]?o.score[d.k]:null;
h+='<div style="border:1px solid #E2E8F0;border-radius:9px;padding:8px 10px;margin-bottom:6px;background:#fff">';
h+='<div style="font-size:13px;font-weight:600;color:#334155">'+feEsc(d.n)+' <span style="font-weight:400;color:#64748B">（'+feEsc(d.lo)+" 1分 → "+feEsc(d.hi)+' 10分）</span>'+(null!=cur?' <b style="color:#0E7490">'+cur+" / 10</b>":"")+"</div>";
h+='<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">';
for(var v=1;v<=10;v++){var on=cur===v;
h+='<button type="button" onclick="fhesEnergyAct(\'score\',\''+d.k+'\','+v+')" style="border:1px solid '+(on?"#0E7490":"#CBD5E1")+";background:"+(on?"#0E7490":"#fff")+";color:"+(on?"#fff":"#334155")+';border-radius:6px;min-width:26px;height:26px;font-size:12px;cursor:pointer">'+v+"</button>"}
h+="</div></div>"});
var sv=0,sn=0;FE_SCORE.forEach(function(d){if(null!=o.score&&null!=o.score[d.k]){sv+=Number(o.score[d.k]);sn++}});
h+='<div style="font-size:13px;color:#0E7490;font-weight:600;margin:6px 0 10px">本周已记录 '+sn+" / 4 项"+(sn?" · 平均分 "+(Math.round(sv/sn*10)/10)+" / 10":"")+"</div>";
h+='<div style="font-size:12px;color:#475569;margin-bottom:6px;font-weight:600">关键指标追踪（本周，仅作自我观察）</div>';
h+='<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">';
h+='<tr style="background:#F0FDFA"><th style="padding:5px;border:1px solid #E2E8F0">指标</th><th style="padding:5px;border:1px solid #E2E8F0">本周数据</th><th style="padding:5px;border:1px solid #E2E8F0">参考目标</th><th style="padding:5px;border:1px solid #E2E8F0">对比</th></tr>';
FE_METRIC.forEach(function(mt){var v=o.metric?o.metric[mt.k]:null,ok=null!=v&&mt.ok(v);
h+='<tr><td style="padding:5px;border:1px solid #E2E8F0;color:#334155">'+feEsc(mt.n)+"</td>";
h+='<td style="padding:5px;border:1px solid #E2E8F0"><input type="number" value="'+(null!=v?v:"")+'" onchange="fhesEnergyAct(\'metric\',\''+mt.k+'\',this.value)" placeholder="填写" style="width:66px;border:1px solid #CBD5E1;border-radius:5px;padding:2px 4px;font-size:12px"></td>';
h+='<td style="padding:5px;border:1px solid #E2E8F0;color:#334155">'+feEsc(mt.goal)+" "+feEsc(mt.u)+"</td>";
h+='<td style="padding:5px;border:1px solid #E2E8F0;font-weight:600;color:'+(null==v?"#94A3B8":ok?"#059669":"#D97706")+'">'+(null==v?"—":ok?"达到参考":"未达参考")+"</td></tr>"});
h+="</table></div>";

h+='<div style="font-weight:700;margin:16px 0 6px">⑥ 与顾问的协作方式</div>';
h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">';
h+='<div style="border:1px solid #E2E8F0;border-radius:10px;padding:10px;background:#fff"><b style="color:#0E7490">你需要做的</b><div style="font-size:12px;color:#334155;line-height:1.8;margin-top:4px">1. 如实记录：数据不用好看，真实才有用<br>2. 及时反馈：干预措施有没有效，直接告诉顾问<br>3. 不要硬撑：状态差时主动联系，不必等周复盘</div></div>';
h+='<div style="border:1px solid #E2E8F0;border-radius:10px;padding:10px;background:#fff"><b style="color:#0E7490">顾问会做的</b><div style="font-size:12px;color:#334155;line-height:1.8;margin-top:4px">1. 每周触达：5 分钟语音，确认执行度<br>2. 双周深度沟通：15 分钟电话，调整策略<br>3. 月度回顾：30 分钟视频，看记录变化 + 下月目标</div></div>';
h+='<div style="border:1px solid #E2E8F0;border-radius:10px;padding:10px;background:#fff"><b style="color:#0E7490">沟通原则</b><div style="font-size:12px;color:#334155;line-height:1.8;margin-top:4px">· 不批评：没执行不是你的错，是计划不适合你<br>· 不说教：顾问不是老师，是陪跑者<br>· 不承诺结果：不预设效果，只陪你把记录做扎实、把变化看清楚</div></div>';
h+="</div>";
h+='<div style="margin-top:10px"><button type="button" class="mini-btn" onclick="callAdvisor()">呼叫真人顾问</button></div>';

h+='<div style="font-weight:700;margin:16px 0 6px">附录 · 精力急救包与本周最小行动</div>';
h+='<div style="overflow-x:auto;margin-bottom:10px"><table style="width:100%;border-collapse:collapse;font-size:12px">';
h+='<tr style="background:#F0FDFA"><th style="padding:5px;border:1px solid #E2E8F0">状态</th><th style="padding:5px;border:1px solid #E2E8F0">立即做</th><th style="padding:5px;border:1px solid #E2E8F0">不要做</th></tr>';
FE_SOS.forEach(function(r){h+="<tr>"+r.map(function(c){return'<td style="padding:5px;border:1px solid #E2E8F0;color:#334155">'+feEsc(c)+"</td>"}).join("")+"</tr>"});h+="</table></div>";
h+='<div style="border:1px solid #A7F3D0;background:#F0FDF4;border-radius:10px;padding:10px 12px;font-size:13px;color:#065F46"><b>一周最小行动：</b>如果这周只能做一件事，就做「晚上11点前把手机放客厅充电」。就这一件，别的先不管。</div>';
h+='<div style="font-size:11px;color:var(--color-text-subtle);margin-top:10px;line-height:1.7">'+FE_DISCLAIM+"</div>";
return h}

;(function(){
if(window.__fhesEnergyMounted)return;window.__fhesEnergyMounted=1;
var _origL3Wb=window.renderL3WorkbenchTab;
if("function"!==typeof _origL3Wb)return;
window.renderL3WorkbenchTab=function(){
var h="";try{h=_origL3Wb.apply(this,arguments)||""}catch(e){return""}
h=h.replace('id="l3dHumanQuad">','id="l3dHumanQuad" open>');
try{var _m=(typeof activeSubject==="function"?activeSubject():"me")||"me",_eb=fhesEnergyHtml(_m);
if(_eb)h+='<details class="home-detail-drawer" id="l3dEnergy" open><summary>⚡ 精力管理 · 创业者精力账户（自我观察）<span class="hdd-chev">▾</span></summary><div style="padding:12px 14px" id="fhesEnergyBody">'+_eb+"</div></details>"}
catch(e){}
return h};
})();
