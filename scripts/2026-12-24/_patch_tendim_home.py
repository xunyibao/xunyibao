# -*- coding: utf-8 -*-
"""首页 Z 轴十维度自测快速显示窗口 + 独立报告 + conceptsGuide 扩容到四个（字节安全补丁）"""
import sys

F = sys.argv[1] if len(sys.argv) > 1 else r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
s = open(F, encoding="utf-8", newline="").read()
orig = s
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
assert orig.count(DISC) == 73, "baseline disclaimer not 73"

def le(b):
    crlf = b.count(b"\r\n"); lf = b.count(b"\n"); cr = b.count(b"\r")
    return (crlf, lf - crlf, cr - crlf)
assert le(orig.encode("utf-8")) == (6301, 63, 96), "baseline line endings drift"

ADDED = []
PAIRS = []
def rep(old, new, tag):
    global s
    n = s.count(old)
    assert n == 1, "ANCHOR %s count=%d" % (tag, n)
    s = s.replace(old, new, 1)
    ADDED.append(new)
    PAIRS.append((old, new))
    print("OK", tag, "+%d" % (len(new) - len(old)))

# ---------- 1. 首页引导按钮文案：三个 → 四个 ----------
rep(
    "这三个分数分别是什么？点这里看说明 →",
    "这四个分数分别是什么？点这里看说明 →",
    "A_guide_btn",
)

# ---------- 2. 新增 _chTenDimHtml() 全局函数（插在 function chV2Scores(){ 前） ----------
TEN_CARD_FN = (
    "function _chTenDimHtml(){"
    "var hp={vals:null,src:null};"
    'try{"function"==typeof hunpoOf&&(hp=hunpoOf("me")||{vals:null,src:null})}catch(e){}'
    "var ks=(void 0!==HUNPO_KEYS&&HUNPO_KEYS)||[];"
    'var srcTxt=({实测:"来自探微初查 36 题实测","实测（历史）":"来自历史专项实测","探微推导":"由探微测评推导","六根推导":"由 18 题体感自查推导"})[hp.src]||"来自您的作答结果";'
    "if(hp.vals&&ks.length){"
    "var vs=ks.map(function(k){return Math.round(Number(hp.vals[k.key]||0))}),"
    "nm=ks.map(function(k){return k.name}),"
    "low=vs.filter(function(v){return v<50}).length;"
    "return '<details class=\"chSvScore\"><summary><span class=\"chSvSn\">十维生命状态</span>"
    "<span class=\"chSvSv\">'+ks.length+' 维'+(low?' · '+low+' 项留意':'')+'</span><span class=\"chSvSa\">›</span></summary>"
    "<div class=\"chSvSbody\"><div class=\"chSvSdesc\">'+chV2Esc(nm.join(' / '))+' · '+chV2Esc(srcTxt)+'；0–100 越高越完整，低于 50 为留意区。</div>'"
    "+chV2Micro(vs,'意识 思维 热忱 睡眠 代谢 内分泌 免疫 散结 排泄 呼吸')+"
    + "'<button type=\"button\" class=\"chSvLink\" onclick=\"chPanelOpen(\\'tenDim\\')\">查看十维报告 →</button></div></details>'"
    "}"
    "return '<details class=\"chSvScore\"><summary><span class=\"chSvSn\">十维生命状态</span>"
    "<span class=\"chSvSv none\">未测评</span><span class=\"chSvSa\">›</span></summary>"
    "<div class=\"chSvSbody\"><div class=\"chSvSdesc\">本次需答 36 题探微初查（或 18 题体感自查推导），读取 10 项生命状态，暂不预估。</div>"
    "<button type=\"button\" class=\"chSvLink\" onclick=\"chatHomeMe()\">去测评（36 题）→</button></div></details>'"
    "}"
)
rep("function chV2Scores(){", TEN_CARD_FN + "function chV2Scores(){", "B_ten_card_fn")

# ---------- 3. 在 chV2Scores() 家庭能量场卡之后追加第四张卡 ----------
ANCHOR_CARD = (
    '进入家庭能量场 →</button></div></details>\';'
    'var host=document.getElementById("chSvScores");host&&(host.innerHTML=h)}'
)
NEW_CARD = (
    '进入家庭能量场 →</button></div></details>\'+_chTenDimHtml();'
    'var host=document.getElementById("chSvScores");host&&(host.innerHTML=h)}'
)
rep(ANCHOR_CARD, NEW_CARD, "C_append_ten_card")

# ---------- 4. 独立十维报告面板（复用 rptRadar + links，单行追加） ----------
REPORT_TEN = (
    "function reportTen(){"
    "var title='十维生命状态 · 独立报告',"
    "h='<div style=\"font-size:16px;font-weight:700;color:#1F7A5C;margin-bottom:6px\">'+title+'</div>',"
    "hp={vals:null,src:null};"
    "try{if(typeof hunpoOf==='function')hp=hunpoOf('me')||{vals:null,src:null}}catch(e){}"
    "var ks=(typeof HUNPO_KEYS!=='undefined'&&HUNPO_KEYS)||[],"
    "srcTxt=({实测:'来自探微初查 36 题实测','实测（历史）':'来自历史专项实测','探微推导':'由探微测评推导','六根推导':'由 18 题体感自查推导'})[hp.src]||'来自您的作答结果';"
    "if(hp.vals&&ks.length){"
    "var rows=ks.map(function(k){var v=hp.vals[k.key];return{dim:k.name,score:null==v?null:Math.round(Number(v)||0),noData:null==v}}),"
    "low=rows.filter(function(r){return!r.noData&&r.score<50});"
    "h+='<div class=\"ch-brief-sub\">数据来源：'+E(srcTxt)+' · 仅供生活方式自我观察参考，以完整报告为准。</div>';"
    "h+='<div style=\"margin:6px 0\">'+(typeof rptRadar==='function'?rptRadar(rows,'#8B5CF6','十维生命状态'):'')+'</div>';"
    "h+='<div class=\"ch-brief-body\">相对需要留意：<b>'+(low.length?low.map(function(r){return E(r.dim)+' '+r.score}).join('、'):'暂无明显偏低项')+'</b>。可优先从最容易落实的一件小事开始，小幅、可控地调整并观察变化。</div>';"
    "h+='<div class=\"ch-brief-sub\" style=\"margin-top:6px\">十项反映身心十个方面的日常状态：意识清晰、思维有序、生命热忱、睡眠觉醒、代谢净化、生殖内分泌、免疫防御、散结化解、排泄净化、呼吸循环。0–100 越高越完整，低于 50 为留意区；未作答项不猜、不补，仅供生活方式自我观察参考。</div>'"
    "}else h+='<div class=\"ch-empty\">完成 36 题探微初查（或 18 题体感自查推导）后，这里会显示十维生命状态与各项分析；在此之前不推断、不补值。</div>';"
    "h+=links('ten');return h}"
    "window.chTenDimReportHtml=function(){return reportTen()};"
    "chPanelMount('tenDim',{title:'十维生命状态报告',render:function(){return reportTen()}});"
)
ANCHOR_MOUNT = "chPanelMount('sixRoot',{title:'六维本源报告',render:function(){return report('six')}});"
rep(ANCHOR_MOUNT, ANCHOR_MOUNT + REPORT_TEN, "D_ten_report_panel")

# ---------- 5. conceptsGuide 扩容到四个 ----------
rep(
    "<b>首页这三个分数，分别是什么？</b><br>它们看的是三个不同层面，各用各的问卷算出来",
    "<b>首页这四个分数，分别是什么？</b><br>它们看的是四个不同层面，各用各的问卷算出来",
    "E1_guide_theory_head",
)
rep(
    "它回答的是：这个家的整体能量地基稳不稳。</p>'",
    "它回答的是：这个家的整体能量地基稳不稳。</p>'"
    "    +'<p style=\"margin:0 0 8px\"><b>④ 十维生命状态 · 看「身心十个方面各自怎么样」</b><br>"
    "需答 36 题探微初查（或 18 题体感自查推导），从意识清晰、思维有序、生命热忱，"
    "到睡眠觉醒、代谢净化、生殖内分泌、免疫防御、散结化解、排泄净化、呼吸循环，"
    "共十个方面各算成 0–100 分。它回答的是：身心十个方面的底层状态哪几项需要多留意。</p>'",
    "E2_guide_theory_ten",
)
rep(
    "<b>三者的关系</b>：先看自己（六维本源）→ 再看身体能量卡点（五层能量场）→ 最后看整个家（家庭能量场），三个角度互相印证，合起来才是完整画像。",
    "<b>四者的关系</b>：先看自己生活的六个面（六维本源）→ 再看身体能量卡点（五层能量场）→ 再看身心十个方面的底层状态（十维生命状态）→ 最后看整个家（家庭能量场），四个角度互相印证，合起来才是完整画像。",
    "E3_guide_theory_relation",
)
rep(
    "人齐了才是完整家庭画像。'}",
    "人齐了才是完整家庭画像。'},"
    "    ten:{p:'这次看到的十个方面（意识清晰 / 思维有序 / 生命热忱 / 睡眠觉醒 / 代谢净化 / 生殖内分泌 / 免疫防御 / 散结化解 / 排泄净化 / 呼吸循环）："
    "<b>看哪几点</b>：重点看低于 50 的那一两项（报告已标出），从最容易落实的一件小事开始；其余方面维持现有节奏。"
    "十项反映身心十个方面的日常状态，不是能力高低的评判，仅供生活方式自我观察参考。',"
    "         a:'<b>分数怎么来</b>：由探微初查 36 题作答推导（或 18 题体感自查推导），十个方面各自算成 0–100 分。"
    "分数完全来自您的作答，没有作答的项不猜、不补，未测评时不预估。'}",
    "E4_guide_detail_ten",
)
rep(
    "function render(){return theory()+sec('five','① 五层能量场 · 出分后怎么用')+sec('six','② 六维本源 · 出分后怎么用')+sec('family','③ 家庭能量场 · 出分后怎么用')",
    "function render(){return theory()+sec('five','① 五层能量场 · 出分后怎么用')+sec('six','② 六维本源 · 出分后怎么用')+sec('family','③ 家庭能量场 · 出分后怎么用')+sec('ten','④ 十维生命状态 · 出分后怎么用')",
    "E5_guide_render_ten",
)
rep(
    "chPanelMount('conceptsGuide',{title:'这三个分数分别是什么？',render:render});",
    "chPanelMount('conceptsGuide',{title:'这四个分数分别是什么？',render:render});",
    "E6_guide_title",
)

# ---------- 6. 行尾 / 免责 / 红线增量断言 ----------
assert le(s.encode("utf-8")) == (6301, 63, 96), "LINE ENDING DRIFT: %s" % (le(s.encode("utf-8")),)
assert s.count(DISC) == 73, "DISCLAIMER DRIFT: %d" % s.count(DISC)
new_part = "\n".join(ADDED)
for kw in ["疗效", "治愈", "处方", "治疗"]:
    assert kw not in new_part, "RED LINE WORD %s" % kw
for kw in ["体 / 觉 / 行 / 社 / 环", "体/觉/行/社/环", "体 觉 行 社 环", "体觉行社环", "时 / 气 / 形 / 神 / 场 / 空", "本源补充轴 · 六维（时", "三魂七魄", "五行藏象"]:
    assert kw not in new_part, "SYSTEM TERM %s" % kw
print("PASS line endings", le(s.encode("utf-8")), "disclaimer", s.count(DISC), "+bytes", len(s) - len(orig))
open(F, "w", encoding="utf-8", newline="").write(s)
print("WROTE", F)
