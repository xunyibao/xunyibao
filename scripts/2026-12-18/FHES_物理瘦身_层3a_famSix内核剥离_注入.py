# -*- coding: utf-8 -*-
"""层3a：CLI famSixSystemBlock 本地评分算法物理剥离
- 删除：FUSE_W、calcOne、concernsOf、calcSystem、load、allSurveys、surveyById + diag 本地回落后半段
- 保留：TIERS(供tierOf)、SYSTEMS(label供UI)、MODELS(label供UI)、esc/clamp/tierOf/midOf/
        DISCLAIMER/HOTLINE/ALGO + diag闸 + cardHtml/bodyHtml/bar/refresh + MutationObserver
- diag 改：闸命中返回云端/空壳，无本地回落
- 行尾：CLI 裸LF=60 保真（块内全 CRLF）
"""
import io, re, hashlib

P = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
MARK = "__FHES_SKINNY_FAMSIX_V1__"

def md5(s): return hashlib.md5(s.encode("utf-8")).hexdigest()[:8]

s = io.open(P, encoding="utf-8", errors="replace", newline="").read()
assert MARK not in s, "already injected"

m = re.search(r'(<script[^>]*id=["\x27]famSixSystemBlock["\x27][^>]*>)(.*?)(</script>)', s, re.S)
assert m, "famSixSystemBlock not found"
b = m.group(2)
assert "function calcOne" in b and "__FHES_SCORE_GATE_V1__" in b, "unexpected famSix content"

# 1) 删 FUSE_W 常量行
b2 = re.sub(r'\r?\n  var FUSE_W=\{[^\n]*\};', '', b, count=1)
assert b2 != b, "FUSE_W not removed"

# 2) 删 calcOne + concernsOf + calcSystem（从 function calcOne 到 calcSystem 结束，即到 "  // 顶层诊断" 前）
start = b2.find('  function calcOne(')
end = b2.find('  // 顶层诊断')
assert start >= 0 and end > start, "calc functions region not found"
b2 = b2[:start] + b2[end:]

# 3) 删 load/allSurveys/surveyById（在 calcOne 之前）
for fn_line in [
    "  function load(mid){try{return JSON.parse(localStorage.getItem('fhes_six_ans_'+mid)||'{}')}catch(e){return {}}}\r\n",
    "  function allSurveys(){var a=[];\r\n    (window.FHES_PERSONAL_SIX_SURVEYS||[]).forEach(function(s){a.push(s)});\r\n    (window.FHES_SIX_INDEX_SURVEYS||[]).forEach(function(s){a.push(s)});\r\n    return a}\r\n",
    "  function surveyById(id){var a=allSurveys();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}\r\n",
]:
    assert fn_line in b2, "helper not found: " + fn_line[:40]
    b2 = b2.replace(fn_line, '', 1)

# 4) 替换 diag 本地回落后半段（从 "    var ans=load(mid)" 到 diag 结束前 "  }"）
old_tail_start = b2.find('    var ans=load(mid),systems={}')
assert old_tail_start >= 0, "diag local tail not found"
old_tail_end = b2.find('\r\n  }\r\n\r\n  // 得分条', old_tail_start)
assert old_tail_end > old_tail_start, "diag tail end not found"
b2 = b2[:old_tail_start] + "    return shell(system,mid,model,'degraded');" + b2[old_tail_end:]

# 5) 注入 shell 函数（diag 前，midOf 后）+ 标记
shell_fn = (
    "  /* __FHES_SKINNY_FAMSIX_V1__ 本地评分内核已物理剥离；评分权威唯一走模型云 */\r\n"
    "  function shell(system,mid,model,reason){\r\n"
    "    return {mid:mid||'me',system:system||'all',algo:ALGO,ts:Date.now(),model:model||'A',\r\n"
    "      systems:{},fused:null,any:false,__blocked:true,__reason:reason,\r\n"
    "      disclaimer:'本结果仅供参考，不构成医疗诊断或疗效承诺',hotline:'如有不适请及时就医'};\r\n"
    "  }\r\n"
)
insert_at = b2.find('  // 顶层诊断')
assert insert_at >= 0
b2 = b2[:insert_at] + shell_fn + b2[insert_at:]

# 6) gap: ga shell fallback（若闸返回 blocked 但无 shell）
b2 = b2.replace("if(__gr&&__gr.blocked)return __gr.shell;",
                "if(__gr&&__gr.blocked)return __gr.shell||shell(system,mid,model,__gr.reason||'degraded');", 1)

s2 = s[:m.start(2)] + b2 + s[m.end(2):]
io.open(P, "w", encoding="utf-8", newline="").write(s2)

bts = open(P, "rb").read()
print("famSix body %d -> %d (net %d)" % (len(b), len(b2), len(b2) - len(b)))
print("md5:", md5(s2))
print("CRLF=%d bareLF=%d" % (bts.count(b"\r\n"), bts.count(b"\n") - bts.count(b"\r\n")))
print("mark:", s2.count(MARK))
for kw in ['calcOne','calcSystem','concernsOf','FUSE_W','function load','surveyById','var TIERS','var SYSTEMS','var MODELS','function tierOf','function esc','function clamp','function cardHtml','function bodyHtml','function refresh','__FHES_SCORE_GATE_V1__']:
    print("  %-26s %d" % (kw, b2.count(kw)))
