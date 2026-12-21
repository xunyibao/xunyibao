'use strict';
/* FHES 单一权威算法内核 FHES_SIX_SYSTEM/v1
 * 从 CLI famSixSystemBlock / ADV __advSixSysApi 逐字同源移植（calcOne/calcSystem/diag 算法零改）。
 * 唯一差异：diag(system, answers, mid, model) 的作答显式传入（服务端无状态），不再读 localStorage。
 * 纯函数、无 DOM、无副作用。对拍基准：两端原内核输出必须与此逐字段全等。 */
var SURVEYS = require('./surveys.json');

var ALGO = 'FHES_SIX_SYSTEM/v1';
var TIERS = [
  {name:'化境',min:85,icon:'👑',note:'高度和谐统一'},
  {name:'通透',min:70,icon:'💎',note:'觉察清晰、基本顺畅'},
  {name:'觉醒',min:55,icon:'🧭',note:'已觉察、尚未系统改善'},
  {name:'探索',min:40,icon:'🔦',note:'明显短板、需专项陪跑'},
  {name:'蛰伏',min:0, icon:'🌙',note:'多项失衡、需专业关注'}
];
var DISCLAIMER = '本报告仅为生活方式自我观察参考，不构成医学或心理诊断。';
var HOTLINE = '如需专业帮助，可联系心理援助热线 400-161-9995。';
var SYSTEMS = {
  personal:{label:'个人六',ids:['six_01','six_02','six_03','six_04','six_05','six_06'],
    codes:['S49','S50','S51','S52','S53','S54'],
    mainChains:{six_01:['生命本源链','关键关系链','家庭链'],six_02:['身体能量链'],
      six_03:['生命本源链'],six_04:['事业链','关键关系链','家族链'],
      six_05:['事业链','关键关系链'],six_06:['事业链','关键关系链']}},
  family:{label:'家庭六',ids:['six_07','six_10','six_11','six_12','six_13','six_14'],
    codes:['S37','S38','S39','S40','S41','S42'],
    mainChains:{six_07:['家庭链','家族链'],six_10:['家庭链','身体能量链'],
      six_11:['家族链'],six_12:['家庭链'],six_13:['家庭链'],six_14:['家族链']}},
  career:{label:'事业六',ids:['six_08','six_15','six_16','six_17','six_18','six_19'],
    codes:['S43','S44','S45','S46','S47','S48'],
    mainChains:{six_08:['事业链','关键关系链','家族链'],six_15:['事业链'],
      six_16:['事业链'],six_17:['事业链','关键关系链'],six_18:['事业链','关键关系链'],
      six_19:['事业链','关键关系链']}}
};
var MODELS = {
  A:{label:'筑基期',w:{harmony:.25,vitality:.25,growth:.2,abundance:.1,insight:.1,influence:.1}},
  B:{label:'破局期',w:{harmony:.05,vitality:.1,growth:.2,abundance:.15,insight:.25,influence:.25}},
  C:{label:'融通期',w:{harmony:.2,vitality:.15,growth:.15,abundance:.2,insight:.1,influence:.2}}
};
var FUSE_W = {A:{personal:.4,family:.3,career:.3},B:{personal:.3,family:.3,career:.4},C:{personal:.3,family:.4,career:.3}};

function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function tierOf(idx){if(idx==null||!isFinite(idx))return null;for(var i=0;i<TIERS.length;i++)if(idx>=TIERS[i].min)return TIERS[i];return TIERS[TIERS.length-1]}

function surveyById(id){
  var a=(SURVEYS.personal||[]).concat(SURVEYS.index||[]);
  for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];
  return null;
}

function concernsOf(dims,a){
  var out=[],keys=Object.keys(a);
  for(var i=0;i<keys.length;i++){
    var idx=Number(keys[i]),v=Number(a[keys[i]]);
    if(!isFinite(idx)||idx<0||idx>=dims.length||!isFinite(v)||v<1||v>5)continue;
    if(v>=4){var d=dims[idx]||{};out.push({dim:d.dim||'',l3:d.l3||'',v:v,remedy:d.remedy||'',selfTest:d.selfTest||''})}
  }
  return out;
}

// Step1+2+3：单指数计算（纯只读，与两端逐字同源）
function calcOne(s,mainChains,ans){
  var rec=ans[s.id]||{},a=rec.answers||{},dims=s.dims||[];
  var mains=mainChains||[],chainStat={},answered=0;
  var keys=Object.keys(a);
  for(var k=0;k<keys.length;k++){
    var idx=Number(keys[k]),v=Number(a[keys[k]]);
    if(!isFinite(idx)||idx<0||idx>=dims.length||!isFinite(v)||v<1||v>5)continue;
    var d=dims[idx],ch=(d&&d.dim)||'未分类',std=Math.round((v-1)/4*100);
    if(!chainStat[ch])chainStat[ch]={sum:0,n:0};
    chainStat[ch].sum+=std;chainStat[ch].n++;answered++;
  }
  var chains=Object.keys(chainStat),wSum=0,weighted=0,weights={},covered=0;
  for(var i=0;i<chains.length;i++){
    var ch=chains[i],st=chainStat[ch],isMain=mains.indexOf(ch)>=0;
    var coef=isMain?1:0.6,w=st.n*coef;
    weights[ch]=Math.round(w*1000)/1000;wSum+=w;
    weighted+=(st.sum/st.n)*w;covered+=st.n;
  }
  if(!chains.length||wSum<=0){
    return {id:s.id,code:s.code||'',name:s.name||s.id,idx:null,tier:null,
      coverage:0,total:dims.length,answered:0,weights:{},source:'none',basis:'无有效作答',concerns:[]};
  }
  var idx=Math.round(weighted/wSum);
  var mainW=0;for(var j=0;j<chains.length;j++)if(mains.indexOf(chains[j])>=0)mainW+=weights[chains[j]];
  var adj=mainW/wSum<0.7;
  return {id:s.id,code:s.code||'',name:s.name||s.id,idx:clamp(idx,0,100),tier:tierOf(idx),
    coverage:Math.round(covered/dims.length*1000)/10,total:dims.length,answered:answered,
    weights:weights,source:answered>0?(adj?'coverage_adjusted':'measured'):'none',
    basis:(adj?'主链覆盖不足0.7，按实测覆盖动态归一':'主链主导≥0.7')+' · FHES_SIX_SYSTEM/v1',
    concerns:concernsOf(dims,a)};
}

function calcSystem(key,ans,model){
  var cfg=SYSTEMS[key],rows=[],usable=[],any=false;
  for(var i=0;i<cfg.ids.length;i++){
    var s=surveyById(cfg.ids[i]);
    if(!s){rows.push({id:cfg.ids[i],code:cfg.codes[i],name:cfg.ids[i],idx:null,tier:null,coverage:0,total:0,answered:0,weights:{},source:'unavailable',basis:'问卷数据未加载',concerns:[]});continue}
    var r=calcOne(s,cfg.mainChains[cfg.ids[i]],ans);rows.push(r);
    if(r.idx!=null){any=true;usable.push(r)}
  }
  var total=null,wsum=0,acc=0,W=(MODELS[model]||MODELS.A).w;
  var alias=['harmony','vitality','growth','abundance','insight','influence'];
  for(var j=0;j<usable.length;j++){
    var k=alias[j]||'harmony',w=W[k]!=null?W[k]:1/usable.length;
    acc+=usable[j].idx*w;wsum+=w;
  }
  if(wsum>0)total=Math.round(acc/wsum);
  return {label:cfg.label,total:total==null?null:{idx:total,tier:tierOf(total)},rows:rows,any:any};
}

// 顶层诊断：作答显式传入（服务端无状态）
function diag(system,answers,mid,model){
  var ans=answers||{};mid=mid||'me';system=system||'all';model=model||'A';
  var systems={},keys=(system==='all')?['personal','family','career']:[system];
  keys.forEach(function(k){if(SYSTEMS[k])systems[k]=calcSystem(k,ans,model)});
  var fused=null;
  if(keys.length===3){
    var FW=FUSE_W[model]||FUSE_W.A,acc=0,wsum=0,partial=false;
    keys.forEach(function(k){
      var sv=systems[k];if(sv.total&&sv.total.idx!=null){acc+=sv.total.idx*(FW[k]||0);wsum+=(FW[k]||0)}
      else partial=true;
    });
    fused=wsum>0?{idx:Math.round(acc/wsum),tier:tierOf(Math.round(acc/wsum)),model:(MODELS[model]||MODELS.A).label,
      partial:partial,weights:FW}:null;
  }
  var any=keys.some(function(k){return systems[k]&&systems[k].any});
  return {mid:mid,system:system,algo:ALGO,ts:0,model:model,systems:systems,fused:fused,
    any:any,disclaimer:DISCLAIMER,hotline:HOTLINE};
}

// 报告编排（前端只渲染）：把诊断结构映射为可渲染的报告 JSON（报告逻辑收敛到云）
function composeReport(d){
  var blocks=[];
  if(d.fused)blocks.push({type:'fused',title:'融合总分',idx:d.fused.idx,tier:d.fused.tier.name,model:d.fused.model,partial:d.fused.partial});
  var keys=(d.system==='all')?['personal','family','career']:[d.system];
  keys.forEach(function(k){
    var sv=d.systems[k];if(!sv)return;
    blocks.push({type:'system',key:k,label:sv.label,idx:sv.total?sv.total.idx:null,
      tier:sv.total&&sv.total.tier?sv.total.tier.name:null,
      rows:(sv.rows||[]).map(function(r){return {id:r.id,code:r.code,name:r.name,idx:r.idx,tier:r.tier?r.tier.name:null,
        coverage:r.coverage,total:r.total,answered:r.answered,source:r.source,basis:r.basis,concerns:r.concerns||[]}})});
  });
  return {algo:d.algo,model:d.model,mid:d.mid,blocks:blocks,disclaimer:d.disclaimer,hotline:d.hotline};
}

module.exports={ALGO:ALGO,TIERS:TIERS,SYSTEMS:SYSTEMS,MODELS:MODELS,FUSE_W:FUSE_W,
  surveyById:surveyById,calcOne:calcOne,calcSystem:calcSystem,diag:diag,composeReport:composeReport};
