# -*- coding: utf-8 -*-
"""FHES 8 点温度基线监测 · ADV 注入（幂等、锚点唯一、可剥离还原）
- 单一末尾 IIFE 块，标记 __FHES_TEMP8_ADV_V1__
- 内嵌同一份算法核心（_temp8_core.js 逐字），两端逐值一致
- 独立 localStorage key: wb_fhes_cons_temp8Sessions（不污染 state.station）
- stDevHtml 采集表增加"8点监测记录"入口；提供顾问代录入（同 30 分钟 240 条流程）
- stPullClientCell 包装：带入客户端自测后，若客户有 temp8 会话摘要则一并带入展示
- renderRules 温度权重卡增加 8 点说明；ALGO_DEF 增 temp8On/temp8W（仅展示口径）
- 内核/relay/模型云/题库/灰度零改；行尾全 CRLF
"""
import io, os, sys, hashlib

TARGET = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html"
CORE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_temp8_core.js"
MARK = "__FHES_TEMP8_ADV_V1__"
SCRIPT_ID = "fhesTemp8AdvBlock"

def load_core():
    with io.open(CORE, "r", encoding="utf-8", newline="") as f:
        return f.read()

CORE_SRC = load_core().strip()

BLOCK_HEAD = '''<script id="fhesTemp8AdvBlock">/* __FHES_TEMP8_ADV_V1__ · 8点温度基线监测 · ADV · 内核零改 */
!function(){
  if(window.__FHES_TEMP8_ADV_DONE__)return;window.__FHES_TEMP8_ADV_DONE__=true;
  /* === 算法核心（_temp8_core.js 逐字内嵌，与 CLI 同源，挂 window.__FHES_TEMP8_CORE__） === */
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

  /* === 顾问代录入弹层（同 30 分钟 240 条流程，选客户） === */
  var CORE=window.__FHES_TEMP8_CORE__,POS=CORE.POS,state=null,timer=null;
  function overlay(){
    var o=document.getElementById("fhesT8AdvOverlay");
    if(!o){o=document.createElement("div");o.id="fhesT8AdvOverlay";o.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.62);display:none;align-items:center;justify-content:center;padding:16px";document.body.appendChild(o)}
    return o;
  }
  function close(){var o=overlay();o.style.display="none";if(timer){clearInterval(timer);timer=null}state=null}
  function clientOptions(sel){
    var cs=(typeof state!=="undefined"&&state&&state.clients)||[];
    var h='<select id="fhesT8AdvCid" style="width:100%;padding:6px;font-size:14px;border:1px solid #CBD5E1;border-radius:7px">';
    h+='<option value="">— 选择客户 —</option>';
    cs.forEach(function(c){h+='<option value="'+esc(c.id)+'"'+(sel===c.id?' selected':'')+'>'+esc(c.name||c.id)+'</option>'});
    return h+'</select>';
  }
  function start(){
    var cid=document.getElementById("fhesT8AdvCid")?document.getElementById("fhesT8AdvCid").value:"";
    if(!cid){alert("请先选择客户");return}
    state={cid:cid,startAt:Date.now(),durationSec:0,readings:{},total:30,prefill:{}};
    POS.forEach(function(p){state.readings[p.key]=[]});
    var prev=ofCid(cid);
    if(prev&&prev.readings)POS.forEach(function(p){var a=prev.readings[p.key];if(a&&a.length)state.prefill[p.key]=a[a.length-1]});
    var o=overlay();o.style.display="flex";render();
    timer=setInterval(function(){if(!state)return;state.durationSec=Math.floor((Date.now()-state.startAt)/1000);var t=document.getElementById("fhesT8AdvTimer");if(t)t.textContent=fmt(state.durationSec)+" / 30:00"},1000);
  }
  function render(){
    if(!state)return;
    var o=overlay(),done=state.readings[POS[0].key].length;
    var h='<div style="width:100%;max-width:600px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:17px">8 点温度基线监测 · 顾问代录入</b><button onclick="window.__temp8adv.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    h+='<div style="font-size:12px;color:#64748B;margin-bottom:10px">下肢 8 对称点 · 30 分钟每分钟一轮 · 已完成 '+done+' / 30 轮　<span id="fhesT8AdvTimer" style="color:#0369A1;font-weight:700">'+fmt(state.durationSec)+' / 30:00</span></div>';
    h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">';
    POS.forEach(function(p){var arr=state.readings[p.key],last=arr.length?arr[arr.length-1]:state.prefill[p.key],cc=last!=null?tc(last):{c:"#E2E8F0",n:"待测"};
      h+='<div style="border:1px solid #E2E8F0;border-radius:9px;padding:8px;background:'+cc.c+'18"><div style="font-size:12px;color:#475569;margin-bottom:4px">'+esc(p.name)+' <span style="float:right;color:'+cc.c+'">'+cc.n+'</span></div>';
      h+='<input id="fhesT8Adv_'+p.key+'" type="number" step="0.1" min="34" max="43" value="'+(last!=null?last:"")+'" placeholder="36.5" style="width:100%;padding:5px 7px;font-size:14px;border:1px solid #CBD5E1;border-radius:7px"></div>'});
    h+='</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">';
    h+='<button onclick="window.__temp8adv.usePrev()" style="background:#F1F5F9;border:none;border-radius:8px;padding:7px 12px;cursor:pointer">沿用上轮值</button>';
    h+='<button onclick="window.__temp8adv.record()" style="background:#0284C7;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer">记录本轮</button>';
    h+='<button onclick="window.__temp8adv.finish()" style="background:#2D8B6F;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer">结束并出报告</button></div>';
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7">仅评估下肢温度对称性与趋势，<b>不属于医学诊断</b>。温度异常仅提示关注循环与下次观察，不替代医院检查与执业医师判断。</p></div>';
    o.innerHTML=h;
  }
  function readInputs(){POS.forEach(function(p){var el=document.getElementById("fhesT8Adv_"+p.key);if(!el)return;var v=parseFloat(el.value);if(!isNaN(v)&&v>=34&&v<=43){state.readings[p.key].push(Math.round(v*10)/10);state.prefill[p.key]=Math.round(v*10)/10}})}
  function usePrev(){if(!state)return;POS.forEach(function(p){var el=document.getElementById("fhesT8Adv_"+p.key);if(el&&state.prefill[p.key]!=null)el.value=state.prefill[p.key]})}
  function record(){if(!state)return;readInputs();render()}
  function finish(){
    if(!state)return;readInputs();state.durationSec=Math.floor((Date.now()-state.startAt)/1000);
    var sc=CORE.score({readings:state.readings,durationSec:state.durationSec,mode:"manual"});
    var sess={id:"T8A"+Date.now().toString(36),ts:Date.now(),cid:state.cid,durationSec:state.durationSec,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:state.readings,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8},report:sc.report};
    var a=sessLoad();a.push(sess);sessSave(a);
    if(timer){clearInterval(timer);timer=null}
    showReport(sess,sc);
  }
  function openForm(){
    var o=overlay();
    var h='<div style="width:100%;max-width:420px;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:17px">8 点温度监测 · 顾问代录入</b><button onclick="window.__temp8adv.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    h+='<div style="font-size:13px;color:#475569;margin-bottom:10px">选择客户后开始 30 分钟监测（每分钟录入 8 点，共 240 条）。</div>';
    h+='<div style="margin-bottom:12px">'+clientOptions()+'</div>';
    h+='<button onclick="window.__temp8adv.start()" style="width:100%;background:#0284C7;color:#fff;border:none;border-radius:9px;padding:9px;font-weight:700;cursor:pointer">开始监测</button></div>';
    o.innerHTML=h;o.style.display="flex";
  }
  function showReport(sess,sc){
    var o=overlay(),b8=sc.baseline8,ref=sc.isReferenceOnly;
    var h='<div style="width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:17px">监测报告</b><button onclick="window.__temp8adv.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    if(b8==null)h+='<div style="padding:14px;background:#FEF2F2;border-radius:9px;color:#991B1B">有效测温点不足 50%，本次不评分。</div>';
    else{
      h+='<div style="text-align:center;padding:10px;background:linear-gradient(135deg,#0284C7,#2D8B6F);color:#fff;border-radius:10px;margin-bottom:12px"><div style="font-size:13px;opacity:.9">温度基线指数 · 8 点综合</div><div style="font-size:38px;font-weight:800">'+b8+'</div><div style="font-size:12px;opacity:.9">A='+sc.A+' · G='+sc.G+' · T='+sc.T+(ref?'　【仅供参考·不足28分钟】':'')+'</div></div>';
      h+='<canvas id="fhesT8AdvChart" width="520" height="150" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:10px"></canvas>';
      var an=sc.report.anomalies||[];h+='<div style="font-size:13px;line-height:1.9">';
      if(an.length)an.forEach(function(x){h+='<div style="color:'+(x.level==="warn"?"#B45309":"#475569")+'">· '+esc(x.text)+'</div>'});
      else h+='<div style="color:#2D8B6F">· 双侧温差、梯度方向与温度水平均在观察区间内</div>';
      h+='</div>';
    }
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7;margin-top:10px">仅供个人健康管理参考，<b>不属于医学服务</b>，不替代医院检查与执业医师判断。</p></div>';
    o.innerHTML=h;
    if(b8!=null)drawChart(sc.report.curve||[]);
  }
  function drawChart(curve){var cv=document.getElementById("fhesT8AdvChart");if(!cv||!cv.getContext)return;var g=cv.getContext("2d"),W=cv.width,H=cv.height;g.fillStyle="#fff";g.fillRect(0,0,W,H);var vals=curve.filter(function(v){return v!=null});if(!vals.length)return;var lo=Math.min.apply(null,vals)-0.3,hi=Math.max.apply(null,vals)+0.3;if(hi-lo<1)hi=lo+1;g.strokeStyle="#E2E8F0";g.lineWidth=1;for(var y=1;y<4;y++){g.beginPath();g.moveTo(40,y*H/4);g.lineTo(W-8,y*H/4);g.stroke()}g.fillStyle="#64748B";g.font="11px sans-serif";g.fillText(hi.toFixed(1),2,14);g.fillText(lo.toFixed(1),2,H-4);g.strokeStyle="#0284C7";g.lineWidth=2;g.beginPath();var first=true;curve.forEach(function(v,i){if(v==null)return;var x=40+(W-48)*(curve.length<=1?0:i/(curve.length-1)),yy=H-(v-lo)/(hi-lo)*(H-16)-8;if(first){g.moveTo(x,yy);first=false}else g.lineTo(x,yy)});g.stroke();g.fillStyle="#475569";g.font="11px sans-serif";g.fillText("平均温度 · 30 分钟趋势（℃）",40,H-4)}

  /* === 入口按钮：挂到仪器采集记录表头部（幂等） === */
  function mount(){
    try{
      if(document.getElementById("fhesT8AdvEntry"))return;
      var box=document.getElementById("stDevBox")||document.querySelector('.station-dev')||null;
      var anchor=null;
      // 找"+ 新增采集记录"按钮作为锚点
      var btns=document.querySelectorAll("button");
      for(var i=0;i<btns.length;i++){if(btns[i].textContent&&btns[i].textContent.indexOf("新增采集记录")>=0){anchor=btns[i];break}}
      var wrap=document.createElement("div");wrap.id="fhesT8AdvEntry";wrap.style.cssText="margin:8px 0";
      // 同时提供会话列表入口
      var n=sessLoad().length;
      wrap.innerHTML='<button onclick="window.__temp8adv.openForm()" style="width:100%;background:#0EA5E9;color:#fff;border:none;border-radius:9px;padding:9px;font-weight:700;cursor:pointer">开始 8 点温度监测（30 分钟 · 240 条）</button>'+
        (n?'<div style="font-size:12px;color:#64748B;margin-top:4px">已有 '+n+' 条 8 点会话记录</div>':'');
      if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(wrap,anchor);
      else if(box)box.insertBefore(wrap,box.firstChild);
    }catch(e){}
  }
  /* === stPullClientCell 包装：带入客户端自测后补一条 8 点摘要提示 === */
  var _origPull=(typeof window.stPullClientCell==="function")?window.stPullClientCell:null;
  if(_origPull&&!_origPull.__temp8Wrapped){
    var wp=function(){var r=_origPull.apply(this,arguments);try{stPullClientSummary()}catch(e){}return r};
    wp.__temp8Wrapped=true;wp.__orig=_origPull;
    try{window.stPullClientCell=wp}catch(e){}
  }
  function stPullClientSummary(){
    // 客户端带入的温度单值已在 dev 表；若有客户端 8 点会话同步至此（同 localStorage origin），提示其摘要
    var cs=(typeof state!=="undefined"&&state&&state.clients)||[];
    var found=null;
    for(var i=0;i<cs.length;i++){var ce=cs[i].cloudTemp8;if(ce&&ce.baseline8!=null){found={name:cs[i].name||cs[i].id,s:ce};break}}
    if(found&&typeof stToast==="function")stToast("已带入 "+found.name+" 的 8 点温度基线 "+found.s.baseline8);
  }
  /* === renderRules 说明 / ALGO_DEF 展示口径（零改内核算法） === */
  try{if(typeof ALGO_DEF!=="undefined"&&ALGO_DEF){ALGO_DEF.temp8On=1;ALGO_DEF.temp8W=0.25;ALGO_DEF.temp8Weights={A:0.40,G:0.30,T:0.30}}}
  catch(e){}

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){mount();setTimeout(mount,400);setTimeout(mount,1200)});
  else{mount();setTimeout(mount,400);setTimeout(mount,1200)}
  try{var mo=new MutationObserver(function(){var a=document.querySelector('button');if(a&&!document.getElementById("fhesT8AdvEntry"))mount()});mo.observe(document.body,{childList:true,subtree:true})}catch(e){}

  window.__temp8adv={
    core:CORE,openForm:openForm,start:start,record:record,usePrev:usePrev,finish:finish,close:close,
    score:function(s){return CORE.score(s)},sessions:sessLoad,latest:latest,ofCid:ofCid,key:SK,mark:"__FHES_TEMP8_ADV_V1__"
  };
  mount();
}();
</script>'''

def main():
    if not os.path.exists(TARGET):
        print("ERR target missing"); sys.exit(2)
    with io.open(TARGET, "r", encoding="utf-8", newline="") as f:
        s = f.read()
    if MARK in s:
        print("ALREADY_INJECTED"); sys.exit(0)
    idx = s.rfind("</body>")
    block = (BLOCK_HEAD + CORE_SRC + "\n" + BLOCK_TAIL)
    block = block.replace("\r\n", "\n").replace("\n", "\r\n") + "\r\n"
    out = (s[:idx] + block + s[idx:]) if idx >= 0 else (s + block)
    with io.open(TARGET, "w", encoding="utf-8", newline="") as f:
        f.write(out)
    b = open(TARGET, "rb").read()
    print("OK md5=", hashlib.md5(out.encode("utf-8")).hexdigest()[:8], "bytes=", len(b))
    print("CRLF=%d bareLF=%d bareCR=%d" % (b.count(b"\r\n"), b.count(b"\n")-b.count(b"\r\n"), b.count(b"\r")-b.count(b"\r\n")))
    print("mark=", s.count(MARK), "scriptid=", s.count(SCRIPT_ID))

if __name__ == "__main__":
    main()
