# -*- coding: utf-8 -*-
"""FHES 对话失效恢复与自动重连：独立块注入，后定义覆盖，CRLF 保真，双副本同步，幂等。"""
import sys

FILES = [
    r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html",
    r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\family.html",
]
MARK = "__CHAT_RECONNECT__"

JS = r'''<script id="chatReconnectScript">
/* 对话失效恢复与自动重连 2026-12-12：A/B/C 分级文案 + 静默重连2次 + 自动弹登录框；后定义覆盖 + 链式回落，不动现成函数体 */
(function(){
  var KEY='fhes_mvp_chat';
  var PENDING='fhes_reconnect_pending';
  var MAX_SILENT=2;                 /* 主理人拍板：静默重连 2 次后自动弹窗 */
  var DELAY=[1000,3000];            /* 1s / 3s 退避 */
  var _guard={};                    /* 同一句重放上限，防死循环 */
  var _onlineBound=false;

  /* ---- 逐字文案（C 类照契约） ---- */
  var T={
    A:'我还在学你这句话，换个说法会更准（比如：睡不好 / 心累 / 压力大 / 胃不舒服）。也可以直接点下面进入——',
    B:'这次没得到有用的回复。你可以换个说法，或直接用下面的入口继续：',
    C1:'连接中断，正在自动重连…',
    C2:'网络已断开。联网后会自动继续，也可以现在手动重连。',
    C3:'登录状态已过期，验证手机号后就能接着聊。刚才的话我帮你留着。',
    C4:'没能自动连上。请验证手机号后继续，验证完会回到这段对话。',
    C5:'服务暂时不可用，这不是你的网络问题。可稍后再试或联系顾问。'
  };
  var ACTS_A=[{label:'去探微（测评）',code:"chatHomeGo('tanwei')"},{label:'看报告',code:"chatHomeGo('dashboard')"}];
  var ACTS_B=[{label:'重新问一次',code:'chReplayLast()'},{label:'去探微（测评）',code:"chatHomeGo('tanwei')"},{label:'看报告',code:"chatHomeGo('dashboard')"}];

  /* ---- 会话消息存取（沿用现成 KEY，不动原函数） ---- */
  function load(){try{var a=JSON.parse(sessionStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
  function save(a){try{sessionStorage.setItem(KEY,JSON.stringify((a||[]).slice(-20)))}catch(e){}}
  function push(m){var a=load();a.push(m);save(a);try{if(typeof window.chatMvpRender==='function')window.chatMvpRender()}catch(e){}}
  function lastUser(){var a=load();for(var i=a.length-1;i>=0;i--){if(a[i]&&a[i].role==='user')return String(a[i].text||'')}return ''}
  function toast(m){try{if(typeof window.showToast==='function')window.showToast(m)}catch(e){}}

  /* ---- 失败分类：403 配置错误优先，其次断网，其次 token，最后空返回 ---- */
  function classify(d){
    var s=String((d&&d.text)||'');var raw='';try{raw=JSON.stringify(d||{})}catch(e){}
    if(d&&d.error){var e=d.error;if(e.status===403||/access_denied|origin is not allowed|not allowed for this client/i.test(String(e.message||e.kind||'')))return 'C5'}
    if(/access_denied|origin is not allowed|not allowed for this client/i.test(raw))return 'C5';
    try{if(navigator.onLine===false)return 'C2'}catch(e){}
    if(/网络异常|网络|Failed to fetch|请求失败|请求异常|fetch/i.test(s))return 'C2';
    if(/会话已失效|获取登录态失败|登录态|token|未登录/i.test(s))return 'C3';
    return 'B';
  }

  function bindOnline(origin){
    if(_onlineBound)return;_onlineBound=true;
    try{window.addEventListener('online',function(){
      _onlineBound=false;var t=origin||lastUser();
      tokenProbe().then(function(ok){if(ok&&t)replay(t)});
    },{once:true})}catch(e){_onlineBound=false}
  }

  function tokenProbe(){
    return new Promise(function(res){
      try{if(navigator.onLine===false){res(false);return}}catch(e){}
      try{if(typeof window.fhesAiUserToken!=='function'){res(false);return}
        Promise.resolve(window.fhesAiUserToken()).then(function(t){res(!!t)}).catch(function(){res(false)});
      }catch(e){res(false)}
    });
  }

  /* ---- 重放：guard 上限 2 次，耗尽转自动弹窗，绝不无限循环 ---- */
  function replay(text){
    var t=String(text||'');if(!t)return;
    var n=_guard[t]||0;
    if(n>=2){toRelogin(T.C4,t);return}
    _guard[t]=n+1;
    try{if(typeof window.chatMvpAsk==='function')window.chatMvpAsk(t)}catch(e){}
  }
  window.chReplayLast=function(){
    var t=lastUser();if(!t){toast('还没有可重发的问题');return}
    _guard[t]=0;replay(t);
  };

  /* ---- 静默重连：2 次退避，成功即重放，耗尽 C4 + 自动弹窗 ---- */
  function silent(i,origin,kind){
    if(i>=MAX_SILENT){toRelogin(T.C4,origin);return}
    setTimeout(function(){
      tokenProbe().then(function(ok){
        try{if(navigator.onLine===false){fail('C2',origin);return}}catch(e){}
        if(ok&&origin){replay(origin)}
        else silent(i+1,origin,kind);
      });
    },DELAY[i]||1000);
  }

  /* ---- 弹登录框：复用现成 authOverlay + 短信 tab + 预填手机号；验证码绝不自动填 ---- */
  function openLogin(origin){
    var ao=null;try{ao=document.getElementById('authOverlay')}catch(e){}
    if(!ao){toast('请到「我的」中重新登录');return false}
    try{ao.style.display='flex'}catch(e){}
    try{if(typeof window.switchAuthTab==='function')window.switchAuthTab('sms')}catch(e){}
    /* 预填手机号（仅本机已有号，验证码留空） */
    try{
      var ph='';
      try{var u=(typeof window.curUser==='function')?window.curUser():null;if(u&&u.phone)ph=String(u.phone)}catch(e){}
      if(!ph){try{var us=(typeof window.getUsers==='function')?window.getUsers():[];if(us&&us[0]&&us[0].phone)ph=String(us[0].phone)}catch(e){}}
      var inp=document.getElementById('smsPhone');
      if(inp&&ph&&!/^\d{11}$/.test(String(inp.value||'')))inp.value=ph;
      if(inp&&typeof inp.focus==='function')setTimeout(function(){try{inp.focus()}catch(e){}},60);
    }catch(e){}
    try{window.authSmsMsg('验证后将自动回到刚才的对话')}catch(e){}
    try{sessionStorage.setItem(PENDING,String(origin||lastUser()||''))}catch(e){}
    return true;
  }
  function toRelogin(text,origin){
    push({role:'a',text:text,acts:[{label:'重新登录（短信验证码）',code:'chOpenRelogin()'}]});
    openLogin(origin||lastUser());
  }
  window.chOpenRelogin=function(){openLogin(lastUser())};
  window.chReconnectManual=function(){
    var origin=lastUser();
    try{if(navigator.onLine===false){push({role:'a',text:T.C2,acts:[{label:'立即重连',code:'chReconnectManual()'}]});bindOnline(origin);return}}catch(e){}
    tokenProbe().then(function(ok){
      if(ok&&origin){_guard[origin]=0;replay(origin);return}
      push({role:'a',text:T.C3,acts:[{label:'重新登录（短信验证码）',code:'chOpenRelogin()'}]});
      try{sessionStorage.setItem(PENDING,origin||'')}catch(e){}
    });
  };

  /* ---- 失败总出口 ---- */
  function fail(kind,origin){
    if(kind==='C5'){push({role:'a',text:T.C5,acts:[{label:'稍后重试',code:'chReplayLast()'}]});return}
    if(kind==='C2'){push({role:'a',text:T.C2,acts:[{label:'立即重连',code:'chReconnectManual()'}]});bindOnline(origin);return}
    if(kind==='B'){push({role:'a',text:T.B,acts:ACTS_B});return}
    /* C3：先气泡内 loading，再静默重连；2 次耗尽自动弹窗 */
    push({role:'a',text:T.C1,acts:[]});
    silent(0,origin,kind);
  }

  /* ---- 覆盖 chatMvpAsk：成功链原样，失败按 A/B/C 分级 ---- */
  window.chatMvpAsk=function(text){
    var t=String(text||'').trim();if(!t)return;
    try{if(typeof window.mvpRedlineCheck==='function'&&window.mvpRedlineCheck(t)){
      push({role:'user',text:t});
      push({role:'sys',text:'【重要提醒】'+(typeof window.mvpDisclaimer==='function'?window.mvpDisclaimer():'')});
      return;
    }}catch(e){}
    push({role:'user',text:t});
    var arr=load(),hist=[];
    for(var i=0;i<arr.length-1&&hist.length<10;i++){var m=arr[i];if(m&&(m.role==='user'||m.role==='a'))hist.push({role:(m.role==='user'?'user':'assistant'),content:m.text})}
    var p=null;
    try{if(typeof window.fhesAgentRun==='function')p=window.fhesAgentRun(t,hist,function(){});
        else if(typeof window.fhesAiRequest==='function')p=window.fhesAiRequest(t,hist)}catch(e){}
    if(!p||typeof p.then!=='function'){push({role:'a',text:T.A,acts:ACTS_A});return}
    Promise.resolve(p).then(function(d){
      var txt=(d&&String(d.text||'').trim())||'';
      if(d&&d.unavailable){fail(classify(d),t);return}
      if(!txt){fail('B',t);return}
      try{if(typeof window.aiSanitize==='function')txt=window.aiSanitize(txt)}catch(e){}
      var acts=[];try{if(typeof window.chatMvpActsOf==='function')acts=window.chatMvpActsOf(txt)||[]}catch(e){}
      push({role:'a',text:txt,acts:acts});
    }).catch(function(){fail('C2',t)});
  };

  /* ---- 覆盖 authAfterLogin：验证成功后回到原对话并重放 ---- */
  var _prevAfter=(typeof window.authAfterLogin==='function')?window.authAfterLogin:null;
  if(_prevAfter){
    window.authAfterLogin=function(){
      var pending='';try{pending=sessionStorage.getItem(PENDING)||''}catch(e){}
      var r;try{r=_prevAfter.apply(this,arguments)}catch(e){}
      if(pending){
        try{sessionStorage.removeItem(PENDING)}catch(e){}
        setTimeout(function(){
          try{push({role:'sys',text:'验证成功，已回到刚才的对话，我接着帮你聊。'})}catch(e){}
          if(pending){_guard[pending]=0;try{if(typeof window.chatMvpAsk==='function')window.chatMvpAsk(pending)}catch(e){}}
        },900);
      }
      return r;
    };
  }

  window.__CHAT_RECONNECT__={maxSilent:MAX_SILENT,copy:T,classify:classify,acts:{a:ACTS_A.length,b:ACTS_B.length}};
  try{if(typeof window.chatMvpRender==='function')window.chatMvpRender()}catch(e){}
})();
</script>'''

def main():
    raw = JS.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8")
    for p in FILES:
        with open(p, "rb") as f:
            data = f.read()
        if MARK.encode() in data:
            print("SKIP already injected: " + p)
            continue
        idx = data.rfind(b"</body>")
        if idx < 0:
            print("FAIL no </body>: " + p)
            sys.exit(1)
        new = data[:idx] + raw + data[idx:]
        with open(p, "wb") as f:
            f.write(new)
        print("INJECTED %s  +%d B" % (p, len(new) - len(data)))

if __name__ == "__main__":
    main()
