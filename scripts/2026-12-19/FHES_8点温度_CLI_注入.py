# -*- coding: utf-8 -*-
"""FHES 8 点温度基线监测 · CLI 注入（幂等、锚点唯一、可剥离还原）
- 单一末尾 IIFE 块，标记 __FHES_TEMP8_CLI_V1__
- 内嵌算法核心（_temp8_core.js 逐字），暴露 window.__temp8 API
- 包装全局 mixTempVitality：有有效 8 点会话时优先用 baseline8，否则回落旧单值
- UI：身心觉察页温度区旁挂"8点监测"入口 → 30分钟计时 → 每分钟8点录入 → 色温卡 → Canvas报告
- 存储 KEYS.temp8Sessions（滚动50）；内核/relay/模型云/题库/灰度零改
- 行尾：CLI 裸LF保真，注入块用 CRLF 与续接块一致
"""
import io, os, sys, hashlib

TARGET = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
CORE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_temp8_core.js"
MARK = "__FHES_TEMP8_CLI_V1__"
SCRIPT_ID = "fhesTemp8CliBlock"

def load_core():
    with io.open(CORE, "r", encoding="utf-8", newline="") as f:
        return f.read()

CORE_SRC = load_core().strip()

BLOCK_HEAD = '''<script id="fhesTemp8CliBlock">/* __FHES_TEMP8_CLI_V1__ · 8点温度基线监测 · CLI · 内核零改 */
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
  function validSession(s){
    if(!s||!s.scores||s.scores.baseline8==null)return false;
    if(s.scores.isReferenceOnly)return false;   // 参考值不写回活力
    return true;
  }
  /* === 包装 mixTempVitality：8点会话优先，旧单值向后兼容 === */
  var CORE = window.__FHES_TEMP8_CORE__;
  var _origMix = (typeof window.mixTempVitality==="function")?window.mixTempVitality:null;
  function mixFrom8(indices){
    var s=latest();if(!validSession(s))return false;
    var b8=s.scores.baseline8;
    var w=(typeof ALGO!=="undefined"&&ALGO&&ALGO.tempW!=null)?Number(ALGO.tempW):((typeof CFG!=="undefined"&&CFG&&CFG.tempW!=null)?Number(CFG.tempW):0.25);
    if(isNaN(w)||w<0||w>1)w=0.25;
    var done=false;
    for(var i=0;i<indices.length;i++){
      var it=indices[i];
      if(it&&it.key==="vitality"&&it.score!=null){
        var nv=Math.round(it.score*(1-w)+b8*w);
        it.score=nv;
        it.need=!it.noData&&nv<70;
        if(typeof ixTierOf==="function")it.tier=ixTierOf({score:nv,noData:false});
        it.vitalitySrc="temp8";it.temp8=b8;
        done=true;break;
      }
    }
    return done;
  }
  if(_origMix){
    window.mixTempVitality=function(indices){
      if(indices&&indices.length&&mixFrom8(indices))return indices; // 8点命中：直接返回
      return _origMix.apply(this,arguments);                        // 回落旧单值逻辑
    };
    window.mixTempVitality.__temp8Wrapped=true;
    window.mixTempVitality.__orig=_origMix;
  }
  /* === 色温分档 === */
  function tc(v){v=Number(v);if(isNaN(v))return {c:"#94A3B8",n:"缺"};if(v<35)return {c:"#3B82F6",n:"冷"};if(v<36)return {c:"#22C55E",n:"凉"};if(v<=37)return {c:"#EAB308",n:"温"};return {c:"#EF4444",n:"热"}}
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  /* === 8 点监测弹层 === */
  var POS=CORE.POS,LBL={};
  POS.forEach(function(p){LBL[p.key]=p.name});
  var state=null,timer=null;
  function overlay(){
    var o=document.getElementById("fhesTemp8Overlay");
    if(!o){o=document.createElement("div");o.id="fhesTemp8Overlay";o.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.62);display:none;align-items:center;justify-content:center;padding:16px";
      document.body.appendChild(o)}
    return o;
  }
  function close(){var o=overlay();o.style.display="none";if(timer){clearInterval(timer);timer=null}state=null}
  function pad(n){return n<10?"0"+n:""+n}
  function fmt(sec){return pad(Math.floor(sec/60))+":"+pad(sec%60)}
  function start(){
    state={startAt:Date.now(),durationSec:0,readings:{},round:1,total:30};
    POS.forEach(function(p){state.readings[p.key]=[]});
    // 预填：上一轮/上一条会话最后值
    var prev=latest();
    state.prefill={};
    if(prev&&prev.readings)POS.forEach(function(p){var a=prev.readings[p.key];if(a&&a.length)state.prefill[p.key]=a[a.length-1]});
    var o=overlay();o.style.display="flex";render();
    timer=setInterval(function(){
      if(!state)return;
      state.durationSec=Math.floor((Date.now()-state.startAt)/1000);
      var t=document.getElementById("fhesT8Timer");if(t)t.textContent=fmt(state.durationSec)+" / 30:00";
    },1000);
  }
  function render(){
    if(!state)return;
    var o=overlay();
    var done=state.readings[POS[0].key].length;
    var h='<div style="width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:17px">8 点温度基线监测</b><button onclick="window.__temp8.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    h+='<div style="font-size:12px;color:#64748B;margin-bottom:10px">下肢 8 个对称点 · 30 分钟每分钟一轮 · 已完成 '+done+' / 30 轮　<span id="fhesT8Timer" style="color:#6D28D9;font-weight:700">'+fmt(state.durationSec)+' / 30:00</span></div>';
    h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">';
    POS.forEach(function(p){
      var arr=state.readings[p.key],last=arr.length?arr[arr.length-1]:state.prefill[p.key];
      var cc=last!=null?tc(last):{c:"#E2E8F0",n:"待测"};
      h+='<div style="border:1px solid var(--border,#E2E8F0);border-radius:9px;padding:8px;background:'+cc.c+'18">';
      h+='<div style="font-size:12px;color:#475569;margin-bottom:4px">'+esc(p.name)+' <span style="float:right;color:'+cc.c+'">'+cc.n+'</span></div>';
      h+='<input id="fhesT8_'+p.key+'" type="number" step="0.1" min="34" max="43" value="'+(last!=null?last:"")+'" placeholder="36.5" style="width:100%;padding:5px 7px;font-size:14px;border:1px solid #CBD5E1;border-radius:7px">';
      h+='</div>';
    });
    h+='</div>';
    h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">';
    h+='<button onclick="window.__temp8.usePrev()" style="background:#F1F5F9;border:none;border-radius:8px;padding:7px 12px;cursor:pointer">沿用上轮值</button>';
    h+='<button onclick="window.__temp8.record()" style="background:#6D28D9;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer">记录本轮</button>';
    h+='<button onclick="window.__temp8.finish()" style="background:#2D8B6F;color:#fff;border:none;border-radius:8px;padding:7px 14px;cursor:pointer">结束并出报告</button>';
    h+='</div>';
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7">本监测仅评估下肢温度对称性与变化趋势，<b>不属于医学诊断</b>，不替代医院检查与执业医师判断。温度异常仅提示关注循环与下次重点观察。如有不适请及时就医。</p>';
    h+='</div>';
    o.innerHTML=h;
  }
  function readInputs(){
    POS.forEach(function(p){
      var el=document.getElementById("fhesT8_"+p.key);if(!el)return;
      var v=parseFloat(el.value);if(!isNaN(v)&&v>=34&&v<=43){state.readings[p.key].push(Math.round(v*10)/10);state.prefill[p.key]=Math.round(v*10)/10}
    });
  }
  function usePrev(){
    if(!state)return;
    POS.forEach(function(p){var el=document.getElementById("fhesT8_"+p.key);if(el&&state.prefill[p.key]!=null)el.value=state.prefill[p.key]});
  }
  function record(){
    if(!state)return;
    readInputs();state.round++;render();
  }
  function finish(){
    if(!state)return;
    readInputs();
    state.durationSec=Math.floor((Date.now()-state.startAt)/1000);
    var score=CORE.score({readings:state.readings,durationSec:state.durationSec,mode:"manual"});
    var sess={id:"T8"+Date.now().toString(36),ts:Date.now(),durationSec:state.durationSec,isReferenceOnly:score.isReferenceOnly,mode:"manual",readings:state.readings,scores:{A:score.A,G:score.G,T:score.T,baseline8:score.baseline8},report:score.report};
    var a=sessLoad();a.push(sess);sessSave(a);
    if(timer){clearInterval(timer);timer=null}
    showReport(sess,score);
  }
  function showReport(sess,score){
    var o=overlay();
    var b8=score.baseline8,ref=score.isReferenceOnly;
    var h='<div style="width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;padding:18px;font-size:14px;color:#1E293B">';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:17px">监测报告</b><button onclick="window.__temp8.close()" style="border:none;background:#F1F5F9;border-radius:8px;padding:4px 10px;cursor:pointer">关闭</button></div>';
    if(b8==null){h+='<div style="padding:14px;background:#FEF2F2;border-radius:9px;color:#991B1B">有效测温点不足 50%，本次不评分。请补全测温点后重新监测。</div>'}
    else{
      h+='<div style="text-align:center;padding:10px;background:linear-gradient(135deg,#6D28D9,#2D8B6F);color:#fff;border-radius:10px;margin-bottom:12px">';
      h+='<div style="font-size:13px;opacity:.9">温度基线指数 · 8 点综合</div><div style="font-size:38px;font-weight:800;line-height:1.2">'+b8+'</div>';
      h+='<div style="font-size:12px;opacity:.9">双侧对称 A='+score.A+' · 梯度 G='+score.G+' · 温度水平 T='+score.T+(ref?'　【仅供参考·不足28分钟】':'')+'</div></div>';
      h+='<canvas id="fhesT8Chart" width="520" height="150" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:10px"></canvas>';
      var an=score.report.anomalies||[];
      h+='<div style="font-size:13px;line-height:1.9">';
      if(an.length)an.forEach(function(x){h+='<div style="color:'+(x.level==="warn"?"#B45309":"#475569")+'">· '+esc(x.text)+'</div>'});
      else h+='<div style="color:#2D8B6F">· 双侧温差、梯度方向与温度水平均在观察区间内</div>';
      h+='</div>';
    }
    h+='<p class="cr-tip" style="font-size:12px;color:#64748B;line-height:1.7;margin-top:10px">本报告仅供个人健康自我管理参考，<b>不属于医学服务</b>，不替代医院检查与执业医师判断。如有不适请及时就医，紧急情况请拨打 120。</p>';
    h+='</div>';
    o.innerHTML=h;
    if(b8!=null)drawChart(score.report.curve||[]);
  }
  function drawChart(curve){
    var cv=document.getElementById("fhesT8Chart");if(!cv||!cv.getContext)return;
    var g=cv.getContext("2d"),W=cv.width,H=cv.height;
    g.fillStyle="#fff";g.fillRect(0,0,W,H);
    var vals=curve.filter(function(v){return v!=null});
    if(!vals.length)return;
    var lo=Math.min.apply(null,vals)-0.3,hi=Math.max.apply(null,vals)+0.3;
    if(hi-lo<1){hi=lo+1}
    g.strokeStyle="#E2E8F0";g.lineWidth=1;
    for(var y=1;y<4;y++){g.beginPath();g.moveTo(40,y*H/4);g.lineTo(W-8,y*H/4);g.stroke()}
    g.fillStyle="#64748B";g.font="11px sans-serif";g.fillText(hi.toFixed(1),2,14);g.fillText(lo.toFixed(1),2,H-4);
    g.strokeStyle="#6D28D9";g.lineWidth=2;g.beginPath();
    var first=true;
    curve.forEach(function(v,i){
      if(v==null)return;
      var x=40+(W-48)*(curve.length<=1?0:i/(curve.length-1));
      var y=H-(v-lo)/(hi-lo)*(H-16)-8;
      if(first){g.moveTo(x,y);first=false}else g.lineTo(x,y);
    });
    g.stroke();
    g.fillStyle="#475569";g.font="11px sans-serif";g.fillText("平均温度 · 30 分钟趋势（℃）",40,H-4);
  }
  /* === 入口按钮：挂到身心觉察温度区旁（幂等、容器守卫） === */
  function mount(){
    try{
      if(document.getElementById("fhesT8Entry"))return;
      var host=document.getElementById("ebCellBox")||document.querySelector(".eb-tc-done")||document.querySelector('input[aria-label="温度基线"]');
      if(!host)return;
      var wrap=document.createElement("div");wrap.id="fhesT8Entry";wrap.style.cssText="margin:10px 0";
      wrap.innerHTML='<button onclick="window.__temp8.start()" style="width:100%;background:#0EA5E9;color:#fff;border:none;border-radius:9px;padding:9px;font-size:14px;font-weight:700;cursor:pointer">开始 8 点温度监测（30 分钟 · 240 条）</button>';
      var anchor=document.querySelector(".eb-tc-done");
      if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(wrap,anchor);
      else host.appendChild(wrap);
    }catch(e){}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){mount();setTimeout(mount,400);setTimeout(mount,1200)});
  else{mount();setTimeout(mount,400);setTimeout(mount,1200)}
  try{var mo=new MutationObserver(function(){var host=document.getElementById("ebCellBox");if(host&&!document.getElementById("fhesT8Entry"))mount()});mo.observe(document.body,{childList:true,subtree:true})}catch(e){}

  /* === 公开 API（供验收 CDP 直接调用） === */
  window.__temp8={
    core:CORE, start:start, record:record, usePrev:usePrev, finish:finish, close:close,
    score:function(sess){return CORE.score(sess)},
    sessions:sessLoad, latest:latest, validSession:validSession,
    mixFrom8:mixFrom8, key:SK, mark:"__FHES_TEMP8_CLI_V1__"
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
