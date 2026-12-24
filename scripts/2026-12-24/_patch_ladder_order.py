# -*- coding: utf-8 -*-
"""
FHES 两级阶梯只读引导 + 作息节律统一 + 侧边栏家庭能量场移到十维生命状态下面
字节安全补丁：UTF-8 字节级精确替换，行尾(CRLF/裸LF/裸CR)零漂移断言，免责73处不变。
只改对客展示层，不碰算法/题量/内核/接口/映射。
"""
import os, shutil, hashlib, re, sys

SRC = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE_DIR = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.ladder_order_baseline_20261224"
BASE = os.path.join(BASE_DIR, "cli_index.html")
DISCLAIMER = "仅为生活方式自我观察参考，不构成医学或心理诊断。"

def md5(b): return hashlib.md5(b).hexdigest()[:8]
def eol(b):
    crlf = b.count(b"\r\n"); lf = b.count(b"\n"); cr = b.count(b"\r")
    return (crlf, lf - crlf, cr - crlf)

raw = open(SRC, "rb").read()
assert md5(raw) == "0688b8b9", "基线指纹不符: " + md5(raw)
e0 = eol(raw)
d0 = raw.decode("utf-8").count(DISCLAIMER)
print("BASE", md5(raw), len(raw), "EOL", e0, "DISCLAIMER", d0)

if not os.path.exists(BASE):
    os.makedirs(BASE_DIR, exist_ok=True)
    shutil.copy2(SRC, BASE)
assert open(BASE, "rb").read() == raw, "回退点与基线不一致"

s = raw.decode("utf-8")

# ---- 改动1：作息规律 -> 作息节律（全库唯一历史文案）----
old1 = "建议关注作息规律、情绪平稳与日常活动量"
new1 = "建议关注作息节律、情绪平稳与日常活动量"
assert s.count(old1) == 1, "作息规律锚点数异常: %d" % s.count(old1)
s = s.replace(old1, new1, 1)
assert "作息规律" not in s, "仍有作息规律残留"

# ---- 改动2：侧边栏家庭能量场卡移到十维生命状态下面 + 两级阶梯只读引导 ----
# 原：六维卡 ... ; var _ff=...; var _ffTxt=...; h+='<details...家庭能量场...'+_chTenDimHtml();
# 改：六维卡 ... ; var _ff=...; var _ffTxt=...; h+=_chTenDimHtml();h+='<details...家庭能量场...';
old2_head = "h+='<details class=\"chSvScore\"><summary><span class=\"chSvSn\">家庭能量场</span>"
new2_head = "h+=_chTenDimHtml();h+='<details class=\"chSvScore\"><summary><span class=\"chSvSn\">家庭能量场</span>"
assert s.count(old2_head) == 1, "家庭能量场卡头锚点数异常: %d" % s.count(old2_head)
s = s.replace(old2_head, new2_head, 1)

old2_desc = "')+'</div><button type=\"button\" class=\"chSvLink\" onclick=\"chatHomeFamilyTest()\">进入家庭能量场 →</button></div></details>'+_chTenDimHtml();"
new2_desc = ("')+'</div>'"
             "+'<div class=\"chSvSdesc\" style=\"margin-top:6px\">两级阶梯：先做「家庭地基入门自测」（27 题，作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振，户主一人、免费入口，已配 21 天练习）看清家庭日常基本面；要看家庭整体能力画像，可开通「家庭主理人」，再完成家庭六 6 卷 116 题专项自查，获取完整六指数报告与家庭会议升级产品。两级是「浅层地基 → 深层家庭能力」的递进引导，不是一一对应，不推算、不诊断。</div>'"
             "+'<button type=\"button\" class=\"chSvLink\" onclick=\"chatHomeFamilyTest()\">进入家庭能量场 →</button>'"
             "+'<button type=\"button\" class=\"chSvLink\" onclick=\"openRoleIntentQuiz()\">了解家庭主理人 →</button></div></details>';")
assert s.count(old2_desc) == 1, "家庭能量场卡尾锚点数异常: %d" % s.count(old2_desc)
s = s.replace(old2_desc, new2_desc, 1)

# 断言拼接顺序：h+=_chTenDimHtml(); 在家庭能量场卡 h+= 之前
i_ten = s.find("h+=_chTenDimHtml();")
i_fam_card = s.find('<span class="chSvSn">家庭能量场</span>', i_ten - 100)
assert i_ten > 0 and i_fam_card > i_ten, "拼接顺序断言失败"

# ---- 改动3：说明弹层「四者的关系」后追加两级阶梯只读说明 ----
old3 = "这些结果只用于生活方式自我观察，不是医学或心理诊断。</p>'\r\n    +'</div>'}"
new3 = ("这些结果只用于生活方式自我观察，不是医学或心理诊断。</p>'"
        "+'<p style=\"margin:0 0 8px\"><b>家庭主理人 · 两级阶梯</b>：家道六维的六项（作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振）是面向家庭主理人的入门自测（27 题，看家庭日常基本面）；若要看家庭作为一个整体的六项能力画像，需开通「家庭主理人」角色，再完成家庭六 6 卷 116 题专项自查，获取完整六指数报告与家庭会议升级产品。两级是「浅层地基 → 深层家庭能力」的递进关系，不做一一对应，也不推算补齐。</p>'\r\n"
        "    +'</div>'}")
assert s.count(old3) == 1, "四者的关系尾锚点数异常: %d" % s.count(old3)
s = s.replace(old3, new3, 1)

out = s.encode("utf-8")
e1 = eol(out)
d1 = out.decode("utf-8").count(DISCLAIMER)
assert e1 == e0, "行尾漂移: %s -> %s" % (e0, e1)
assert d1 == d0, "免责计数变化: %d -> %d" % (d0, d1)
# 红线词/体系词零增（增量=0，允许基线既有存量）
s0 = raw.decode("utf-8"); s1 = out.decode("utf-8")
for bad in ["时气形神场空", "三魂七魄", "疗效", "治愈", "处方", "治疗", "作息规律"]:
    assert s1.count(bad) <= s0.count(bad), "禁用词增量: %s %d->%d" % (bad, s0.count(bad), s1.count(bad))
assert s1.count("作息规律") == 0, "作息规律仍有残留"

open(SRC, "wb").write(out)
print("PATCHED", md5(out), len(out), "EOL", e1, "DISCLAIMER", d1, "DELTA", len(out) - len(raw))
