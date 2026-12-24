/* FHP — 付费角色工作台价值专区（家庭六 S37–S42 / 事业六 S43–S48 内嵌6卷直达 + 服务者工具包）
   纯展示与作答转译：复用 FHES_SIX_INDEX_SURVEYS 与 fhes_six_ans_<mid> 同键同格式，
   只读诊断复用 __famUpgApi.diag / __careerUpgApi.diag；零算法改动、不进主链、不接支付、不露价、不作效果承诺。*/
var FHP_DISCLAIM="仅为生活方式自我观察参考，不构成医学或心理诊断。";
var FHP_SYS={family:{name:"家庭六指数",code:"S37–S42",ic:"🏠",color:"#0F6E56",bg:"#F0FDF4",diag:"__famUpgApi",tag:"家庭主理人"},
             career:{name:"创业六（事业六）指数",code:"S43–S48",ic:"💼",color:"#C2410C",bg:"#FFF7ED",diag:"__careerUpgApi",tag:"创业者"}};
function fhpMid(){try{return (typeof activeSubject==="function"?activeSubject():"me")||"me"}catch(e){return"me"}}
function fhpEsc(x){return String(null==x?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
function fhpLoad(m){try{return JSON.parse(localStorage.getItem("fhes_six_ans_"+m)||"{}")}catch(e){return{}}}
function fhpSave(m,o){try{localStorage.setItem("fhes_six_ans_"+m,JSON.stringify(o))}catch(e){}}
function fhpList(sys){var a=window.FHES_SIX_INDEX_SURVEYS||[];return a.filter(function(s){return sys==="family"?"家庭六"===s.system:"事业六"===s.system})}
function fhpDiag(sys){try{var api=window[FHP_SYS[sys].diag];return api&&"function"===typeof api.diag?api.diag(fhpMid()):null}catch(e){return null}}
var FHP_VIEW={};
window.FHP={};
window.FHP.open=function(sys,id){FHP_VIEW[sys]={id:id,idx:0};fhpRepaint(sys)};
window.FHP.back=function(sys){FHP_VIEW[sys]={};fhpRepaint(sys)};
window.FHP.answer=function(sys,id,idx,v){
var m=fhpMid(),ans=fhpLoad(m),rec=ans[id]||{answers:{}};rec.answers=rec.answers||{};rec.answers[idx]=v;rec.savedAt=Date.now();ans[id]=rec;fhpSave(m,ans);
var s=fhpList(sys).filter(function(x){return x.id===id})[0],n=s?s.dims.length:0;
FHP_VIEW[sys]={id:id,idx:idx+1<n?idx+1:n,done:idx+1>=n};fhpRepaint(sys);
};
function fhpRepaint(sys){var box=document.getElementById("fhpBody_"+sys);if(box)box.innerHTML=fhpBodyHtml(sys)}
function fhpCardsHtml(sys){
var cfg=FHP_SYS[sys],list=fhpList(sys),ans=fhpLoad(fhpMid()),h='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">';
list.forEach(function(s){var rec=ans[s.id]||{},a=rec.answers||{},done=Object.keys(a).length,tot=(s.dims||[]).length,pct=tot?Math.round(done/tot*100):0,on=FHP_VIEW[sys]&&FHP_VIEW[sys].id===s.id;
h+='<div style="border:1px solid '+(on?cfg.color:"#E2E8F0")+";border-radius:10px;padding:10px;background:"+(on?cfg.bg:"#fff")+'">';
h+='<div style="font-size:14px;font-weight:700;color:'+cfg.color+'">'+fhpEsc(s.icon||"")+" "+fhpEsc(s.name)+'</div>';
h+='<div style="font-size:11px;color:var(--text-light);margin:3px 0 6px">'+fhpEsc(s.code||"")+' · '+tot+' 项观察 · 已答 '+done+'/'+tot+'</div>';
h+='<div style="height:6px;background:#E8F0EC;border-radius:4px;overflow:hidden;margin-bottom:8px"><div style="width:'+pct+'%;height:100%;background:'+cfg.color+'"></div></div>';
h+='<button type="button" class="mini-btn" style="background:'+cfg.color+';color:#fff" onclick="FHP.open(\''+sys+'\',\''+fhpEsc(s.id)+'\')">'+(done>=tot&&tot?"回看结果":done?"继续测评":"开始测评")+"</button>";
h+="</div>"});
return h+"</div>";
}
function fhpSheetHtml(sys){
var st=FHP_VIEW[sys];if(!st||!st.id)return"";
var s=fhpList(sys).filter(function(x){return x.id===st.id})[0];if(!s)return"";
var ans=fhpLoad(fhpMid()),rec=(ans[s.id]||{}).answers||{},dims=s.dims||[],idx=Math.min(st.idx||0,dims.length-1),d=dims[idx]||{},h='';
h+='<div style="margin-top:12px;border:1px solid '+FHP_SYS[sys].color+';border-radius:10px;padding:12px;background:'+FHP_SYS[sys].bg+'">';
h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="color:'+FHP_SYS[sys].color+'">'+fhpEsc(s.name)+' · 逐项自评</b><button type="button" class="mini-btn" onclick="FHP.back(\''+sys+'\')">返回 6 卷</button></div>';
if(st.done){
var keys=Object.keys(rec).map(Number).filter(function(k){return Number(rec[k])>=4}).sort(function(a,b){return a-b});
h+='<div style="font-size:12px;color:#475569;line-height:1.7">本卷已答完。以下为自评 ≥4 分（较明显）的观察项与调节方向；未列项代表本次自评较平稳。</div>';
if(!keys.length)h+='<div style="margin-top:8px;padding:10px;background:#F0FDF4;border-radius:8px;color:#166534;font-size:13px">本次未出现 ≥4 分的明显关注项，状态较平稳，建议定期回顾。</div>';
else keys.forEach(function(k){var dd=dims[k];if(!dd)return;
h+='<div style="margin-top:8px;border:1px solid #FCD34D;background:#FFFBEB;border-radius:8px;padding:9px 10px;font-size:12px;color:#78350F;line-height:1.7">';
h+='<div><b>观察项：</b>'+fhpEsc(dd.l3||"")+'</div>';
h+='<div style="margin-top:3px"><b>调节方向：</b>'+fhpEsc(dd.remedy||"")+'</div>';
h+='<div style="margin-top:3px"><b>自测方法：</b>'+fhpEsc(dd.selfTest||"")+"</div></div>"});
}else{
h+='<div style="font-size:12px;color:var(--text-light);margin-bottom:6px">第 '+(idx+1)+' / '+dims.length+' 项 · 按最近实际情况自评 1–5 分（1＝几乎没有，5＝较明显）</div>';
h+='<div style="font-size:14px;font-weight:600;color:#334155;line-height:1.7;margin-bottom:6px">'+fhpEsc(d.l3||"")+"</div>";
h+='<div style="font-size:12px;color:#64748B;margin-bottom:10px">观察提示：'+fhpEsc(d.risk||"")+"</div>";
h+='<div style="display:flex;gap:6px;flex-wrap:wrap">';
for(var v=1;v<=5;v++){var on=Number(rec[idx])===v;
h+='<button type="button" onclick="FHP.answer(\''+sys+'\',\''+fhpEsc(s.id)+'\','+idx+','+v+')" style="flex:1;min-width:44px;padding:9px 4px;border:1px solid '+(on?FHP_SYS[sys].color:"#CBD5E1")+";background:"+(on?FHP_SYS[sys].color:"#fff")+";color:"+(on?"#fff":"#334155")+';border-radius:8px;font-size:13px;font-weight:700;cursor:pointer">'+v+"</button>"}
h+="</div>"}
return h+"</div>";
}
function fhpDiagHtml(sys){
var d=fhpDiag(sys),cfg=FHP_SYS[sys];
if(!d||!d.any)return'<div style="font-size:12px;color:#94A3B8;margin-top:8px">'+cfg.name+'综合诊断：完成任意一卷后自动生成只读汇总（未测评不臆造）。</div>';
var rows=d.rows||[],done=rows.filter(function(r){return r.answered>0}).length;
var h='<div style="margin-top:8px;font-size:12px;color:'+cfg.color+';font-weight:600">'+cfg.name+'综合诊断（只读 · 已答 '+done+'/'+rows.length+' 卷）</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">';
rows.forEach(function(r){if(!r.answered)return;var avg=null!=r.avg?r.avg:(null!=r.idx?r.idx:null);
h+='<span style="border:1px solid #E2E8F0;border-radius:8px;padding:4px 8px;background:#fff;font-size:12px">'+fhpEsc(r.name)+'：'+(null!=avg?avg+" / "+(cfg.name.indexOf("创业")>=0?"100":"5"):"—")+'</span>'});
return h+"</div>";
}
function fhpZoneHtml(sys){
var cfg=FHP_SYS[sys],h='<div class="card" id="fhpZone_'+sys+'" style="border:1px solid '+cfg.color+';border-radius:14px;margin:12px 0;background:'+cfg.bg+'">';
h+='<div class="card-title" style="color:'+cfg.color+'">'+cfg.ic+" "+cfg.name+' · 专项测评专区（'+cfg.code+'） <span class="badge b-green">已开通 · '+cfg.tag+'</span></div>';
h+='<div style="font-size:12px;color:var(--text-light);line-height:1.7;margin-bottom:10px">6 卷独立成卷，点「开始测评」即可在此逐项自评（1–5 分），进度自动保存，答卷与自查中心、报告中心完全互通；完整解读可交顾问结合本源报告进行。'+FHP_DISCLAIM+"</div>";
h+='<div id="fhpBody_'+sys+'">'+fhpBodyHtml(sys)+"</div>";
return h+"</div>";
}
function fhpBodyHtml(sys){return fhpCardsHtml(sys)+fhpSheetHtml(sys)+fhpDiagHtml(sys)}
function fhpSvcHtml(){
var h='<div class="card" id="fhpSvcTools" style="border:1px solid #0F766E;border-radius:14px;margin-top:12px;background:#F0FDFA">';
h+='<div class="card-title" style="color:#0F766E">🧰 对客服务工具包 <span class="badge b-green">执业已授权</span></div>';
h+='<div style="font-size:12px;color:var(--text-light);line-height:1.7;margin-bottom:10px">健康顾问 / 机构付费工作台：面向客户交付时可直接调用以下在链工具，内容为生活方式陪伴参考，不含服务对象原始报告与明细。</div>';
h+='<div style="display:flex;gap:8px;flex-wrap:wrap">';
h+='<button type="button" class="mini-btn" style="background:#0F6E56;color:#fff" onclick="FHP.svcGo(\'family\')">引导家庭六测评（S37–S42）</button>';
h+='<button type="button" class="mini-btn" style="background:#C2410C;color:#fff" onclick="FHP.svcGo(\'career\')">引导创业六测评（S43–S48）</button>';
h+='<button type="button" class="mini-btn" onclick="callAdvisor()">呼叫真人顾问</button>';
h+="</div>";
h+='<div style="font-size:12px;color:#334155;line-height:1.8;margin-top:10px">';
h+='<div>· <b>交付口径</b>：家庭六面向家庭主理人（家庭和谐 / 活力 / 代际传承 / 决策力 / 支持力 / 家族影响力），创业六（事业六）面向创业者（事业和谐 / 活力 / 成长 / 丰盈度 / 洞察力 / 影响力）；两套 6 卷均为生活方式自评，按已答项只读汇总，不臆造未测项。</div>';
h+='<div>· <b>服务边界</b>：仅作陪伴与解读口径参考，不做医学或心理诊断、不承诺效果、不接支付、不露价；进入医疗红线或家道红旗状态时只提供关怀陪伴与转介建议。</div>';
h+='<div style="font-size:11px;color:var(--color-text-subtle);margin-top:6px">'+FHP_DISCLAIM+"</div></div></div>";
return h;
}
window.FHP.svcGo=function(sys){try{if("function"===typeof showToast)showToast("请在工作台对应角色专区引导客户完成"+FHP_SYS[sys].name);if("function"===typeof switchTab)switchTab(sys==="family"?"l2wb":"l3wb")}catch(e){}};
;(function(){
if(window.__fhesPaidRoleCliMounted)return;window.__fhesPaidRoleCliMounted=1;
var _l2=window.renderL2FamilyWorkbench,_l3=window.renderL3WorkbenchTab,_svc=window.renderSvcConsole;
var A_L2='统筹家庭成员健康：成员管理、家庭总览、任务分派、共识视图、家庭报告与代答监护，一站式家庭健康赋能。</div>';
var A_L3='平衡事业与身心健康：先完成创业测评，再按需展开双轴仪表盘、风险决策树、财富建议与事业—健康平衡红线。</div>';
var A_SVC='执业身份、服务交付与履历：授权由机构侧人工审核后下发，仅展示与你相关的内容与脱敏聚合。</div>';
if("function"===typeof _l2)window.renderL2FamilyWorkbench=function(){var h="";try{h=_l2.apply(this,arguments)||""}catch(e){return""}if(h.indexOf('id="l2Workbench"')>=0&&h.indexOf(A_L2)>=0)h=h.replace(A_L2,A_L2+fhpZoneHtml("family"));return h};
if("function"===typeof _l3)window.renderL3WorkbenchTab=function(){var h="";try{h=_l3.apply(this,arguments)||""}catch(e){return""}if(h.indexOf('id="l3Workbench"')>=0&&h.indexOf(A_L3)>=0)h=h.replace(A_L3,A_L3+fhpZoneHtml("career"));return h};
if("function"===typeof _svc)window.renderSvcConsole=function(){var h="";try{h=_svc.apply(this,arguments)||""}catch(e){return""}if(h.indexOf('id="svcWorkbench"')>=0&&h.indexOf(A_SVC)>=0)h=h.replace(A_SVC,A_SVC+fhpSvcHtml());return h};
})();
