# -*- coding: utf-8 -*-
"""FHES 8点温度 · 交互整改 ADV 注入（替换旧注入块，非追加）
- toast + 轮次徽标 + 录入实时8线折线
- 报告8点逐点折线（8色图例+平均虚线）
- 入口区加「查看历史」按钮 → 历史面板（历次baseline8趋势+按客户会话可展开8点折线）
- 保留单一 IIFE / __FHES_TEMP8_ADV_V1__ / uiVer=1.1 / 内核零改
"""
import io, os, sys, hashlib

TARGET = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html"
CORE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_temp8_core.js"
OLD_TAG = '<script id="fhesTemp8AdvBlock">'

def load_core():
    with io.open(CORE, "r", encoding="utf-8", newline="") as f:
        return f.read().strip()

CORE_SRC = load_core()

BLOCK_HEAD = '''<script id="fhesTemp8AdvBlock">/* __FHES_TEMP8_ADV_V1__ · 8点温度基线监测 · ADV · uiVer=1.2 · 内核零改 */
!function(){
  if(window.__FHES_TEMP8_ADV_DONE__)return;window.__FHES_TEMP8_ADV_DONE__=true;
  /* === 算法核心（_temp8_core.js 逐字内嵌，与 CLI 同源） === */
'''

BLOCK_TAIL = r'''
  /* === 存储：独立 key，滚动 50 条 === */
  var SK="wb_fhes_cons_temp8Sessions";
  function sessLoad(){try{var a=JSON.parse(localStorage.getItem(SK)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}
  function latest(){var a=sessLoad();return a.length?a[a.length-1]:null}
  function ofCid(cid){var a=sessLoad().filter(function(s){return s.cid===cid});return a.length?a[a.length-1]:null}
  function tc(v){v=Number(v);if(isNaN(v))return{c:"#94A3B8",n:"缺"};if(v<35)return{c:"#3B82F6",n:"冷"};if(v<36)return{c:"#22C55E",n:"凉"};if(v<=37)return{c:"#EAB308",n:"温"};return{c:"#EF4444",n:"热"}}
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function pad(n){return n<10?"0"+n:""+n}
  function fmt(sec){return pad(Math.floor(sec/60))+":"+pad(sec%60)}
  function toast(msg){
    var t=document.getElementById("fhesT8AdvToast");
    if(!t){t=document.createElement("div");t.id="fhesT8AdvToast";t.style.cssText="position:fixed;left:50%;top:22px;transform:translateX(-50%);z-index:100001;background:#0F172A;color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.28);display:none;max-width:90vw;text-align:center";document.body.appendChild(t)}
    t.textContent=msg;t.style.display="block";if(t._tm)clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.display="none"},2200);
  }
  /* === 通用多线折线 === */
  var LCOL=["#7C3AED","#0EA5E9","#10B981","#F59E0B","#EF4444","#8B5CF6","#EC4899","#14B8A6"];
  function mkChart(cv,series,title){
    if(!cv||!cv.getContext)return;var g=cv.getContext("2d"),W=cv.width,H=cv.height;g.fillStyle="#fff";g.fillRect(0,0,W,H);
    var lo=null,hi=null;series.forEach(function(se){(se.vals||[]).forEach(function(v){if(v==null||isNaN(v))return;lo=lo==null?v:Math.min(lo,v);hi=hi==null?v:Math.max(hi,v)})});
    if(lo==null){g.fillStyle="#94A3B8";g.font="12px sans-serif";g.fillText("暂无逐点数据",40,H/2);return}
    lo=Math.floor(lo-0.3);hi=Math.ceil(hi+0.3);if(hi-lo<1)hi=lo+1;
    var px=function(i,n){return 42+(n<=1?0:(W-52)*i/(n-1))},py=function(v){return 14+(H-34)*(1-(v-lo)/(hi-lo))};
    g.strokeStyle="#E2E8F0";g.lineWidth=1;for(var k=0;k<=4;k++){var yy=14+(H-34)*k/4;g.beginPath();g.moveTo(42,yy);g.lineTo(W-8,yy);g.stroke()}
    g.fillStyle="#64748B";g.font="10px sans-serif";g.fillText(hi.toFixed(1),2,18);g.fillText(lo.toFixed(1),2,H-12);
    series.forEach(function(se,si){var vals=se.vals||[],color=se.color||LCOL[si%LCOL.length];g.strokeStyle=color;g.lineWidth=se.dash?1:2;if(se.dash)g.setLineDash([4,3]);g.beginPath();var first=true;
      vals.forEach(function(v,i){if(v==null||isNaN(v)){first=true;return}var x=px(i,vals.length),y=py(v);if(first){g.moveTo(x,y);first=false}else g.lineTo(x,y)});g.stroke();g.setLineDash([]);
      if(!se.dash){g.fillStyle=color;vals.forEach(function(v,i){if(v==null||isNaN(v))return;var x=px(i,vals.length),y=py(v);g.beginPath();g.arc(x,y,2.2,0,Math.PI*2);g.fill()})}
    });if(title){g.fillStyle="#475569";g.font="11px sans-serif";g.fillText(title,42,H-2)}
  }
  function legendHtml(names){return '<div style="display:flex;flex-wrap:wrap;gap:6px 12px;margin:6px 0 10px;font-size:11px;color:#475569">'+names.map(function(n,i){return '<span><span style="display:inline-block;width:9px;height:9px;background:'+LCOL[i%LCOL.length]+';border-radius:2px;margin-right:3px;vertical-align:middle"></span>'+esc(n)+'</span>'}).join("")+'</div>'}
  var CORE=window.__FHES_TEMP8_CORE__,POS=CORE.POS,t8State=null,timer=null;
  function posSeries(readings){return POS.map(function(p,i){return {name:p.name,color:LCOL[i%LCOL.length],vals:(readings&&readings[p.key])||[]}})}
  function avgSeries(curve){return {name:"8点均值",color:"#0F172A",dash:true,vals:curve||[]}}
  function overlay(){var o=document.getElementById("fhesT8AdvOverlay");if(!o){o=document.createElement("div");o.id="fhesT8AdvOverlay";o.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.62);display:none;align-items:center;justify-content:center;padding:16px";document.body.appendChild(o)}return o}
  function close(){var o=overlay();o.style.display="none";if(timer){clearInterval(timer);timer=null}t8State=null}
  function clientOptions(sel){var cs=(typeof window.state!=="undefined"&&window.state&&window.state.clients)||[];var h='<select id="fhesT8AdvCid" style="width:100%;padding:6px;font-size:14px;border:1px solid #CBD5E1;border-radius:7px"><option value="">— 选择客户 —</option>';cs.forEach(function(c){h+='<option value="'+esc(c.id)+'"'+(sel===c.id?' selected':'')+'>'+esc(c.name||c.id)+'</option>'});return h+'</select>'}
  function start(){
    var cid=document.getElementById("fhesT8AdvCid")?document.getElementById("fhesT8AdvCid").value:"";
    if(!cid){alert("请先选择客户");return}
    t8State={cid:cid,startAt:Date.now(),durationSec:0,readings:{},round:0,total:30,prefill:{}};
    POS.forEach(function(p){t8State.readings[p.key]=[]});
    var prev=ofCid(cid);if(prev&&prev.readings)POS.forEach(function(p){var a=prev.readings[p.key];if(a&&a.length)t8State.prefill[p.key]=a[a.length-1]});
    var o=overlay();o.style.display="flex";render();
    timer=setInterval(function(){if(!t8State)return;t8State.durationSec=Math.floor((Date.now()-t8State.startAt)/1000);var t=document.getElementById("fhesT8AdvTimer");if(t)t.textContent=fmt(t8State.durationSec)+" / 30:00"},1000);
  }
  function render(){
    if(!t8State)return;var o=overlay(),done=t8State.round;
    var h='<div style="width:100%;max-width:600px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:17px">8 点温度基线监测 · 顾问代录入</b><button onclick="window.__temp8adv.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    h+='<div style="font-size:12px;color:#64748B;margin-bottom:10px">下肢 8 对称点 · 30 分钟每分钟一轮　<span id="fhesT8AdvRound" style="display:inline-block;background:#E0F2FE;color:#0284C7;font-weight:800;border-radius:20px;padding:2px 10px;margin:0 4px">第 '+done+' / 30 轮</span>　<span id="fhesT8AdvTimer" style="color:#0369A1;font-weight:700">'+fmt(t8State.durationSec)+' / 30:00</span></div>';
    h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">';
    POS.forEach(function(p){var arr=t8State.readings[p.key],last=arr.length?arr[arr.length-1]:t8State.prefill[p.key],cc=last!=null?tc(last):{c:"#E2E8F0",n:"待测"};
      h+='<div style="border:1px solid #E2E8F0;border-radius:9px;padding:8px;background:'+cc.c+'18"><div style="font-size:12px;color:#475569;margin-bottom:4px">'+esc(p.name)+' <span style="float:right;color:'+cc.c+'">'+cc.n+'</span></div><input id="fhesT8Adv_'+p.key+'" type="number" step="0.1" min="34" max="43" value="'+(last!=null?last:"")+'" placeholder="36.5" style="width:100%;padding:5px 7px;font-size:14px;border:1px solid #CBD5E1;border-radius:7px"></div>'});
    h+='</div><div style="font-size:12px;color:#475569;font-weight:600;margin-bottom:2px">实时趋势（逐轮 · 8 点）</div>';
    h+='<canvas id="fhesT8AdvLiveChart" width="520" height="140" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:2px"></canvas>';
    h+=legendHtml(POS.map(function(p){return p.name}));
    h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">';
    h+='<button onclick="window.__temp8adv.usePrev()" style="background:#F1F5F9;border:none;border-radius:8px;padding:7px 12px;cursor:pointer">沿用上轮值</button>';
    h+='<button id="fhesT8AdvRecBtn" onclick="window.__temp8adv.record()" style="background:#0284C7;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer;font-weight:700">记录本轮</button>';
    h+='<button onclick="window.__temp8adv.finish()" style="background:#2D8B6F;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer">结束并出报告</button></div>';
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7">仅评估下肢温度对称性与趋势，<b>不属于医学诊断</b>。温度异常仅提示关注循环与下次观察，不替代医院检查与执业医师判断。</p></div>';
    o.innerHTML=h;mkChart(document.getElementById("fhesT8AdvLiveChart"),posSeries(t8State.readings),"轮次 → 温度（℃）");
  }
  function readInputs(){POS.forEach(function(p){var el=document.getElementById("fhesT8Adv_"+p.key);if(!el)return;var v=parseFloat(el.value);if(!isNaN(v)&&v>=34&&v<=43){t8State.readings[p.key].push(Math.round(v*10)/10);t8State.prefill[p.key]=Math.round(v*10)/10}})}
  function usePrev(){if(!t8State)return;POS.forEach(function(p){var el=document.getElementById("fhesT8Adv_"+p.key);if(el&&t8State.prefill[p.key]!=null)el.value=t8State.prefill[p.key]})}
  function record(){
    if(!t8State)return;readInputs();t8State.round++;
    var badge=document.getElementById("fhesT8AdvRound");if(badge)badge.textContent="第 "+t8State.round+" / 30 轮";
    mkChart(document.getElementById("fhesT8AdvLiveChart"),posSeries(t8State.readings),"轮次 → 温度（℃）");
    var b=document.getElementById("fhesT8AdvRecBtn");if(b){b.style.background="#2D8B6F";b.textContent="✓ 已记录 "+t8State.round+" 轮";setTimeout(function(){if(b){b.style.background="#0284C7";b.textContent="记录本轮"}},900)}
    toast("✓ 已记录第 "+t8State.round+" / 30 轮 · 8 点");
  }
  function finish(){
    if(!t8State)return;readInputs();t8State.durationSec=Math.floor((Date.now()-t8State.startAt)/1000);
    var sc=CORE.score({readings:t8State.readings,durationSec:t8State.durationSec,mode:"manual"});
    var sess={id:"T8A"+Date.now().toString(36),ts:Date.now(),cid:t8State.cid,durationSec:t8State.durationSec,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:t8State.readings,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8},report:sc.report};
    var a=sessLoad();a.push(sess);sessSave(a);if(timer){clearInterval(timer);timer=null}showReport(sess,sc);
  }
  function openForm(){var o=overlay();var h='<div style="width:100%;max-width:420px;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:17px">8 点温度监测 · 顾问代录入</b><button onclick="window.__temp8adv.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    h+='<div style="font-size:13px;color:#475569;margin-bottom:10px">选择客户后开始 30 分钟监测（每分钟录入 8 点，共 240 条）。</div><div style="margin-bottom:12px">'+clientOptions()+'</div>';
    h+='<button onclick="window.__temp8adv.start()" style="width:100%;background:#0284C7;color:#fff;border:none;border-radius:9px;padding:9px;font-weight:700;cursor:pointer">开始监测</button></div>';o.innerHTML=h;o.style.display="flex";
  }
  function showReport(sess,sc){
    var o=overlay(),b8=sc.baseline8,ref=sc.isReferenceOnly;
    var h='<div style="width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:17px">监测报告</b><button onclick="window.__temp8adv.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    if(b8==null)h+='<div style="padding:14px;background:#FEF2F2;border-radius:9px;color:#991B1B">有效测温点不足 50%，本次不评分。</div>';
    else{
      h+='<div style="text-align:center;padding:10px;background:linear-gradient(135deg,#0284C7,#2D8B6F);color:#fff;border-radius:10px;margin-bottom:12px"><div style="font-size:13px;opacity:.9">温度基线指数 · 8 点综合</div><div style="font-size:38px;font-weight:800">'+b8+'</div><div style="font-size:12px;opacity:.9">A='+sc.A+' · G='+sc.G+' · T='+sc.T+(ref?'　【仅供参考·不足28分钟】':'')+'</div></div>';
      h+='<div style="font-size:13px;font-weight:600;margin-bottom:2px">8 个测温点 · 逐轮折线</div>';
      h+='<canvas id="fhesT8AdvChart" width="520" height="220" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:2px"></canvas>';
      h+=legendHtml(POS.map(function(p){return p.name}).concat(["8点均值(虚线)"]));
      var an=sc.report.anomalies||[];h+='<div style="font-size:13px;line-height:1.9">';
      if(an.length)an.forEach(function(x){h+='<div style="color:'+(x.level==="warn"?"#B45309":"#475569")+'">· '+esc(x.text)+'</div>'});else h+='<div style="color:#2D8B6F">· 双侧温差、梯度方向与温度水平均在观察区间内</div>';h+='</div>';
    }
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7;margin-top:10px">仅供个人健康管理参考，<b>不属于医学服务</b>，不替代医院检查与执业医师判断。</p></div>';
    o.innerHTML=h;if(b8!=null){var ss=posSeries(sess.readings);ss.push(avgSeries(sc.report.curve));mkChart(document.getElementById("fhesT8AdvChart"),ss,"轮次 → 温度（℃）")}
  }
  /* === 历史面板：入口按钮打开 === */
  function t8Date(ts){try{var d=new Date(ts);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+" "+pad(d.getHours())+":"+pad(d.getMinutes())}catch(e){return ""}}
  function cname(cid){var cs=(typeof window.state!=="undefined"&&window.state&&window.state.clients)||[];for(var i=0;i<cs.length;i++)if(cs[i].id===cid)return cs[i].name||cid;return cid}
  function openHistory(){
    var o=overlay();var all=sessLoad().slice().sort(function(x,y){return (x.ts||0)-(y.ts||0)});
    var h='<div style="width:100%;max-width:620px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:17px">8 点温度 · 历次与趋势</b><button onclick="window.__temp8adv.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    if(!all.length){h+='<div style="font-size:13px;color:#64748B;padding:10px;border:1px dashed #E2E8F0;border-radius:10px">尚无 8 点温度会话记录。完成一次 30 分钟监测后，这里会显示历次指数趋势与各次 8 点逐轮折线。</div>'}
    else{
      h+='<div style="font-size:13px;color:#475569;margin-bottom:4px">历次温度基线指数（baseline8 · 0–100，非医学评估）</div>';
      h+='<canvas id="t8AdvTrendChart" width="580" height="150" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:8px"></canvas>';
      h+='<div style="font-size:13px;color:#475569;margin:8px 0 4px">历次记录（'+all.length+' 条，点击展开该次 8 点逐轮折线）</div>';
      all.slice().reverse().forEach(function(s){var b=s.scores&&s.scores.baseline8,rounds=0;try{rounds=(s.readings[POS[0].key]||[]).length}catch(e){}
        h+='<div style="border:1px solid #E2E8F0;border-radius:9px;margin-bottom:6px;overflow:hidden"><div onclick="window.__temp8adv.toggleHist(\''+s.id+'\')" style="padding:8px 10px;cursor:pointer;display:flex;justify-content:space-between;font-size:13px"><span>'+esc(cname(s.cid))+' · '+t8Date(s.ts)+'　指数 <b style="color:#0284C7">'+(b==null?"未评分":b)+'</b>'+(s.isReferenceOnly?' <span style="color:#B45309">参考</span>':'')+'</span><span style="color:#64748B">'+rounds+' 轮 ▾</span></div>';
        h+='<div id="t8Advh_'+s.id+'" style="display:none;padding:8px;border-top:1px solid #E2E8F0"><div id="t8Advhc_'+s.id+'"></div>'+legendHtml(POS.map(function(p){return p.name}))+'</div></div>'});
    }
    h+='</div>';o.innerHTML=h;o.style.display="flex";
    if(all.length){var cv=document.getElementById("t8AdvTrendChart");mkChart(cv,[{name:"baseline8",color:"#0284C7",vals:all.map(function(s){return s.scores&&s.scores.baseline8!=null?s.scores.baseline8:null})}],"历次 → 温度基线指数")}
  }
  function toggleHist(id){var box=document.getElementById("t8Advh_"+id);if(!box)return;var open=box.style.display!=="none";box.style.display=open?"none":"block";
    if(!open){var host=document.getElementById("t8Advhc_"+id);if(host&&!host.firstChild){var cv=document.createElement("canvas");cv.width=580;cv.height=200;cv.style.cssText="width:100%;border:1px solid #E2E8F0;border-radius:8px";host.appendChild(cv);var s=null,arr=sessLoad();for(var i=0;i<arr.length;i++)if(arr[i].id===id){s=arr[i];break}if(s)mkChart(cv,posSeries(s.readings),"轮次 → 温度（℃）")}}}

  /* ===== ui1.2 四项调整（顾问端） ===== */
  /* 调整3：温度计分口径（顾问端以 8 点会话为权威，ALGO_DEF 已标 temp8On/W/Weights） */
  function tempBasis(cid){
    try{var s=cid?ofCid(cid):latest();if(s&&validSession(s))return {src:"temp8",value:s.scores.baseline8,w:0.25}}catch(e){}
    return {src:"none",value:null,w:0.25};
  }
  /* 调整1：温度监测归组——入口区加统一分组标题（DOM 包装，幂等） */
  function groupZone(){
    try{
      var e=document.getElementById('fhesT8AdvEntry');if(!e)return;
      if(document.getElementById('fhesT8AdvZoneLabel'))return;
      var lab=document.createElement('div');lab.id='fhesT8AdvZoneLabel';
      lab.style.cssText='font-size:13px;font-weight:800;color:#0369A1;margin:8px 0 4px;border-left:3px solid #0EA5E9;padding-left:8px';
      lab.textContent='温度监测（采集表单值 + 8 点精测 · 同一活力出口）';
      e.parentNode.insertBefore(lab,e);
    }catch(e){}
  }
  /* 调整2：合并保存——包装 stSaveDev，静默落库 8 点会话 */
  function save8Silent(){
    if(!t8State||!t8State.round)return 0;
    try{
      readInputs();var dur=Math.floor((Date.now()-t8State.startAt)/1000);
      var sc=CORE.score({readings:t8State.readings,durationSec:dur,mode:"manual"});
      var sess={id:"T8A"+Date.now().toString(36),ts:Date.now(),cid:t8State.cid,durationSec:dur,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:t8State.readings,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8},report:sc.report};
      var a=sessLoad();a.push(sess);sessSave(a);var n=t8State.round;
      if(timer){clearInterval(timer);timer=null}
      t8State=null;return n;
    }catch(e){return 0}
  }
  var _origStSave=(typeof window.stSaveDev==="function")?window.stSaveDev:null;
  if(_origStSave&&!_origStSave.__t8ui12){
    var wst=function(){var r=_origStSave.apply(this,arguments);var n=0;try{n=save8Silent()}catch(e){}try{toast(n?("✓ 已保存采集记录 + 8 点温度（"+n+" 轮）"):"✓ 已保存采集记录（温度单值）")}catch(e){}return r};
    wst.__t8ui12=true;wst.__orig=_origStSave;window.stSaveDev=wst;
  }

  /* === mount：入口 + 查看历史 === */
  function mount(){
    try{
      if(document.getElementById("fhesT8AdvEntry"))return;
      var box=document.getElementById("stDevBox")||document.querySelector('.station-dev')||null;var anchor=null;
      var btns=document.querySelectorAll("button");for(var i=0;i<btns.length;i++){if(btns[i].textContent&&btns[i].textContent.indexOf("新增采集记录")>=0){anchor=btns[i];break}}
      var wrap=document.createElement("div");wrap.id="fhesT8AdvEntry";wrap.style.cssText="margin:8px 0";
      var n=sessLoad().length;
      wrap.innerHTML='<button onclick="window.__temp8adv.openForm()" style="width:100%;background:#0EA5E9;color:#fff;border:none;border-radius:9px;padding:9px;font-weight:700;cursor:pointer">开始 8 点温度监测（30 分钟 · 240 条）</button>'+
        '<button onclick="window.__temp8adv.openHistory()" style="width:100%;margin-top:6px;background:#F1F5F9;color:#0C4A6E;border:1px solid #BAE6FD;border-radius:9px;padding:7px;font-weight:700;cursor:pointer">查看 8 点历史与趋势'+(n?'（'+n+' 条）':'')+'</button>';
      if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(wrap,anchor);else if(box)box.insertBefore(wrap,box.firstChild);groupZone();
    }catch(e){}
  }
  var _origPull=(typeof window.stPullClientCell==="function")?window.stPullClientCell:null;
  if(_origPull&&!_origPull.__temp8Wrapped){var wp=function(){var r=_origPull.apply(this,arguments);try{stPullClientSummary()}catch(e){}return r};wp.__temp8Wrapped=true;wp.__orig=_origPull;try{window.stPullClientCell=wp}catch(e){}}
  function stPullClientSummary(){var cs=(typeof window.state!=="undefined"&&window.state&&window.state.clients)||[];var found=null;for(var i=0;i<cs.length;i++){var ce=cs[i].cloudTemp8;if(ce&&ce.baseline8!=null){found={name:cs[i].name||cs[i].id,s:ce};break}}if(found&&typeof stToast==="function")stToast("已带入 "+found.name+" 的 8 点温度基线 "+found.s.baseline8)}
  try{if(typeof ALGO_DEF!=="undefined"&&ALGO_DEF){ALGO_DEF.temp8On=1;ALGO_DEF.temp8W=0.25;ALGO_DEF.temp8Weights={A:0.40,G:0.30,T:0.30}}}catch(e){}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){mount();setTimeout(mount,400);setTimeout(mount,1200)});else{mount();setTimeout(mount,400);setTimeout(mount,1200)}
  try{var mo=new MutationObserver(function(){var a=document.querySelector('button');if(a&&!document.getElementById("fhesT8AdvEntry"))mount()});mo.observe(document.body,{childList:true,subtree:true})}catch(e){}
  window.__temp8adv={core:CORE,uiVer:"1.2",tempBasis:tempBasis,groupZone:groupZone,save8Silent:save8Silent,openForm:openForm,openHistory:openHistory,start:start,record:record,usePrev:usePrev,finish:finish,close:close,
    score:function(s){return CORE.score(s)},sessions:sessLoad,latest:latest,ofCid:ofCid,key:SK,mark:"__FHES_TEMP8_ADV_V1__",toast:toast,toggleHist:toggleHist,mkChart:mkChart,posSeries:posSeries};
  mount();
}();
</script>'''

def main():
    import io, os, sys, hashlib
    TARGET = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html"
    OLD_TAG = '<script id="fhesTemp8AdvBlock">'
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
