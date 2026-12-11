# -*- coding: utf-8 -*-
"""对话赋能MVP：就地对话条 + 双模输入 + 会话暂存 + 伙伴人设 + 只读工具 + 输入红线（独立块，双副本同步，CRLF保真）"""
import hashlib, os

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export"
FILES = ["index.html", "family.html"]

CSS_BLOCK = """<style id="chatMvpCss">
/* 对话赋能MVP：输入框就地对话条 2026-12-12 */
.chat-mvp-thread{max-width:720px;margin:0 auto 8px;padding:12px 14px;background:#fff;border:1px solid #D8E8E3;border-radius:18px;box-shadow:0 8px 28px rgba(16,60,52,.05)}
.chat-mvp-thread[hidden]{display:none}
.chat-mvp-hd{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#7A8B82;margin-bottom:10px}
.chat-mvp-hd b{font-size:13px;color:#0E7C71;font-weight:600}
.chat-mvp-hd button{border:0;background:transparent;color:#0E7C71;font-size:12px;cursor:pointer;padding:4px 8px}
.chat-mvp-log{display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow-y:auto}
.chat-mvp-bub{max-width:88%;padding:9px 12px;border-radius:12px;font-size:13px;line-height:1.65;white-space:pre-wrap;word-break:break-word}
.chat-mvp-bub.u{align-self:flex-end;background:#0E7C71;color:#fff}
.chat-mvp-bub.a{align-self:flex-start;background:#F2F8F7;border:1px solid #D8E8E3;color:#16332C}
.chat-mvp-bub.sys{align-self:center;background:#FFFBEF;border:1px solid #FDE9B8;color:#8A6222;font-size:12px}
.chat-mvp-links{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 4px}
.chat-mvp-links button{border:1px solid #0E7C71;background:#fff;color:#0E7C71;border-radius:999px;padding:6px 12px;font-size:12px;cursor:pointer;min-height:36px}
.chat-mvp-links button:hover{background:#EAF4EF}
@media(max-width:560px){.chat-mvp-thread{padding:10px}.chat-mvp-bub{font-size:12.5px}}
</style>"""

JS_BLOCK = """<script id="chatMvpScript">
/* 对话赋能MVP：就地对话（不动现成函数体，后定义覆盖 + 链式回落）2026-12-12 */
(function(){
  var KEY='fhes_mvp_chat';
  var _origAsk=(typeof chv3Ask==='function')?chv3Ask:null;
  var _origSys=(typeof aiSystemMsg==='function')?aiSystemMsg:null;
  var _origExec=(typeof fhesAgentExecTool==='function')?fhesAgentExecTool:null;

  function esc(s){return String(s==null?'':s).replace(/[&<>\"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]})}
  function storeLoad(){try{var a=JSON.parse(sessionStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
  function storeSave(a){try{sessionStorage.setItem(KEY,JSON.stringify((a||[]).slice(-20)))}catch(e){}}

  function threadEl(){
    var el=document.getElementById('chatMvpThread');
    if(el)return el;
    el=document.createElement('section');el.id='chatMvpThread';el.className='chat-mvp-thread';el.hidden=true;
    el.setAttribute('aria-live','polite');
    var c=document.querySelector('.chv3Composer');
    if(c&&c.parentNode)c.parentNode.insertBefore(el,c);else document.body.appendChild(el);
    return el;
  }
  function chatMvpRender(){
    var el=threadEl(),a=storeLoad();
    if(!a.length){el.hidden=true;el.innerHTML='';return}
    var h='<div class="chat-mvp-hd"><b>对话 · 就地</b><button type="button" onclick="chatMvpClear()">清空</button></div>';
    h+='<div class="chat-mvp-log">';
    for(var i=0;i<a.length;i++){
      var m=a[i],cls=(m.role==='user')?'u':((m.role==='sys')?'sys':'a');
      h+='<div class="chat-mvp-bub '+cls+'">'+esc(m.text)+'</div>';
      if(m.acts&&m.acts.length){
        h+='<div class="chat-mvp-links">';
        for(var j=0;j<m.acts.length;j++){var ac=m.acts[j];h+='<button type="button" onclick="'+esc(ac.code)+'">'+esc(ac.label)+' ›</button>'}
        h+='</div>';
      }
    }
    h+='</div>';el.innerHTML=h;el.hidden=false;
    try{el.scrollTop=(el.querySelector('.chat-mvp-log')||el).scrollHeight}catch(e){}
  }
  function chatMvpClear(){storeSave([]);var el=document.getElementById('chatMvpThread');if(el){el.hidden=true;el.innerHTML=''}}
  window.chatMvpClear=chatMvpClear;window.chatMvpRender=chatMvpRender;

  function mvpDisclaimer(){return '这些内容仅作生活化状态参考，不构成诊断或医疗建议；若有明显不适或急症，请及时线下就医，需要一对一解读可在「我的服务」联系顾问。'}
  function mvpRedlineCheck(text){var s=String(text||'');return /(确诊|诊断为|我得了什么病|该吃什么药|吃什么药|处方|开药|服药|剂量|急救|癌症|肿瘤)/.test(s)}
  window.mvpDisclaimer=mvpDisclaimer;window.mvpRedlineCheck=mvpRedlineCheck;

  function actsOf(t){
    var out=[],MAP=[['探微',"chatHomeGo('tanwei')",'去探微'],['问道',"chatHomeGo('wendao')",'去问道'],['微壹生',"chatHomeGo('weiyisheng')",'去微壹生'],['能量站',"chatHomeGo('products')",'去能量站'],['报告',"chatHomeGo('dashboard')",'看报告']];
    var s=String(t||'');
    for(var i=0;i<MAP.length&&out.length<2;i++){if(s.indexOf(MAP[i][0])>=0)out.push({label:MAP[i][2],code:MAP[i][1]})}
    return out;
  }
  window.chatMvpActsOf=actsOf;

  function push(m){var a=storeLoad();a.push(m);storeSave(a);chatMvpRender()}

  function chatMvpAsk(text){
    var t=String(text||'').trim();if(!t)return;
    if(mvpRedlineCheck(t)){push({role:'user',text:t});push({role:'sys',text:'【重要提醒】'+mvpDisclaimer()});return}
    push({role:'user',text:t});
    var a=storeLoad(),hist=[];
    for(var i=0;i<a.length-1&&hist.length<10;i++){var m=a[i];if(m.role==='user'||m.role==='a')hist.push({role:(m.role==='user'?'user':'assistant'),content:m.text})}
    var p=null;
    try{if(typeof fhesAgentRun==='function')p=fhesAgentRun(t,hist,function(){});else if(typeof fhesAiRequest==='function')p=fhesAiRequest(t,hist)}catch(e){}
    if(!p||typeof p.then!=='function'){push({role:'a',text:'对话服务暂不可用，请稍后重试。'});return}
    Promise.resolve(p).then(function(d){
      var txt=(d&&d.text)||'（暂无内容，换个说法再聊）';
      if(d&&d.unavailable)txt='【'+txt+'】';
      try{if(typeof aiSanitize==='function')txt=aiSanitize(txt)}catch(e){}
      push({role:'a',text:txt,acts:actsOf(txt)});
    }).catch(function(){push({role:'a',text:'请求失败，请稍后再试。'})});
  }
  window.chatMvpAsk=chatMvpAsk;

  window.chv3Ask=function(){
    var ta=document.getElementById('chv3Inp');var txt=(ta&&ta.value||'').trim();
    if(!txt){try{showToast('说说状态，或选一个主题')}catch(e){};return}
    var sid=(typeof chFnlMatch==='function')?chFnlMatch(txt):'';
    if(sid){if(ta)ta.value='';if(_origAsk){try{return _origAsk.apply(this,arguments)}catch(e){}}return}
    if(ta)ta.value='';
    chatMvpAsk(txt);
  };

  window.aiSystemMsg=function(){
    return {role:'system',content:'你是询祐阁的健康管理伙伴（恪守「询健康之道，祐生命之光」），陪客户像朋友一样聊健康：先共情、再引导、一次只问一个点。只依据下面给定的事实说话，不得推断或补充未给出的数据；严禁"已达标/已解锁/已通过审核/符合标准/诊断为/确诊/建议服用/处方/治愈/根治"等断言与医疗措辞。回答用生活化语言，结尾给一个下一步动作，可附一个去探微/问道/微壹生/能量站/报告的建议。事实快照：'+((typeof aiFactsSnapshot==='function')?aiFactsSnapshot():'暂无')};
  };

  var NEW_TOOLS=[
    {name:'get_assess_detail',description:'只读：查询当前可读取的评估进度快照，不做判定',parameters:{type:'object',properties:{},additionalProperties:false}},
    {name:'get_report_summary',description:'只读：汇总当前进度与已完成项，不含诊断',parameters:{type:'object',properties:{},additionalProperties:false}},
    {name:'handoff_advisor',description:'只读：返回联系顾问的引导链接，不预约不写数据',parameters:{type:'object',properties:{},additionalProperties:false}}
  ];
  try{
    if(typeof FHES_AGENT_TOOLS!=='undefined'&&Array.isArray(FHES_AGENT_TOOLS)){NEW_TOOLS.forEach(function(t){FHES_AGENT_TOOLS.push(t)})}
    if(typeof FHES_AGENT_TOOL_LEVEL!=='undefined'){NEW_TOOLS.forEach(function(t){FHES_AGENT_TOOL_LEVEL[t.name]='L1'})}
  }catch(e){}
  window.fhesAgentExecTool=function(name,args){
    try{
      if(name==='get_assess_detail'||name==='get_report_summary'){
        var snap=(typeof aiFactsSnapshot==='function')?aiFactsSnapshot():'暂无可读取的评估数据';
        return {ok:true,tool:name,data:{snapshot:snap,note:'只读进度快照，非诊断'}};
      }
      if(name==='handoff_advisor'){
        return {ok:true,tool:name,data:{action:'link',code:"chatHomeGo('products')",hint:'如需一对一解读，可在「我的服务」联系顾问'},note:'只读引导，不预约不写数据'};
      }
    }catch(e){return {ok:false,tool:name,err:'exec_error:'+String(e&&e.message||e).slice(0,40)}}
    if(_origExec){try{return _origExec.apply(this,arguments)}catch(e){}}
    return {ok:false,tool:name,err:'unknown_tool'};
  };

  window.__CHAT_MVP__={tools:NEW_TOOLS.map(function(t){return t.name}),key:KEY,inline:true};
  try{chatMvpRender()}catch(e){}
})();
</script>"""

def to_crlf(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n")

INJECT = to_crlf(CSS_BLOCK) + "\r\n" + to_crlf(JS_BLOCK) + "\r\n"

def main():
    ref = None
    for fn in FILES:
        p = os.path.join(SRC, fn)
        b = open(p, "rb").read()
        t = b.decode("utf-8")
        assert "chatMvpScript" not in t, "already injected: " + fn
        assert "chatMvpCss" not in t, "css already injected: " + fn
        assert "h+='</body></html>';" in t, "footer guard missing: " + fn
        idx = t.rfind("</body>")
        assert idx > 0, "no </body>: " + fn
        new = t[:idx] + INJECT + t[idx:]
        nb = new.encode("utf-8")
        bare_lf = nb.count(b"\n") - nb.count(b"\r\n")
        assert bare_lf == 0, "bare LF introduced: " + fn + " count=" + str(bare_lf)
        md5 = hashlib.md5(nb).hexdigest()
        open(p, "wb").write(nb)
        if ref is None:
            ref = (md5, len(nb))
        else:
            assert ref == (md5, len(nb)), "dual copy diverge: " + fn
        print("%-12s md5=%s bytes=%d bareLF=%d" % (fn, md5, len(nb), bare_lf))
    print("REF md5=%s bytes=%d" % ref)

if __name__ == "__main__":
    main()
