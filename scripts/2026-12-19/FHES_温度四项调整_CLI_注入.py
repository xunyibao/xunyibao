# -*- coding: utf-8 -*-
"""FHES 8点温度 · 交互整改 CLI 注入（替换旧注入块，非追加）
- toast 即时反馈 + 轮次徽标 + 录入实时8线折线
- 报告8点逐点折线（8色图例+平均虚线），数据源 sess.readings
- 包装 ebTrendHtml 追加「8点温度趋势」区块（历次baseline8趋势+历次会话可展开8点折线）
- 保留单一 IIFE / 标记 __FHES_TEMP8_CLI_V1__ / uiVer=1.1 / 内核零改
"""
import io, os, sys, hashlib

TARGET = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
CORE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_temp8_core.js"
OLD_TAG = '<script id="fhesTemp8CliBlock">'
NEW_TAG = '<script id="fhesTemp8CliBlock">'

def load_core():
    with io.open(CORE, "r", encoding="utf-8", newline="") as f:
        return f.read().strip()

CORE_SRC = load_core()

BLOCK_HEAD = '''<script id="fhesTemp8CliBlock">/* __FHES_TEMP8_CLI_V1__ · 8点温度基线监测 · CLI · uiVer=1.2 · 内核零改 */
!function(){
  if(window.__FHES_TEMP8_CLI_DONE__)return;window.__FHES_TEMP8_CLI_DONE__=true;
  /* === 算法核心（_temp8_core.js 逐字内嵌，挂到 window.__FHES_TEMP8_CORE__） === */
'''

BLOCK_TAIL = r'''
  /* === 存储：会话列表，滚动 50 条 === */
  var SK = (typeof PREFIX!=="undefined"?PREFIX:"wb_fhes_")+"temp8Sessions";
  function sessLoad(){try{var a=JSON.parse(localStorage.getItem(SK)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}
  function latest(){var a=sessLoad();return a.length?a[a.length-1]:null}
  function validSession(s){if(!s||!s.scores||s.scores.baseline8==null)return false;if(s.scores.isReferenceOnly)return false;return true;}
  /* === 包装 mixTempVitality：8点会话优先，旧单值向后兼容 === */
  var CORE = window.__FHES_TEMP8_CORE__;
  var _origMix = (typeof window.mixTempVitality==="function")?window.mixTempVitality:null;
  function mixFrom8(indices){
    var s=latest();if(!validSession(s))return false;
    var b8=s.scores.baseline8;
    var w=(typeof ALGO!=="undefined"&&ALGO&&ALGO.tempW!=null)?Number(ALGO.tempW):((typeof CFG!=="undefined"&&CFG&&CFG.tempW!=null)?Number(CFG.tempW):0.25);
    if(isNaN(w)||w<0||w>1)w=0.25;
    var done=false;
    for(var i=0;i<indices.length;i++){var it=indices[i];if(it&&it.key==="vitality"&&it.score!=null){
      var nv=Math.round(it.score*(1-w)+b8*w);it.score=nv;it.need=!it.noData&&nv<70;
      if(typeof ixTierOf==="function")it.tier=ixTierOf({score:nv,noData:false});
      it.vitalitySrc="temp8";it.temp8=b8;done=true;break;}}
    return done;
  }
  if(_origMix){window.mixTempVitality=function(indices){if(indices&&indices.length&&mixFrom8(indices))return indices;return _origMix.apply(this,arguments)};
    window.mixTempVitality.__temp8Wrapped=true;window.mixTempVitality.__orig=_origMix;}
  /* === 工具 === */
  function tc(v){v=Number(v);if(isNaN(v))return {c:"#94A3B8",n:"缺"};if(v<35)return {c:"#3B82F6",n:"冷"};if(v<36)return {c:"#22C55E",n:"凉"};if(v<=37)return {c:"#EAB308",n:"温"};return {c:"#EF4444",n:"热"}}
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function pad(n){return n<10?"0"+n:""+n}
  function fmt(sec){return pad(Math.floor(sec/60))+":"+pad(sec%60)}
  function toast(msg){
    var t=document.getElementById("fhesT8Toast");
    if(!t){t=document.createElement("div");t.id="fhesT8Toast";t.style.cssText="position:fixed;left:50%;top:22px;transform:translateX(-50%);z-index:100001;background:#0F172A;color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.28);display:none;max-width:90vw;text-align:center";document.body.appendChild(t)}
    t.textContent=msg;t.style.display="block";
    if(t._tm)clearTimeout(t._tm);
    t._tm=setTimeout(function(){t.style.display="none"},2200);
  }
  /* === 通用多线折线（canvas 2d，逐点圆点） === */
  var LCOL=["#7C3AED","#0EA5E9","#10B981","#F59E0B","#EF4444","#8B5CF6","#EC4899","#14B8A6"];
  function mkChart(cv,series,title){
    if(!cv||!cv.getContext)return;
    var g=cv.getContext("2d"),W=cv.width,H=cv.height;g.fillStyle="#fff";g.fillRect(0,0,W,H);
    var lo=null,hi=null;series.forEach(function(se){(se.vals||[]).forEach(function(v){if(v==null||isNaN(v))return;lo=lo==null?v:Math.min(lo,v);hi=hi==null?v:Math.max(hi,v)})});
    if(lo==null){g.fillStyle="#94A3B8";g.font="12px sans-serif";g.fillText("暂无逐点数据",40,H/2);return}
    lo=Math.floor(lo-0.3);hi=Math.ceil(hi+0.3);if(hi-lo<1)hi=lo+1;
    var px=function(i,n){return 42+(n<=1?0:(W-52)*i/(n-1))},py=function(v){return 14+(H-34)*(1-(v-lo)/(hi-lo))};
    g.strokeStyle="#E2E8F0";g.lineWidth=1;for(var k=0;k<=4;k++){var yy=14+(H-34)*k/4;g.beginPath();g.moveTo(42,yy);g.lineTo(W-8,yy);g.stroke()}
    g.fillStyle="#64748B";g.font="10px sans-serif";g.fillText(hi.toFixed(1),2,18);g.fillText(lo.toFixed(1),2,H-12);
    series.forEach(function(se,si){var vals=se.vals||[],color=se.color||LCOL[si%LCOL.length];
      g.strokeStyle=color;g.lineWidth=se.dash?1:2;if(se.dash)g.setLineDash([4,3]);g.beginPath();var first=true;
      vals.forEach(function(v,i){if(v==null||isNaN(v)){first=true;return}var x=px(i,vals.length),y=py(v);if(first){g.moveTo(x,y);first=false}else g.lineTo(x,y)});g.stroke();g.setLineDash([]);
      if(!se.dash){g.fillStyle=color;vals.forEach(function(v,i){if(v==null||isNaN(v))return;var x=px(i,vals.length),y=py(v);g.beginPath();g.arc(x,y,2.2,0,Math.PI*2);g.fill()})}
    });
    if(title){g.fillStyle="#475569";g.font="11px sans-serif";g.fillText(title,42,H-2)}
  }
  function legendHtml(names){return '<div style="display:flex;flex-wrap:wrap;gap:6px 12px;margin:6px 0 10px;font-size:11px;color:#475569">'+names.map(function(n,i){return '<span><span style="display:inline-block;width:9px;height:9px;background:'+LCOL[i%LCOL.length]+';border-radius:2px;margin-right:3px;vertical-align:middle"></span>'+esc(n)+'</span>'}).join("")+'</div>'}
  /* === 从 readings 构造 8 点 series === */
  function posSeries(readings){return POS.map(function(p,i){return {name:p.name,color:LCOL[i%LCOL.length],vals:(readings&&readings[p.key])||[]}})}
  function avgSeries(curve){return {name:"8点均值",color:"#0F172A",dash:true,vals:curve||[]}}
  /* === 8 点监测弹层 === */
  var POS=CORE.POS,LBL={};POS.forEach(function(p){LBL[p.key]=p.name});
  var state=null,timer=null;
  function overlay(){var o=document.getElementById("fhesTemp8Overlay");
    if(!o){o=document.createElement("div");o.id="fhesTemp8Overlay";o.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.62);display:none;align-items:center;justify-content:center;padding:16px";document.body.appendChild(o)}
    return o;}
  function close(){var o=overlay();o.style.display="none";if(timer){clearInterval(timer);timer=null}state=null}
  function start(){
    state={startAt:Date.now(),durationSec:0,readings:{},round:0,total:30};
    POS.forEach(function(p){state.readings[p.key]=[]});
    var prev=latest();state.prefill={};
    if(prev&&prev.readings)POS.forEach(function(p){var a=prev.readings[p.key];if(a&&a.length)state.prefill[p.key]=a[a.length-1]});
    var o=overlay();o.style.display="flex";render();
    timer=setInterval(function(){if(!state)return;state.durationSec=Math.floor((Date.now()-state.startAt)/1000);var t=document.getElementById("fhesT8Timer");if(t)t.textContent=fmt(state.durationSec)+" / 30:00"},1000);
  }
  function render(){
    if(!state)return;var o=overlay();var done=state.round;
    var h='<div style="width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:17px">8 点温度基线监测</b><button onclick="window.__temp8.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    h+='<div style="font-size:12px;color:#64748B;margin-bottom:10px">下肢 8 个对称点 · 30 分钟每分钟一轮　<span id="fhesT8Round" style="display:inline-block;background:#EDE9FE;color:#6D28D9;font-weight:800;border-radius:20px;padding:2px 10px;margin:0 4px">第 '+done+' / 30 轮</span>　<span id="fhesT8Timer" style="color:#6D28D9;font-weight:700">'+fmt(state.durationSec)+' / 30:00</span></div>';
    h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">';
    POS.forEach(function(p){var arr=state.readings[p.key],last=arr.length?arr[arr.length-1]:state.prefill[p.key],cc=last!=null?tc(last):{c:"#E2E8F0",n:"待测"};
      h+='<div style="border:1px solid var(--border,#E2E8F0);border-radius:9px;padding:8px;background:'+cc.c+'18"><div style="font-size:12px;color:#475569;margin-bottom:4px">'+esc(p.name)+' <span style="float:right;color:'+cc.c+'">'+cc.n+'</span></div><input id="fhesT8_'+p.key+'" type="number" step="0.1" min="34" max="43" value="'+(last!=null?last:"")+'" placeholder="36.5" style="width:100%;padding:5px 7px;font-size:14px;border:1px solid #CBD5E1;border-radius:7px"></div>'});
    h+='</div>';
    h+='<div style="font-size:12px;color:#475569;font-weight:600;margin-bottom:2px">实时趋势（逐轮 · 8 点）</div>';
    h+='<canvas id="fhesT8LiveChart" width="520" height="140" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:2px"></canvas>';
    h+=legendHtml(POS.map(function(p){return p.name}));
    h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">';
    h+='<button onclick="window.__temp8.usePrev()" style="background:#F1F5F9;border:none;border-radius:8px;padding:7px 12px;cursor:pointer">沿用上轮值</button>';
    h+='<button id="fhesT8RecBtn" onclick="window.__temp8.record()" style="background:#6D28D9;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer;font-weight:700">记录本轮</button>';
    h+='<button onclick="window.__temp8.finish()" style="background:#2D8B6F;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer">结束并出报告</button></div>';
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7">本监测仅评估下肢温度对称性与变化趋势，<b>不属于医学诊断</b>，不替代医院检查与执业医师判断。温度异常仅提示关注循环与下次重点观察。如有不适请及时就医。</p></div>';
    o.innerHTML=h;
    mkChart(document.getElementById("fhesT8LiveChart"),posSeries(state.readings),"轮次 → 温度（℃）");
  }
  function readInputs(){POS.forEach(function(p){var el=document.getElementById("fhesT8_"+p.key);if(!el)return;var v=parseFloat(el.value);if(!isNaN(v)&&v>=34&&v<=43){state.readings[p.key].push(Math.round(v*10)/10);state.prefill[p.key]=Math.round(v*10)/10}})}
  function usePrev(){if(!state)return;POS.forEach(function(p){var el=document.getElementById("fhesT8_"+p.key);if(el&&state.prefill[p.key]!=null)el.value=state.prefill[p.key]})}
  function record(){
    if(!state)return;
    readInputs();state.round++;
    var badge=document.getElementById("fhesT8Round");if(badge)badge.textContent="第 "+state.round+" / 30 轮";
    mkChart(document.getElementById("fhesT8LiveChart"),posSeries(state.readings),"轮次 → 温度（℃）");
    var b=document.getElementById("fhesT8RecBtn");if(b){b.style.background="#2D8B6F";b.textContent="✓ 已记录 "+state.round+" 轮";setTimeout(function(){if(b){b.style.background="#6D28D9";b.textContent="记录本轮"}},900)}
    toast("✓ 已记录第 "+state.round+" / 30 轮 · 8 点");
  }
  function finish(){
    if(!state)return;readInputs();state.durationSec=Math.floor((Date.now()-state.startAt)/1000);
    var score=CORE.score({readings:state.readings,durationSec:state.durationSec,mode:"manual"});
    var sess={id:"T8"+Date.now().toString(36),ts:Date.now(),durationSec:state.durationSec,isReferenceOnly:score.isReferenceOnly,mode:"manual",readings:state.readings,scores:{A:score.A,G:score.G,T:score.T,baseline8:score.baseline8},report:score.report};
    var a=sessLoad();a.push(sess);sessSave(a);
    if(timer){clearInterval(timer);timer=null}
    showReport(sess,score);
  }
  function showReport(sess,score){
    var o=overlay();var b8=score.baseline8,ref=score.isReferenceOnly;
    var h='<div style="width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:17px">监测报告</b><button onclick="window.__temp8.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    if(b8==null){h+='<div style="padding:14px;background:#FEF2F2;border-radius:9px;color:#991B1B">有效测温点不足 50%，本次不评分。请补全测温点后重新监测。</div>'}
    else{
      h+='<div style="text-align:center;padding:10px;background:linear-gradient(135deg,#6D28D9,#2D8B6F);color:#fff;border-radius:10px;margin-bottom:12px"><div style="font-size:13px;opacity:.9">温度基线指数 · 8 点综合</div><div style="font-size:38px;font-weight:800;line-height:1.2">'+b8+'</div><div style="font-size:12px;opacity:.9">双侧对称 A='+score.A+' · 梯度 G='+score.G+' · 温度水平 T='+score.T+(ref?'　【仅供参考·不足28分钟】':'')+'</div></div>';
      h+='<div style="font-size:13px;font-weight:600;margin-bottom:2px">8 个测温点 · 逐轮折线</div>';
      h+='<canvas id="fhesT8Chart" width="520" height="220" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:2px"></canvas>';
      h+=legendHtml(POS.map(function(p){return p.name}).concat(["8点均值(虚线)"]));
      var an=score.report.anomalies||[];h+='<div style="font-size:13px;line-height:1.9">';
      if(an.length)an.forEach(function(x){h+='<div style="color:'+(x.level==="warn"?"#B45309":"#475569")+'">· '+esc(x.text)+'</div>'});
      else h+='<div style="color:#2D8B6F">· 双侧温差、梯度方向与温度水平均在观察区间内</div>';h+='</div>';
    }
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7;margin-top:10px">本报告仅供个人健康自我管理参考，<b>不属于医学服务</b>，不替代医院检查与执业医师判断。如有不适请及时就医，紧急情况请拨打 120。</p></div>';
    o.innerHTML=h;
    if(b8!=null){var ss=posSeries(sess.readings);ss.push(avgSeries(score.report.curve));mkChart(document.getElementById("fhesT8Chart"),ss,"轮次 → 温度（℃）")}
  }
  /* === 历史与趋势：包装 ebTrendHtml 追加 8 点温度趋势区块 === */
  function t8Date(ts){try{var d=new Date(ts);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+" "+pad(d.getHours())+":"+pad(d.getMinutes())}catch(e){return ""}}
  function t8TrendSection(){
    var a=sessLoad().slice().sort(function(x,y){return (x.ts||0)-(y.ts||0)});
    var h='<div class="cr-card" style="margin-top:12px"><h2>8 点温度趋势</h2>';
    if(!a.length){h+='<div style="font-size:13px;color:var(--text-light);padding:10px;border:1px dashed var(--border);border-radius:10px">尚无 8 点温度会话记录。完成一次 30 分钟监测后，这里会显示历次指数趋势与各次 8 点逐轮折线。</div>'}
    else{
      h+='<div style="font-size:13px;color:var(--text-light);margin-bottom:4px">历次温度基线指数（baseline8 · 0–100，非医学评估）</div>';
      h+='<canvas id="t8TrendChart" width="640" height="150" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:8px"></canvas>';
      h+='<div style="font-size:13px;color:var(--text-light);margin:8px 0 4px">历次记录（'+a.length+' 条，点击展开该次 8 点逐轮折线）</div>';
      a.slice().reverse().forEach(function(s){
        var b=s.scores&&s.scores.baseline8, rounds=0;try{rounds=(s.readings[POS[0].key]||[]).length}catch(e){}
        h+='<div style="border:1px solid var(--border,#E2E8F0);border-radius:9px;margin-bottom:6px;overflow:hidden">';
        h+='<div onclick="window.__temp8.toggleHist(\''+s.id+'\')" style="padding:8px 10px;cursor:pointer;display:flex;justify-content:space-between;font-size:13px"><span>'+t8Date(s.ts)+'　指数 <b style="color:#6D28D9">'+(b==null?"未评分":b)+'</b>'+(s.isReferenceOnly?' <span style="color:#B45309">参考</span>':'')+'</span><span style="color:#64748B">'+rounds+' 轮 ▾</span></div>';
        h+='<div id="t8h_'+s.id+'" style="display:none;padding:8px;border-top:1px solid #E2E8F0"><div id="t8hc_'+s.id+'"></div>'+legendHtml(POS.map(function(p){return p.name}))+'</div></div>';
      });
    }
    h+='</div>';return h;
  }
  function drawTrendCharts(){
    var cv=document.getElementById("t8TrendChart");if(!cv||!cv.getContext)return;
    var a=sessLoad().slice().sort(function(x,y){return (x.ts||0)-(y.ts||0)});
    var vals=a.map(function(s){return s.scores&&s.scores.baseline8!=null?s.scores.baseline8:null});
    mkChart(cv,[{name:"baseline8",color:"#6D28D9",vals:vals}],"历次 → 温度基线指数");
  }
  function toggleHist(id){
    var box=document.getElementById("t8h_"+id);if(!box)return;
    var open=box.style.display!=="none";box.style.display=open?"none":"block";
    if(!open){var host=document.getElementById("t8hc_"+id);if(host&&!host.firstChild){var cv=document.createElement("canvas");cv.width=640;cv.height=200;cv.style.cssText="width:100%;border:1px solid #E2E8F0;border-radius:8px";host.appendChild(cv);var s=null,arr=sessLoad();for(var i=0;i<arr.length;i++)if(arr[i].id===id){s=arr[i];break}if(s)mkChart(cv,posSeries(s.readings),"轮次 → 温度（℃）")}}
  }
  var _origTrend=(typeof window.ebTrendHtml==="function")?window.ebTrendHtml:null;
  if(_origTrend&&!_origTrend.__temp8Wrapped){
    var wt=function(){var base=_origTrend.apply(this,arguments);try{var extra=t8TrendSection();setTimeout(drawTrendCharts,30);return base+extra}catch(e){return base}};
    wt.__temp8Wrapped=true;wt.__orig=_origTrend;window.ebTrendHtml=wt;
  }

  /* ===== ui1.2 四项调整 ===== */
  /* 调整3：温度计分口径——融合一条链，出口唯一，不产生第二个分数 */
  function tempBasis(){
    try{
      var s=latest();
      if(validSession(s))return {src:"temp8",value:s.scores.baseline8,w:(typeof ALGO!=="undefined"&&ALGO&&ALGO.tempW!=null)?Number(ALGO.tempW):0.25};
      var d=(typeof ebCellData==="function")?ebCellData():null;
      if(d&&d.temp!=null&&d.temp!==""&&typeof tempScoreOf==="function"){var v=tempScoreOf(d.temp);if(v!=null)return {src:"temp25",value:v,w:(typeof ALGO!=="undefined"&&ALGO&&ALGO.tempW!=null)?Number(ALGO.tempW):0.25}}
    }catch(e){}
    return {src:"none",value:null,w:0};
  }
  /* 调整1：温度监测区归组（DOM 包装，核心源码零改，幂等） */
  function groupZone(){
    try{
      var inp=document.querySelector('input[aria-label="温度基线"]');if(!inp)return;
      var row=inp.parentElement;if(!row||row.querySelector('#fhesTemp8ZoneLabel'))return;
      var lab=document.createElement('div');lab.id='fhesTemp8ZoneLabel';
      lab.style.cssText='font-size:13px;font-weight:800;color:#6D28D9;margin:14px 0 6px;border-left:3px solid #0EA5E9;padding-left:8px';
      lab.textContent='温度监测（单值补录 + 8 点精测 · 同一活力出口）';
      row.parentNode.insertBefore(lab,row);
      var entry=document.getElementById('fhesT8Entry');
      if(entry&&entry.parentNode&&entry.parentNode!==row.parentNode)row.parentNode.insertBefore(entry,row.nextSibling);
    }catch(e){}
  }
  /* 调整2：合并保存——静默落库 8 点会话（不弹报告） */
  function save8Silent(){
    if(!state||!state.round)return 0;
    try{
      readInputs();var dur=Math.floor((Date.now()-state.startAt)/1000);
      var sc=CORE.score({readings:state.readings,durationSec:dur,mode:"manual"});
      var sess={id:"T8"+Date.now().toString(36),ts:Date.now(),durationSec:dur,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:state.readings,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8},report:sc.report};
      var a=sessLoad();a.push(sess);sessSave(a);var n=state.round;
      if(timer){clearInterval(timer);timer=null}
      state=null;return n;
    }catch(e){return 0}
  }
  var _origCellDone=(typeof window.ebCellDone==="function")?window.ebCellDone:null;
  if(_origCellDone&&!_origCellDone.__t8ui12){
    var wcd=function(){var r=_origCellDone.apply(this,arguments);var n=0;try{n=save8Silent()}catch(e){}try{toast(n?("✓ 已保存细胞活力 + 8 点温度（"+n+" 轮）"):"✓ 已保存细胞活力（温度单值）")}catch(e){}return r};
    wcd.__t8ui12=true;wcd.__orig=_origCellDone;window.ebCellDone=wcd;
  }
  /* 调整4：细胞活力调节台升为顶级 tab（与身心觉察/详细自查同级） */
  try{
    if(window.JD_SUBS&&window.JD_SUBS.indexOf("细胞活力调节台")<0)window.JD_SUBS.push("细胞活力调节台");
    var _origJdSet=(typeof window.jdSubSet==="function")?window.jdSubSet:null;
    if(_origJdSet&&!_origJdSet.__t8ui12){
      var wjs=function(i){if(i===2){window.jdSub=2;try{window.renderJiadao()}catch(e){}try{window.scrollTo(0,0)}catch(e){}return}return _origJdSet.apply(this,arguments)};
      wjs.__t8ui12=true;wjs.__orig=_origJdSet;window.jdSubSet=wjs;
    }
    var _origJdRender=(typeof window.renderJiadao==="function")?window.renderJiadao:null;
    if(_origJdRender&&!_origJdRender.__t8ui12){
      var wjr=function(){
        try{if(window.jdSub===2){var box=document.getElementById("jiadaoBox");if(box){var nav=window.jdSubNavHtml?window.jdSubNavHtml():"";var cell=window.ebCellHtml?window.ebCellHtml():"";box.innerHTML=nav+'<div class="card"><div class="card-title">细胞活力调节台 · 温度监测与活力</div>'+cell+'</div>';setTimeout(function(){try{groupZone();mount()}catch(e){}},30);return}}}
        catch(e){}
        return _origJdRender.apply(this,arguments);
      };
      wjr.__t8ui12=true;wjr.__orig=_origJdRender;window.renderJiadao=wjr;
    }
  }catch(e){}

  /* === 入口按钮：挂到身心觉察温度区旁（幂等、容器守卫） === */
  function mount(){
    try{
      if(document.getElementById("fhesT8Entry"))return;
      var host=document.getElementById("ebCellBox")||document.querySelector(".eb-tc-done")||document.querySelector('input[aria-label="温度基线"]');
      if(!host)return;
      var wrap=document.createElement("div");wrap.id="fhesT8Entry";wrap.style.cssText="margin:10px 0";
      wrap.innerHTML='<button onclick="window.__temp8.start()" style="width:100%;background:#0EA5E9;color:#fff;border:none;border-radius:9px;padding:9px;font-size:14px;font-weight:700;cursor:pointer">开始 8 点温度监测（30 分钟 · 240 条）</button>';
      var anchor=document.querySelector(".eb-tc-done");
      if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(wrap,anchor);else host.appendChild(wrap);groupZone();
    }catch(e){}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){mount();setTimeout(mount,400);setTimeout(mount,1200)});
  else{mount();setTimeout(mount,400);setTimeout(mount,1200)}
  try{var mo=new MutationObserver(function(){var host=document.getElementById("ebCellBox");if(host&&!document.getElementById("fhesT8Entry"))mount()});mo.observe(document.body,{childList:true,subtree:true})}catch(e){}
  /* === 公开 API === */
  window.__temp8={
    core:CORE,uiVer:"1.2",tempBasis:tempBasis,groupZone:groupZone,save8Silent:save8Silent,start:start,record:record,usePrev:usePrev,finish:finish,close:close,
    score:function(sess){return CORE.score(sess)},sessions:sessLoad,latest:latest,validSession:validSession,
    mixFrom8:mixFrom8,key:SK,mark:"__FHES_TEMP8_CLI_V1__",toast:toast,toggleHist:toggleHist,
    trendSection:t8TrendSection,drawTrendCharts:drawTrendCharts,mkChart:mkChart,posSeries:posSeries
  };
  mount();
}();
</script>'''

def main():
    import io, os, sys, hashlib
    TARGET = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
    OLD_TAG = '<script id="fhesTemp8CliBlock">'
    if not os.path.exists(TARGET):
        print("ERR target missing"); sys.exit(2)
    with io.open(TARGET, "r", encoding="utf-8", newline="") as f: s = f.read()
    if OLD_TAG not in s:
        print("ERR old block not found"); sys.exit(3)
    i = s.index(OLD_TAG); j = s.index("</script>", i) + len("</script>")
    block = BLOCK_HEAD + CORE_SRC + "\n" + BLOCK_TAIL
    block = block.replace("\r\n", "\n").replace("\n", "\r\n")
    out = s[:i] + block + s[j:]
    with io.open(TARGET, "w", encoding="utf-8", newline="") as f: f.write(out)
    b = open(TARGET, "rb").read()
    print("OK md5=", hashlib.md5(b).hexdigest()[:8], "bytes=", len(b))
    print("CRLF=%d bareLF=%d bareCR=%d" % (b.count(b"\r\n"), b.count(b"\n")-b.count(b"\r\n"), b.count(b"\r")-b.count(b"\r\n")))

if __name__ == "__main__":
    main()
