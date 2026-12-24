var FQ_DISCLAIM="仅为生活方式自我观察参考，不构成医学或心理诊断。";
function fqKey(m){return "fhes_quad_notice_"+(m||"me")}
function fqLoad(m){try{return !!load(fqKey(m))}catch(e){return false}}
window.fhesQuadAck=function(){
var m=(typeof activeSubject==="function"?activeSubject():"me")||"me";
try{save(fqKey(m),true)}catch(e){}
var host=document.getElementById("l3dHumanQuad"),body=host&&host.querySelector("div");
if(body&&"function"===typeof window.renderHumanQuadView)body.innerHTML=window.renderHumanQuadView(m);
};
function fqNoticeHtml(m){
if(fqLoad(m))return '<div style="font-size:11px;color:var(--color-text-subtle);margin-bottom:8px">⚠ 使用前已告知：本视图仅作参考，涉及医疗红线问题自行负责；'+FQ_DISCLAIM+'</div>';
return '<div style="border:1px solid #FCD34D;background:#FFFBEB;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12px;color:#78350F;line-height:1.75">'
+'<div style="font-weight:700;font-size:13px;margin-bottom:4px">⚠ 使用前告知 · 人生四象限融合视图</div>'
+'<div>本视图仅作生活方式自我观察与方向性参考，不替代正规医疗机构评估。<b>涉及医疗红线或家道红旗相关问题，请你自行判断并承担使用责任</b>；如感不适或有明确健康疑虑，请优先联系正规医疗机构，或使用下方顾问入口。</div>'
+'<div style="font-size:11px;color:#92400E;margin-top:4px">'+FQ_DISCLAIM+'</div>'
+'<div style="margin-top:8px"><button type="button" class="mini-btn" onclick="fhesQuadAck()">我已了解，仅作参考</button> <button type="button" class="mini-btn" onclick="callAdvisor()">呼叫真人顾问</button></div>'
+'</div>';
}
;(function(){
if(window.__fhesQuadOpenMounted)return;window.__fhesQuadOpenMounted=1;
var _origQuad=window.renderHumanQuadView,_origMed=window.fhesMedicalRed,_origFam=window.fhesFamilyRed;
if("function"!==typeof _origQuad)return;
window.renderHumanQuadView=function(mid){
mid=(typeof activeSubject==="function"?activeSubject():"me")||"me";
var html="";try{html=_origQuad.apply(this,arguments)||""}catch(e){html=""}
if(html.indexOf("已暂停四象限整合建议")>=0){
try{window.fhesMedicalRed=function(){return false};window.fhesFamilyRed=function(){return false};
html=_origQuad.apply(this,arguments)||""}catch(e){}
finally{window.fhesMedicalRed=_origMed;window.fhesFamilyRed=_origFam}
}
return fqNoticeHtml(mid)+html;
};
})();
