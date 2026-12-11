# -*- coding: utf-8 -*-
"""对话赋能MVP两问题修复：关键词漏斗直开 + 链接就地反馈（独立块，双副本同步，CRLF保真）2026-12-12"""
import hashlib, os

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export"
FILES = ["index.html", "family.html"]

JS_BLOCK = """<script id="chatMvpFixScript">
/* 就地对话两问题修复 2026-12-12：①关键词直开漏斗 ②链接就地反馈（后定义覆盖+链式回落，不动现成函数体） */
(function(){
  var KEY='fhes_mvp_chat';
  var LABEL={tanwei:'探微',wendao:'问道',weiyisheng:'微壹生',products:'能量站',dashboard:'报告'};

  /* ---- 修复1：覆盖 chv3Ask，关键词命中直接 chFnlOpen(sid) ---- */
  var _prevAsk=(typeof window.chv3Ask==='function')?window.chv3Ask:null;
  window.chv3Ask=function(){
    var ta=document.getElementById('chv3Inp');var txt=(ta&&ta.value||'').trim();
    if(!txt){try{showToast('说说状态，或选一个主题')}catch(e){};return}
    var sid=(typeof chFnlMatch==='function')?chFnlMatch(txt):'';
    if(sid){
      if(ta)ta.value='';
      var opened=false;
      try{if(typeof chFnlOpen==='function'){chFnlOpen(sid);opened=true}}catch(e){}
      if(!opened&&_prevAsk){try{return _prevAsk.apply(this,arguments)}catch(e){}}
      return;
    }
    if(ta)ta.value='';
    if(typeof window.chatMvpAsk==='function'){try{return window.chatMvpAsk(txt)}catch(e){}}
    if(_prevAsk){try{return _prevAsk.apply(this,arguments)}catch(e){}}
  };

  /* ---- 修复2a：覆盖 chatMvpActsOf，按钮文案标明"进入测评" ---- */
  var _prevActs=(typeof window.chatMvpActsOf==='function')?window.chatMvpActsOf:null;
  window.chatMvpActsOf=function(t){
    var out=[];
    try{if(_prevActs)out=_prevActs(t)||[]}catch(e){}
    if(!Array.isArray(out))out=[];
    for(var i=0;i<out.length;i++){
      if(out[i]&&typeof out[i].label==='string'&&out[i].label.indexOf('测评')<0){
        out[i].label=out[i].label+'（测评）';
      }
    }
    return out;
  };

  /* ---- 修复2b：覆盖 chatHomeGo，跳转前就地反馈 + 明确返回提示 + 兜底 ---- */
  var _prevGo=(typeof window.chatHomeGo==='function')?window.chatHomeGo:null;
  window.chatHomeGo=function(tab){
    var label=LABEL[tab]||String(tab||'功能');
    try{
      var arr=[];
      try{arr=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(!Array.isArray(arr))arr=[]}catch(e){arr=[]}
      arr.push({role:'sys',text:'已为你打开【'+label+'】测评页。这是测评界面，完成后点右下角「返回对话」即可回来继续聊。'});
      try{sessionStorage.setItem(KEY,JSON.stringify(arr.slice(-20)))}catch(e){}
      try{if(typeof window.chatMvpRender==='function')window.chatMvpRender()}catch(e){}
    }catch(e){}
    try{if(typeof showToast==='function')showToast('正在进入测评；完成后点右下角「返回对话」')}catch(e){}
    if(_prevGo){try{return _prevGo.apply(this,arguments)}catch(e){}}
    /* 兜底：直接做跳转（若上游覆盖缺失） */
    try{if(typeof chatHomeHide==='function')chatHomeHide()}catch(e){}
    try{if(typeof switchTab==='function')switchTab(tab)}catch(e){}
  };

  window.__CHAT_MVP_FIX__={ask:true,acts:true,go:true,label:LABEL};
  try{if(typeof window.chatMvpRender==='function')window.chatMvpRender()}catch(e){}
})();
</script>"""

def to_crlf(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n")

INJECT = to_crlf(JS_BLOCK) + "\r\n"

def main():
    ref = None
    for fn in FILES:
        p = os.path.join(SRC, fn)
        b = open(p, "rb").read()
        t = b.decode("utf-8")
        assert "chatMvpFixScript" not in t, "already injected: " + fn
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
