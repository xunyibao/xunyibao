# -*- coding: utf-8 -*-
"""字节安全补丁：把四面弱项桥接表落码进报告卡片对客展示（只读投影，不改算法/题量/接口）。"""
import json, re, hashlib, os

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.bridge_ui_baseline_20261224/cli_index.html"
raw = open(BASE, "rb").read()
s = raw.decode("utf-8")
base_md5 = hashlib.md5(raw).hexdigest()[:8]
assert base_md5 == "83a3eb60", "基线不符: " + base_md5

rows = json.load(open("C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bridge_rows.json", encoding="utf-8"))
assert len(rows) == 21

# 桥接表子项 -> 报告卡片显示名（精确对齐 disp / HUNPO_KEYS.name）
KEYMAP = {
    "生理机能层（能量底座）": ("five", "生理机能"),
    "感官体验层（五大能量门户）": ("five", "感官体验"),
    "能量管理层（收支账本）": ("five", "能量管理"),
    "身心投射层（情绪转化器）": ("five", "身心投射"),
    "身心平衡层（情绪总开关）": ("five", "身心平衡"),
    "身心和谐": ("six", "身心和谐"),
    "活力指数": ("six", "活力"),
    "自我成长": ("six", "自我成长"),
    "生活丰盈度": ("six", "生活丰盈度"),
    "洞察判断力": ("six", "洞察判断力"),
    "社会影响力": ("six", "社会影响力"),
    "意识清晰": ("ten", "意识清晰"),
    "思维有序": ("ten", "思维有序"),
    "生命热忱": ("ten", "生命热忱"),
    "睡眠觉醒": ("ten", "睡眠觉醒"),
    "代谢净化": ("ten", "代谢净化"),
    "生殖内分泌": ("ten", "生殖内分泌"),
    "免疫防御": ("ten", "免疫防御"),
    "散结化解": ("ten", "散结化解"),
    "排泄净化": ("ten", "排泄净化"),
    "呼吸循环": ("ten", "呼吸循环"),
}
BAD = ["时气形神场空", "三魂七魄", "六根", "体觉行社环", "疗效", "治愈", "好转",
       "排毒", "瞑眩", "处方", "治疗", "作息规律", "¥", "￥", "MC_", "GATE_TO_PRACTICE"]

def clean_act(t):
    t = str(t or "")
    if "无在链A/B级对应动作" in t or "不臆造" in t:
        return None
    t = t.split("｜")[-1].strip()
    return t if t else None

def clean_prac(t):
    t = str(t or "")
    if "无在链专属练习" in t or "不臆造" in t:
        return None
    out = []
    for part in t.split("｜"):
        part = part.strip()
        if "GATE_TO_PRACTICE" in part:
            part = part.split("｜")[-1].strip() if "｜" in part else part.split("）", 1)[-1].strip()
            if part.startswith("GATE_TO_PRACTICE") or not part:
                continue
        else:
            # "P03 气虚表现·腹式呼吸与 4-7-8 呼吸法（每天/5分钟/21天）" -> 去编号与体质前缀
            part = re.sub(r"^P\d+\s+", "", part)
            part = re.sub(r"^[^·]*·", "", part) if "·" in part else part
        if part and part not in out:
            out.append(part)
    return " ｜ ".join(out[:2]) if out else None

def clean_sku(t):
    out = []
    for part in str(t or "").split("｜"):
        part = re.sub(r"^[A-Z0-9]+\s+", "", part.strip())
        if part and part not in out and not any(b in part for b in BAD):
            out.append(part)
    return out[:3] if out else []

BRIDGE = {"five": {}, "six": {}, "ten": {}}
for r in rows:
    src = r[3]
    assert src in KEYMAP, "未映射子项: " + str(src)
    kind, key = KEYMAP[src]
    e = {}
    a = clean_act(r[6])
    p = clean_prac(r[7])
    sk = clean_sku(r[8])
    if a: e["a"] = a
    if p: e["p"] = p
    if sk: e["s"] = sk
    assert e, "空映射: " + src
    BRIDGE[kind][key] = e
assert len(BRIDGE["five"]) == 5 and len(BRIDGE["six"]) == 6 and len(BRIDGE["ten"]) == 10

# 红线自检（新增常量不得含任何禁用词/内部锚点/价格符号）
bridge_json = json.dumps(BRIDGE, ensure_ascii=False, separators=(",", ":"))
for b in BAD:
    assert b not in bridge_json, "桥接常量含禁用项: " + b

# 展示块代码（复用同 IIFE 内的 E() 转义与 ch-brief-* 样式；不重复免责尾句，不改免责计数）
BLOCK = (
    "var CH_WEAK_BRIDGE=" + bridge_json + ";\n"
    "  function weakBridgeHtml(kind,items){\n"
    "    if(!items||!items.length)return '';\n"
    "    var m=CH_WEAK_BRIDGE[kind];if(!m)return '';\n"
    "    var out='<div class=\"ch-brief-sub\" style=\"margin-top:8px\"><b>从一件小事开始 · 弱项对应建议</b>：以下为生活方式自我观察参考，练习与配套由顾问结合你的情况确认。</div>';\n"
    "    var cnt=0;\n"
    "    items.forEach(function(it){\n"
    "      var e=m[it.name];if(!e)return;\n"
    "      var lines=[];\n"
    "      if(e.a)lines.push('<div>小动作：'+E(e.a)+'</div>');\n"
    "      if(e.p)lines.push('<div>可配合练习：'+E(e.p)+'</div>');\n"
    "      if(e.s&&e.s.length)lines.push('<div>可选配套：'+E(e.s.join('、'))+'</div>');\n"
    "      if(!lines.length)return;\n"
    "      cnt++;\n"
    "      out+='<div style=\"border:1px solid #D8E8E3;background:#F7FBF9;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:12px;line-height:1.6\">'"
    "+'<div style=\"font-weight:700;color:#0A5D55;margin-bottom:3px\">'+E(it.name)+(it.score!=null?' · '+it.score+' 分':'')+'</div>'+lines.join('')+'</div>';\n"
    "    });\n"
    "    return cnt?out:'';\n"
    "  }\n"
).replace("\n", "")
for b in BAD:
    assert b not in BLOCK, "展示块含禁用项: " + b

# ---- 改动1：插入只读桥接常量与展示函数（在 GATE 声明前）----
anchor1 = "var GATE='<div class=\"ch-brief-sub\">出图条件："
assert s.count(anchor1) == 1, "anchor1 计数异常 %d" % s.count(anchor1)
s = s.replace(anchor1, BLOCK + anchor1, 1)

# ---- 改动2：五层/六维 measured 态挂接（阈值 five<50 / six<70）----
anchor2 = "h+=links(kind);return h;\r\n  }\r\n  window.chFiveReportHtml"
assert s.count(anchor2) == 1, "anchor2 计数异常 %d" % s.count(anchor2)
new2 = ("if(d.mode==='measured'){var _lim='five'===kind?50:70;"
        "h+=weakBridgeHtml(kind,d.vals.map(function(v,i){return{name:d.disp[i],score:v}}).filter(function(x){return x.score<_lim}));}"
        "h+=links(kind);return h;\r\n  }\r\n  window.chFiveReportHtml")
s = s.replace(anchor2, new2, 1)

# ---- 改动3：十维报告 low(<50) 挂接 ----
anchor3 = "仅供生活方式自我观察参考。</div>'}else h+='<div class=\"ch-empty\">完成 36 题探微初查"
assert s.count(anchor3) == 1, "anchor3 计数异常 %d" % s.count(anchor3)
new3 = ("仅供生活方式自我观察参考。</div>'"
        "+weakBridgeHtml('ten',low.map(function(r){return{name:r.dim,score:r.score}}));"
        "}else h+='<div class=\"ch-empty\">完成 36 题探微初查")
s = s.replace(anchor3, new3, 1)

out = s.encode("utf-8")
# 行尾与免责不变
c = s.count("\r\n"); l = s.count("\n"); cr = s.count("\r")
assert (c, l-c, cr-c) == (6301, 63, 96), "行尾漂移: %s" % ((c,l-c,cr-c),)
assert s.count("仅为生活方式自我观察参考，不构成医学或心理诊断。") == 73, "免责计数漂移"
assert s.count("CH_WEAK_BRIDGE") >= 2 and s.count("weakBridgeHtml(") >= 3, "挂接缺失"

open(CLI, "wb").write(out)
json.dump({"anchor1":anchor1,"block":BLOCK,"anchor2":anchor2,"new2":new2,
           "anchor3":anchor3,"new3":new3},
          open("C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bridge_ui_spec.json","w",encoding="utf-8"),
          ensure_ascii=False)
print("PATCH OK", base_md5, "->", hashlib.md5(out).hexdigest()[:8], len(out),
      "DELTA", len(out)-len(raw), "CRLF=%d bareLF=%d bareCR=%d" % (c,l-c,cr-c))
print("BRIDGE_KEYS", {k:len(v) for k,v in BRIDGE.items()})
