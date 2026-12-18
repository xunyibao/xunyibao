# -*- coding: utf-8 -*-
"""层1：ADV advSixSystemKernel 本地评分内核物理剥离
- 删除：TIERS/DISCLAIMER/HOTLINE/SYSTEMS/MODELS/FUSE_W/esc/clamp/tierOf/midOf/load/
        allSurveys/surveyById/calcOne/concernsOf/calcSystem + diag 本地回落
- 保留：diag 闸调用（权威命中出云端、否则 shell 空壳）、__advSixSysApi 暴露结构
- 行尾：ADV 全 CRLF 保真
"""
import io, re, hashlib

P = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html"
MARK = "__FHES_SKINNY_ADV_KERNEL_V1__"

NEW_BODY = """(function(){
  if(window.__FHES_SKINNY_ADV_DONE) return; window.__FHES_SKINNY_ADV_DONE=true;
  /* __FHES_SKINNY_ADV_KERNEL_V1__ 本地评分内核已物理剥离；评分权威唯一走模型云 */
  var ALGO='FHES_SIX_SYSTEM/v1';
  function midOf(){try{if(typeof window.selfMid==='function')return window.selfMid()||'me'}catch(e){}return 'me'}
  function shell(system,mid,model,reason){
    return {mid:mid||'me',system:system||'all',algo:ALGO,ts:Date.now(),model:model||'A',
      systems:{},fused:null,any:false,__blocked:true,__reason:reason,
      disclaimer:'本结果仅供参考，不构成医疗诊断或疗效承诺',hotline:'如有不适请及时就医'};
  }
  function diag(system,mid,model){
    mid=mid||midOf();system=system||'all';model=model||'A';
    try{
      var g=(typeof window.__FHES_SCORE_GATE==='function')?window.__FHES_SCORE_GATE:null;
      if(g){
        var gr=g(system,mid,model);
        if(gr&&gr.blocked)return gr.shell||shell(system,mid,model,gr.reason||'degraded');
        if(gr&&gr.ok&&gr.data)return gr.data;
      }
    }catch(e){}
    return shell(system,mid,model,'degraded');
  }
  window.__advSixSysApi={diag:diag,algo:ALGO,skinny:true};
})();""".replace("\n", "\r\n")

def md5(s):
    return hashlib.md5(s.encode("utf-8")).hexdigest()[:8]

s = io.open(P, encoding="utf-8", errors="replace", newline="").read()
assert MARK not in s, "already injected (idempotent stop)"

m = re.search(r'(<script[^>]*id=["\x27]advSixSystemKernel["\x27][^>]*>)(.*?)(</script>)', s, re.S)
assert m, "advSixSystemKernel script block not found"
old_body = m.group(2)
assert "function diag" in old_body and "calcOne" in old_body, "unexpected kernel content"
old_len = len(old_body)

s2 = s[:m.start(2)] + NEW_BODY + s[m.end(2):]
assert s2 != s

io.open(P, "w", encoding="utf-8", newline="").write(s2)

b = open(P, "rb").read()
print("old kernel body chars:", old_len, "-> new:", len(NEW_BODY))
print("net chars:", len(NEW_BODY) - old_len)
print("new md5:", md5(s2))
print("CRLF=%d bareLF=%d" % (b.count(b"\r\n"), b.count(b"\n") - b.count(b"\r\n")))
print("mark count:", s2.count(MARK))
