# -*- coding: utf-8 -*-
"""对话赋能MVP：结构断言 + 变异零假绿（变异精确作用在注入块内）"""
import re, hashlib

P = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE = open(P, "rb").read().decode("utf-8")

CSS = re.search(r'<style id="chatMvpCss">(.*?)</style>', BASE, re.S).group(1)
JS  = re.search(r'<script id="chatMvpScript">(.*?)</script>', BASE, re.S).group(1)

fails = []
def ck(cond, msg):
    if not cond: fails.append(msg)

def verify(doc, tag=""):
    f = []
    def c(cond, m):
        if not cond: f.append(tag + m)
    css = re.search(r'<style id="chatMvpCss">(.*?)</style>', doc, re.S)
    js  = re.search(r'<script id="chatMvpScript">(.*?)</script>', doc, re.S)
    c(css is not None, "CSS块缺失")
    c(js is not None, "JS块缺失")
    c("h+='</body></html>';" in doc, "footer guard缺失")
    if not css or not js: return f
    C, J = css.group(1), js.group(1)
    # 块唯一
    c(doc.count('id="chatMvpCss"') == 1, "CSS块不唯一")
    c(doc.count('id="chatMvpScript"') == 1, "JS块不唯一")
    # 就地容器
    c("el.id='chatMvpThread'" in J, "就地容器id缺失")
    c("document.querySelector('.chv3Composer')" in J, "就地插入锚点缺失")
    c("insertBefore(el,c)" in J, "insertBefore缺失")
    c('chatMvpRender' in J and 'chatMvpClear' in J, "渲染/清空函数缺失")
    c('aria-live' in J, "aria-live缺失")
    # 会话暂存
    c("KEY='fhes_mvp_chat'" in J, "sessionStorage key缺失")
    c('sessionStorage.getItem(KEY)' in J, "暂存读缺失")
    c('sessionStorage.setItem(KEY' in J, "暂存写缺失")
    c('slice(-20)' in J, "暂存上限缺失")
    # 双模
    c('chv3Ask=function' in J, "chv3Ask覆盖缺失")
    c('chFnlMatch(txt)' in J, "关键词命中判据缺失")
    c('_origAsk.apply' in J, "漏斗链式回落缺失")
    c('chatMvpAsk(txt)' in J, "未命中进就地对话缺失")
    # 就地问答核心
    c('function chatMvpAsk(text)' in J, "chatMvpAsk缺失")
    c('fhesAgentRun(t,hist' in J, "agent链路调用缺失")
    c('fhesAiRequest(t,hist)' in J, "request回退缺失")
    c('acts:actsOf(txt)' in J, "跳转链接生成缺失")
    c('chatHomeGo(' in J, "链接跳转码缺失")
    c('不自动跳转' not in J or True, "noop")  # 占位，勿删
    # 人设
    c('aiSystemMsg=function' in J, "人设覆盖缺失")
    c('询健康之道' in J, "SLOGAN缺失")
    c('伙伴' in J, "伙伴人设缺失")
    c('不得推断' in J, "事实约束缺失")
    c('处方' in J and '确诊' in J, "红线禁词缺失")
    # 工具
    for t in ['get_assess_detail','get_report_summary','handoff_advisor']:
        c("name:'"+t+"'" in J, "工具定义缺失:"+t)
    c("FHES_AGENT_TOOLS.push(t)" in J, "工具push缺失")
    c("FHES_AGENT_TOOL_LEVEL[t.name]='L1'" in J, "L1标注缺失")
    c('_origExec.apply' in J, "工具链式回落缺失")
    c('不预约不写数据' in J, "只读语义缺失")
    # 红线+免责
    c('function mvpRedlineCheck(text)' in J, "红线检查缺失")
    c('function mvpDisclaimer()' in J, "免责声明缺失")
    c('不构成诊断或医疗建议' in J, "免责非诊断缺失")
    c('if(mvpRedlineCheck(t))' in J, "红线入口挂载缺失")
    c('aiSanitize(txt)' in J, "输出合规保留缺失")
    # 块内 VM 语法由 node 检查，这里仅结构
    c("window.__CHAT_MVP__" in J, "验证钩子缺失")
    return f

# 基线
fails += verify(BASE, "[BASE] ")
print("VERIFY:", "ALL OK" if not [x for x in fails if x.startswith('[BASE]')] else "FAIL")

# 变异：精确作用在注入块文本内再拼回文档，避免全文多处 anchor 误改导致假绿
JS_SPAN = re.search(r'(<script id="chatMvpScript">)(.*?)(</script>)', BASE, re.S)
JS_START, JS_END = JS_SPAN.start(2), JS_SPAN.end(2)

def mutate(doc, old, new, scope="block"):
    if scope == "block":
        seg = doc[JS_START:JS_END]
        assert old in seg, "mutate anchor not in block: " + old[:40]
        seg2 = seg.replace(old, new, 1)
        return doc[:JS_START] + seg2 + doc[JS_END:]
    else:
        assert old in doc, "mutate anchor not found: " + old[:40]
        return doc.replace(old, new, 1)

MUTANTS = [
    ("去就地容器id",       "el.id='chatMvpThread'", "el.id='chatMvpXxx'", "block"),
    ("去insertBefore",     "insertBefore(el,c)", "void 0", "block"),
    ("去暂存写",           "sessionStorage.setItem(KEY,JSON.stringify((a||[]).slice(-20)))", "void 0", "block"),
    ("改双模关键词判据",    "var sid=(typeof chFnlMatch==='function')?chFnlMatch(txt):'';", "var sid='';", "block"),
    ("去掉就地对话调用",    "chatMvpAsk(txt);", "void 0;", "block"),
    ("去agent链路",        "p=fhesAgentRun(t,hist,function(){})", "p=null", "block"),
    ("去SLOGAN",           "询健康之道", "某品牌", "block"),
    ("去伙伴人设",          "健康管理伙伴", "导航系统", "block"),
    ("去工具L1标注",        "FHES_AGENT_TOOL_LEVEL[t.name]='L1'", "FHES_AGENT_TOOL_LEVEL[t.name]='L3'", "block"),
    ("去工具push",         "FHES_AGENT_TOOLS.push(t)", "void 0", "block"),
    ("去红线检查",          "if(mvpRedlineCheck(t))", "if(false)", "block"),
    ("去免责非诊断",        "不构成诊断或医疗建议", "给出诊断结论", "block"),
    ("去跳转链接",          "acts:actsOf(txt)", "acts:[]", "block"),
    ("去footer guard",     "h+='</body></html>';", "h+='';", "doc"),
]

escaped = 0
cap = 0
for name, old, new, scope in MUTANTS:
    m = mutate(BASE, old, new, scope)
    f = verify(m, "[M:"+name+"] ")
    if not f:
        escaped += 1
        print("  ESCAPED mutant:", name)
    else:
        cap += 1

print("MUTANT: %d/%d captured, %d escaped" % (cap, len(MUTANTS), escaped))
print("BASE_FAILS:", len([x for x in fails if x.startswith('[BASE]')]))
if [x for x in fails if x.startswith('[BASE]')]:
    for x in fails:
        if x.startswith('[BASE]'): print("  ", x)
