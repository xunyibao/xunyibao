# -*- coding: utf-8 -*-
"""FHES 断后无缝续接 · A2/A3/B1/C · ADV 注入（幂等、锚点唯一、可剥离还原）
保守策略同 CLI：仅响应401且曾带登录 token 时续期重放一次；网络异常写请求入队；online 补发。
ADV token: session.access_token，续期源 fhesAuthCons().getSession()（与 relay 登录同源）。
注入块用 CRLF（ADV 全CRLF）；内核零改；标记 __FHES_RESUME_ADV_V1__；整段可剥离还原。
"""
import io, os, sys, hashlib

TARGET = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html"
MARK = "__FHES_RESUME_ADV_V1__"

BLOCK = '''<script id="fhesResumeAdvBlock">/* __FHES_RESUME_ADV_V1__ · 断后身份与数据无缝续接 A2/B1/C · ADV · 内核零改 */
!function(){
  if(window.__FHES_RESUME_ADV_DONE__)return;window.__FHES_RESUME_ADV_DONE__=true;
  var PendKey="fhes_resume_pending",CtxKey="fhes_resume_ctx",TOK="x-fhes-user-token",RID="x-fhes-req-id";
  function jget(k){try{var v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[]}catch(e){return[]}}
  function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function ctxGet(){try{return JSON.parse(sessionStorage.getItem(CtxKey)||"{}")||{}}catch(e){return{}}}
  function ctxSet(p){try{sessionStorage.setItem(CtxKey,JSON.stringify(Object.assign({},ctxGet(),p,{ts:Date.now()})))}catch(e){}}
  function reqId(){return "a"+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
  function hdrOf(init){
    var h=(init&&init.headers)||{};
    try{if(h&&typeof h.forEach==="function"){var o={};h.forEach(function(v,k){o[k]=v});return o}}catch(e){}
    return h;
  }
  // A2: SDK getSession 取最新 token（内部 ensure 自动 refresh）；与 relay 登录写入同源
  function freshToken(){
    try{
      var a=(typeof window.fhesAuthCons==="function")?window.fhesAuthCons():null;
      if(a&&a.getSession)return a.getSession().then(function(r){var d=r&&r.data||{},sess=d.session||d;return(sess&&(sess.accessToken||sess.access_token))||""}).catch(function(){return""});
    }catch(e){}
    return Promise.resolve((typeof session!=="undefined"&&session&&session.access_token)||"");
  }
  function enqueue(path,method,body){
    var a=jget(PendKey);if(a.length>=50)a.shift();
    a.push({path:path,method:method||"POST",body:body,ts:Date.now(),reqId:reqId()});jset(PendKey,a);
  }
  function takeQueue(){var a=jget(PendKey);jset(PendKey,[]);return a}
  var _orig=window.fetch;
  if(typeof _orig==="function" && !_orig.__fhesResumeWrapped){
    var wrapped=function(input,init){
      var self=this;
      var url=(typeof input==="string")?input:(input&&input.url)||"";
      var hdr=hdrOf(init);
      var hadToken=!!(hdr&&hdr[TOK]);
      var method=((init&&init.method)||"GET").toUpperCase();
      var isWrite=/POST|PUT|PATCH|DELETE/.test(method);
      var body=init&&init.body;
      function attempt(over){
        var i2=Object.assign({},init||{});
        var h2=Object.assign({},hdr);
        if(over)Object.assign(h2,over);
        i2.headers=h2;
        return _orig.call(self,input,i2);
      }
      return attempt().then(function(r){
        if(r&&r.status===401&&hadToken){
          return freshToken().then(function(tok){
            if(!tok||tok===hdr[TOK])return r;
            var over={};over[TOK]=tok;over[RID]=reqId();
            return attempt(over);
          }).catch(function(){return r});
        }
        return r;
      }).catch(function(err){
        if(isWrite&&url.indexOf("/api/")>=0)enqueue(url,method,body);
        throw err;
      });
    };
    wrapped.__fhesResumeWrapped=true;wrapped.__orig=_orig;
    try{window.fetch=wrapped}catch(e){}
  }
  function flush(){
    var q=takeQueue();if(!q.length)return Promise.resolve(0);
    var of=(window.fetch&&window.fetch.__orig)||window.fetch;
    return freshToken().then(function(tok){
      q.forEach(function(it){
        try{
          var h={"Content-Type":"application/json"};
          if(tok)h[TOK]=tok;h[RID]=it.reqId||reqId();
          var u=it.path+(it.path.indexOf("?")>=0?"&":"?")+"sharecode=7JURFAAY5E";
          of.call(window,u,{method:it.method||"POST",headers:h,body:it.body}).catch(function(){enqueue(it.path,it.method,it.body)});
        }catch(e){}
      });
      return q.length;
    });
  }
  window.__fhesResume={freshToken:freshToken,enqueue:enqueue,take:takeQueue,flush:flush,ctxSet:ctxSet,ctxGet:ctxGet,PendKey:PendKey,CtxKey:CtxKey};
  try{window.addEventListener("online",function(){setTimeout(flush,300)})}catch(e){}
  function capture(){try{var a=location.hash||"";var t=document.querySelector(".tab.on,.nav-item.on,[aria-selected=true]");ctxSet({view:a||(t&&t.id)||"",mid:(t&&t.dataset&&t.dataset.mid)||""})}catch(e){}}
  try{window.addEventListener("hashchange",capture)}catch(e){}
  try{document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")capture()})}catch(e){}
  window.__fhesResumeRestore=function(){var c=ctxGet();try{if(c.view&&c.view.charAt(0)==="#"&&location.hash!==c.view)location.hash=c.view}catch(e){}return c};
  capture();
}();
</script>'''

def main():
    if not os.path.exists(TARGET):
        print("ERR target missing"); sys.exit(2)
    with io.open(TARGET,"r",encoding="utf-8",newline="") as f:
        s=f.read()
    if MARK in s:
        print("ALREADY_INJECTED"); sys.exit(0)
    idx=s.rfind("</body>")
    block=(BLOCK.replace("\r\n","\n").replace("\n","\r\n"))+"\r\n"
    out=(s[:idx]+block+s[idx:]) if idx>=0 else (s+block)
    with io.open(TARGET,"w",encoding="utf-8",newline="") as f:
        f.write(out)
    b=open(TARGET,"rb").read()
    print("OK md5=",hashlib.md5(out.encode("utf-8")).hexdigest()[:8],"bytes=",len(b))
    print("CRLF=%d bareLF=%d bareCR=%d"%(b.count(b"\r\n"),b.count(b"\n")-b.count(b"\r\n"),b.count(b"\r")-b.count(b"\r\n")))
    print("mark=",s.count(MARK),"block=",s.count('id="fhesResumeAdvBlock"'))

if __name__=="__main__":
    main()
