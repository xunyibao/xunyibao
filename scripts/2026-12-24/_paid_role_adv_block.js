/* FHA — ADV 顾问端「角色服务」页按三付费角色补六指数测评交付专区
   复用 FHES_SIX_INDEX_SURVEYS / FHES_PERSONAL_SIX_SURVEYS / FHES_SIX_ADV.openTab / fhes_six_ans_<cid>，
   零算法改动、不接支付、不露价、不承诺效果、不展示客户原始明细，守双端 DOM 零交集。*/
var FHA_DISCLAIM="仅为生活方式自我观察参考，不构成医学或心理诊断。";
var FHA_ROLE={family:{name:"家庭主理人",ic:"🏠",color:"#0F6E56",bg:"#F0FDF4",sys:"家庭六"},
              entrepreneur:{name:"创业者",ic:"💼",color:"#C2410C",bg:"#FFF7ED",sys:"事业六"},
              advisor:{name:"健康顾问 / 机构",ic:"🧭",color:"#0F766E",bg:"#F0FDFA",sys:"ALL"}};
window.FHA_TAB="family";
function fhaEsc(x){return String(null==x?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
function fhaCid(){try{return (typeof state!=="undefined"&&state.detailId)||"me"}catch(e){return"me"}}
function fhaLoad(){try{return JSON.parse(localStorage.getItem("fhes_six_ans_"+fhaCid())||"{}")}catch(e){return{}}}
function fhaSurveys(sys){var a=(window.FHES_SIX_INDEX_SURVEYS||[]).concat(window.FHES_PERSONAL_SIX_SURVEYS||[]);
return a.filter(function(s){return "ALL"===sys?true:s.system===sys})}
function fhaZoneHtml(){
var tab=window.FHA_TAB||"family",cfg=FHA_ROLE[tab]||FHA_ROLE.family,sys=cfg.sys,ans=fhaLoad();
var list=fhaSurveys(sys),h='<div class="card" id="fhaSixZone" style="border:1px solid '+cfg.color+';border-radius:14px;margin-top:12px;padding:14px;background:'+cfg.bg+'">';
h+='<div style="font-size:15px;font-weight:700;color:'+cfg.color+';margin-bottom:6px">'+cfg.ic+" "+cfg.name+' · 六指数测评交付专区</div>';
h+='<div style="font-size:12px;color:#64748B;line-height:1.7;margin-bottom:10px">面向「'+fhaEsc(cfg.name)+'」付费角色的专项测评：'+(sys==="ALL"?"家庭六（S37–S42）、事业六（S43–S48）、个人六（S49–S54）共 18 卷口径速查。":"按系统独立成卷逐项自评（1–5 分），作答与客户侧同键互通，仅作生活方式自我观察参考。")+'顾问可在客户主档引导逐卷完成并解读，不展示服务对象原始报告明细。</div>';
var groups=sys==="ALL"?["家庭六","事业六","个人六"]:[sys];
groups.forEach(function(gn){
var sub=list.filter(function(s){return s.system===gn});if(!sub.length)return;
var RANGE={"家庭六":"S37–S42","事业六":"S43–S48","个人六":"S49–S54"};
h+='<div style="font-size:13px;font-weight:700;margin:10px 0 6px;color:'+cfg.color+'">'+fhaEsc(gn)+'（'+(RANGE[gn]||"")+'） · '+sub.length+' 卷</div>';
h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">';
sub.forEach(function(s){var rec=ans[s.id]||{},done=Object.keys(rec.answers||{}).length,tot=(s.dims||[]).length,pct=tot?Math.round(done/tot*100):0;
h+='<div style="border:1px solid #E2E8F0;border-radius:10px;padding:9px 10px;background:#fff">';
h+='<div style="font-size:13px;font-weight:700;color:#334155">'+fhaEsc(s.icon||"")+" "+fhaEsc(s.name)+'</div>';
h+='<div style="font-size:11px;color:#64748B;margin:3px 0 6px">'+fhaEsc(s.code||"")+' · '+tot+' 项 · 已答 '+done+'/'+tot+'</div>';
h+='<div style="height:6px;background:#E8F0EC;border-radius:4px;overflow:hidden"><div style="width:'+pct+'%;height:100%;background:'+cfg.color+'"></div></div>';
h+="</div>"});
h+="</div>"});
h+='<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">';
h+='<button type="button" class="mini-btn" style="background:'+cfg.color+';color:#fff" onclick="FHA.goSix()">进入客户六指数测评</button>';
h+='<button type="button" class="mini-btn" onclick="window.__rsGo&&window.__rsGo(\'assess\')">客户快测 / 报告</button></div>';
h+='<div style="font-size:11px;color:var(--muted-foreground,#64748B);margin-top:10px;line-height:1.6">'+FHA_DISCLAIM+" · 不接支付、不露价、不承诺效果；进入医疗红线或家道红旗状态时只提供关怀陪伴与转介建议。</div>";
return h+"</div>";
}
window.FHA={};
window.FHA.goSix=function(){try{if(window.FHES_SIX_ADV&&"function"===typeof window.FHES_SIX_ADV.openTab)window.FHES_SIX_ADV.openTab();else showToast("请在客户主档打开六指数自查页")}catch(e){showToast("请先在客户主档选择客户")}};
;(function(){
if(window.__fhesPaidRoleAdvMounted)return;window.__fhesPaidRoleAdvMounted=1;
var _rsTab=window.__rsTab;
if("function"===typeof _rsTab)window.__rsTab=function(k){window.FHA_TAB=k;return _rsTab.apply(this,arguments)};
var _r=window.renderRoleSvc;
if("function"!==typeof _r)return;
window.renderRoleSvc=function(){
var ret=_r.apply(this,arguments);
try{
var host=document.getElementById("page-rolesvc");
if(!host)return ret;
var old=document.getElementById("fhaSixZone");if(old&&old.parentNode===host)old.parentNode.removeChild(old);
host.insertAdjacentHTML("beforeend",fhaZoneHtml());
}catch(e){}
return ret;
};
})();
