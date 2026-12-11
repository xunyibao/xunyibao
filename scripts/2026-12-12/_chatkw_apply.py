# -*- coding: utf-8 -*-
"""对话关键词与导航意图本地路由修复：追加独立块 chatKwScript，双副本同步，CRLF 保真。"""
import hashlib, os, sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export"
FILES = [os.path.join(SRC, "index.html"), os.path.join(SRC, "family.html")]
BASE_MD5 = "dfa816e1967f30d1dc36b3fc01b36eb4"

JS = r'''<script id="chatKwScript">
/* 对话关键词与导航意图本地路由修复 2026-12-12：本地优先 + AI 增强 + 失效兜底；后定义覆盖 + 链式回落，不动现成函数体 */
(function(){
  var KEY='fhes_mvp_chat';
  /* 导航意图词：a=动作类型(tab/panel/test/scene)，v=参数。
     navMatch 采用"最长词优先"，避免"报告/主页/会议"等短词抢掉长词。 */
  var NAV=[
    /* 家主页 / 报告 */
    {k:'回家主页',label:'家主页',a:'tab',v:'dashboard'},
    {k:'我的报告',label:'我的报告',a:'panel',v:'reports'},
    {k:'评估报告',label:'我的报告',a:'panel',v:'reports'},
    {k:'正式报告',label:'我的报告',a:'panel',v:'reports'},
    {k:'查报告',label:'我的报告',a:'panel',v:'reports'},
    {k:'看报告',label:'我的报告',a:'panel',v:'reports'},
    {k:'报告',label:'家主页',a:'tab',v:'dashboard'},
    {k:'家主页',label:'家主页',a:'tab',v:'dashboard'},
    {k:'主页',label:'家主页',a:'tab',v:'dashboard'},
    /* 探微（三阶段 / 测评） */
    {k:'探微测试',label:'探微',a:'scene',v:'tanwei'},
    {k:'去探微',label:'探微',a:'scene',v:'tanwei'},
    {k:'做探微',label:'探微',a:'scene',v:'tanwei'},
    {k:'开始探微',label:'探微',a:'scene',v:'tanwei'},
    {k:'快速测评',label:'探微',a:'scene',v:'tanwei'},
    {k:'快速自测',label:'探微',a:'scene',v:'tanwei'},
    {k:'探微',label:'探微',a:'scene',v:'tanwei'},
    /* 问道 */
    {k:'去问道',label:'问道',a:'scene',v:'wendao'},
    {k:'问道',label:'问道',a:'scene',v:'wendao'},
    /* 微壹生 / 日新 */
    {k:'微壹生',label:'微壹生',a:'scene',v:'weiyisheng'},
    {k:'去日新',label:'日新',a:'scene',v:'weiyisheng'},
    {k:'日新',label:'日新',a:'scene',v:'weiyisheng'},
    /* 快查 · 34 项 / 话题索引 */
    {k:'话题索引',label:'快查·34项',a:'tab',v:'jiadao'},
    {k:'34项',label:'快查·34项',a:'test',v:''},
    {k:'34 项',label:'快查·34项',a:'test',v:''},
    {k:'快查',label:'快查·34项',a:'test',v:''},
    {k:'自查',label:'快查·34项',a:'test',v:''},
    /* 能量站 */
    {k:'能量站',label:'能量站',a:'tab',v:'products'},
    /* 角色工作台 / 创业者 */
    {k:'角色工作台',label:'角色工作台',a:'tab',v:'l3wb'},
    {k:'创业者',label:'角色工作台',a:'tab',v:'l3wb'},
    /* 我的 · 面板类 */
    {k:'我的服务',label:'我的服务',a:'panel',v:'services'},
    {k:'我的码',label:'我的码',a:'panel',v:'services'},
    {k:'我的档案',label:'个人与家庭档案',a:'panel',v:'family'},
    {k:'家庭档案',label:'个人与家庭档案',a:'panel',v:'family'},
    {k:'家庭成员',label:'个人与家庭档案',a:'panel',v:'family'},
    {k:'家庭会议',label:'家庭会议',a:'panel',v:'meeting'},
    {k:'会议',label:'家庭会议',a:'panel',v:'meeting'},
    {k:'打卡',label:'打卡与任务',a:'panel',v:'checkin'},
    {k:'我的',label:'我的',a:'panel',v:'mine'},
    {k:'设置',label:'我的',a:'panel',v:'mine'}
  ];
  var KW=[
    {k:'心累',sid:'S03'},{k:'很累',sid:'S03'},{k:'疲累',sid:'S03'},{k:'太累',sid:'S03'},{k:'乏力',sid:'S03'},{k:'没精神',sid:'S03'},{k:'没劲',sid:'S03'},{k:'疲惫',sid:'S03'},
    {k:'睡不着',sid:'S01'},{k:'睡不香',sid:'S01'},{k:'入睡难',sid:'S01'},{k:'老醒',sid:'S01'},
    {k:'心情差',sid:'S02'},{k:'情绪低落',sid:'S02'},{k:'不开心',sid:'S02'},{k:'心慌',sid:'S02'},{k:'紧张',sid:'S02'},{k:'焦虑',sid:'S02'},{k:'亲子',sid:'S02'},{k:'孩子',sid:'S02'},
    {k:'胃不舒服',sid:'S04'},{k:'胃疼',sid:'S04'},{k:'胃痛',sid:'S04'},{k:'没胃口',sid:'S04'},{k:'消化不好',sid:'S04'},
    {k:'头疼',sid:'S05'},{k:'头晕',sid:'S05'},{k:'疼痛',sid:'S05'},
    {k:'咳嗽',sid:'S06'},{k:'气短',sid:'S06'},{k:'呼吸不畅',sid:'S06'},
    {k:'皮肤差',sid:'S07'},{k:'长痘',sid:'S07'},{k:'过敏',sid:'S07'},
    {k:'压力大',sid:'S17'},{k:'工作压力',sid:'S17'},
    {k:'熬夜',sid:'S23'},{k:'作息乱',sid:'S23'},
    {k:'孤单',sid:'S31'},{k:'孤独',sid:'S31'},
    {k:'婚姻',sid:'S11'},{k:'夫妻',sid:'S11'}
  ];
  /* 最长词优先：先按词长降序排一遍，避免"报告/主页/会议"等短词抢掉长词 */
  var NAV_SORTED=NAV.slice().sort(function(a,b){return b.k.length-a.k.length});
  function navMatch(t){for(var i=0;i<NAV_SORTED.length;i++){if(t.indexOf(NAV_SORTED[i].k)>=0)return NAV_SORTED[i]}return null}
  function kwMatch(t){for(var i=0;i<KW.length;i++){if(t.indexOf(KW[i].k)>=0)return KW[i].sid}return ''}

  var FALL_TEXT='我还在学你这句话，换个说法会更准（比如：睡不好 / 心累 / 压力大 / 胃不舒服）。也可以直接点下面进入——';
  var FALL_ACTS=[{label:'去探微（测评）',code:"chatHomeGo('tanwei')"},{label:'看报告',code:"chatHomeGo('dashboard')"}];

  function push(m){
    try{var arr=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(!Array.isArray(arr))arr=[];arr.push(m);sessionStorage.setItem(KEY,JSON.stringify(arr.slice(-20)))}catch(e){}
    try{if(typeof window.chatMvpRender==='function')window.chatMvpRender()}catch(e){}
  }

  /* 覆盖 chatMvpAsk：保留 AI 主链，仅把 unavailable / 空 text 改为本地可操作兜底 */
  window.chatMvpAsk=function(text){
    var t=String(text||'').trim();if(!t)return;
    try{if(typeof window.mvpRedlineCheck==='function'&&window.mvpRedlineCheck(t)){
      push({role:'user',text:t});
      push({role:'sys',text:'【重要提醒】'+(typeof window.mvpDisclaimer==='function'?window.mvpDisclaimer():'')});
      return;
    }}catch(e){}
    push({role:'user',text:t});
    var arr=[];try{arr=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(!Array.isArray(arr))arr=[]}catch(e){}
    var hist=[];for(var i=0;i<arr.length-1&&hist.length<10;i++){var m=arr[i];if(m.role==='user'||m.role==='a')hist.push({role:(m.role==='user'?'user':'assistant'),content:m.text})}
    var p=null;
    try{if(typeof fhesAgentRun==='function')p=fhesAgentRun(t,hist,function(){});else if(typeof fhesAiRequest==='function')p=fhesAiRequest(t,hist)}catch(e){}
    if(!p||typeof p.then!=='function'){push({role:'a',text:FALL_TEXT,acts:FALL_ACTS});return}
    Promise.resolve(p).then(function(d){
      var txt=(d&&String(d.text||'').trim())||'';
      if(!txt||(d&&d.unavailable)){push({role:'a',text:FALL_TEXT,acts:FALL_ACTS});return}
      try{if(typeof aiSanitize==='function')txt=aiSanitize(txt)}catch(e){}
      var acts=[];try{if(typeof window.chatMvpActsOf==='function')acts=window.chatMvpActsOf(txt)||[]}catch(e){}
      push({role:'a',text:txt,acts:acts});
    }).catch(function(){push({role:'a',text:FALL_TEXT,acts:FALL_ACTS})});
  };

  /* 覆盖 chv3Ask：① 导航词直达 ② 扩充症状词直开漏斗 ③ 其余交回原链 */
  var _prevAsk=(typeof window.chv3Ask==='function')?window.chv3Ask:null;
  window.chv3Ask=function(){
    var ta=document.getElementById('chv3Inp');var txt=(ta&&ta.value||'').trim();
    if(!txt){try{showToast('说说状态，或选一个主题')}catch(e){};return}
    var nav=navMatch(txt);
    if(nav){
      if(ta)ta.value='';
      /* 就地反馈：把用户这句话和去向留一条系统消息，跳转前也能看到 */
      push({role:'user',text:txt});
      push({role:'sys',text:'正在为你打开【'+nav.label+'】。完成后点右下角「返回对话」即可回来继续聊。'});
      try{showToast('正在进入【'+nav.label+'】')}catch(e){}
      /* 结构化分发到真实入口，不动态执行字符串 */
      try{
        if(nav.a==='tab'&&typeof window.chatHomeGo==='function')window.chatHomeGo(nav.v);
        else if(nav.a==='panel'&&typeof window.chPanelOpen==='function')window.chPanelOpen(nav.v);
        else if(nav.a==='scene'&&typeof window.chv3Scene==='function')window.chv3Scene(nav.v);
        else if(nav.a==='test'&&typeof window.chatHomeTest==='function')window.chatHomeTest();
        else if(nav.a==='tab'&&typeof switchTab==='function')switchTab(nav.v);
        else if(nav.a==='panel'&&typeof window.chatHomeGo==='function')window.chatHomeGo(nav.v);
      }catch(e){}
      return;
    }
    var sid=kwMatch(txt);
    if(sid){
      if(ta)ta.value='';
      var opened=false;
      try{if(typeof chFnlOpen==='function'){chFnlOpen(sid);opened=true}}catch(e){}
      if(opened)return;
    }
    if(_prevAsk){try{return _prevAsk.apply(this,arguments)}catch(e){}}
  };

  window.__CHAT_KW_FIX__={nav:NAV.length,kw:KW.length,fallback:true};
  try{if(typeof window.chatMvpRender==='function')window.chatMvpRender()}catch(e){}
})();
</script>'''


def md5f(p):
    with open(p, "rb") as f:
        return hashlib.md5(f.read()).hexdigest()


def main():
    # 基线校验
    for p in FILES:
        m = md5f(p)
        if m != BASE_MD5:
            print("FAIL baseline md5 %s != %s (%s)" % (m, BASE_MD5, p))
            sys.exit(1)
    # 幂等：若块已存在则拒绝
    with open(FILES[0], "rb") as f:
        first = f.read()
    if b"chatKwScript" in first:
        print("FAIL chatKwScript already present, refuse to double-inject")
        sys.exit(1)
    # 末尾真实闭合标签校验（忽略 JS 字符串里的伪 </body>）
    tail = first[-200:]
    if b"</body>" not in tail or b"</html>" not in tail:
        print("FAIL real </body>/</html> not found at tail")
        sys.exit(1)

    block_crlf = JS.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8")

    for p in FILES:
        with open(p, "rb") as f:
            data = f.read()
        idx = data.rfind(b"</body>")
        if idx < 0 or len(data) - idx > 200:
            print("FAIL last </body> not at tail")
            sys.exit(1)
        new = data[:idx] + block_crlf + data[idx:]
        with open(p, "wb") as f:
            f.write(new)
        # 裸 LF 校验
        bare = new.count(b"\n") - new.count(b"\r\n")
        print("OK %s bytes=%d md5=%s bareLF=%d" % (
            os.path.basename(p), len(new), hashlib.md5(new).hexdigest(), bare))
        if bare != 0:
            print("FAIL bare LF detected")
            sys.exit(1)

    # 双副本全等
    a = md5f(FILES[0]); b = md5f(FILES[1])
    if a != b:
        print("FAIL twin md5 mismatch %s %s" % (a, b))
        sys.exit(1)
    print("TWIN OK md5=%s" % a)


if __name__ == "__main__":
    main()
