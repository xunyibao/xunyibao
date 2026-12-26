# -*- coding: utf-8 -*-
"""两级阶梯+作息节律+侧边栏顺序 契约/语法/行尾/免责/逆重放 全量验证"""
import re, os, hashlib, subprocess, sys

SRC = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.ladder_order_baseline_20261224/cli_index.html"
DISCLAIMER = "仅为生活方式自我观察参考，不构成医学或心理诊断。"

def md5(b): return hashlib.md5(b).hexdigest()[:8]
def eol(b):
    crlf = b.count(b"\r\n"); lf = b.count(b"\n"); cr = b.count(b"\r")
    return (crlf, lf-crlf, cr-crlf)

raw = open(SRC, "rb").read(); base = open(BASE, "rb").read()
s = raw.decode("utf-8"); b = base.decode("utf-8")
P=F=0
def ok(c,m):
    global P,F
    if c: P+=1; print("PASS", m)
    else: F+=1; print("FAIL", m)

ok(md5(base)=="0688b8b9", "回退点逐字节=改前线上 0688b8b9")
ok(eol(raw)==eol(base)==(6301,63,96), "行尾(6301/63/96)零漂移")
ok(s.count(DISCLAIMER)==b.count(DISCLAIMER)==73, "免责尾句73处不变")
for bad in ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","作息规律"]:
    ok(s.count(bad)<=b.count(bad), "禁用词零增: "+bad)
ok(s.count("作息规律")==0, "全库作息规律清零")

# 新增锚点
for kw, n in [("两级阶梯：先做「家庭地基入门自测」",1),
              ("了解家庭主理人 →",1), ("onclick=\"openRoleIntentQuiz()\">了解家庭主理人",1),
              ("家庭主理人 · 两级阶梯",1), ("浅层地基 → 深层家庭能力",2),
              ("家庭六 6 卷 116 题",2), ("作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振",2)]:
    ok(s.count(kw)>=n, "新增锚点命中 %s (%d)" % (kw, s.count(kw)))

# 侧边栏拼接顺序（源码层）：h+=_chTenDimHtml(); 在家庭能量场卡之前
i_fam = s.find('<span class="chSvSn">家庭能量场</span>', s.find('function chV2Scores'))
i_ten_call = s.find("h+=_chTenDimHtml();")
ok(i_fam>0 and i_ten_call>0 and i_ten_call<i_fam, "chV2Scores 中 _chTenDimHtml() 在家庭能量场卡之前拼接")

# 既有契约零改
for kw in ["function gateScore","function layerScore","function famIndexDetail","function hunpoOf",
           "function memberTanwei","function deriveHunpoTen","function tanweiPickOf","var GATE_DIMS=",
           "var GATE_Q=","var GATE_TO_PRACTICE=","var GATE_TO_DEEPTEST=","function chV2Scores",
           "function chV2Tasks","function _chTenDimHtml","function reportTen","function links(",
           "ROLE_CODE_PREFIX","function openRoleIntentQuiz(){","FHES_SKU=","PRACTICE_SEED=","FHES_REC_MATRIX="]:
    ok(s.count(kw)==b.count(kw), "契约在链不增不减: "+kw)

# script 块语法
blocks = re.findall(r"<script[^>]*>([\s\S]*?)</script>", s, re.I)
bad=[]; tmp="_chk_block.js"
for idx,blk in enumerate(blocks):
    if not blk.strip(): continue
    open(tmp,"w",encoding="utf-8").write(blk)
    r=subprocess.run(["node","--check",tmp],capture_output=True,text=True)
    if r.returncode!=0: bad.append((idx,r.stderr[:200]))
if os.path.exists(tmp): os.remove(tmp)
ok(len(bad)==0, "%d 个 script 块 node --check 0 错" % len(blocks))
if bad: print("BAD", bad[:3])

# 逆重放：从当前文件撤销三处改动应逐字节回基线
s2 = s
s2 = s2.replace("建议关注作息节律、情绪平稳与日常活动量","建议关注作息规律、情绪平稳与日常活动量",1)
# 逆重放改动2尾部
p_new = ("')+'</div>'"
         "+'<div class=\"chSvSdesc\" style=\"margin-top:6px\">两级阶梯：先做「家庭地基入门自测」（27 题，作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振，户主一人、免费入口，已配 21 天练习）看清家庭日常基本面；要看家庭整体能力画像，可开通「家庭主理人」，再完成家庭六 6 卷 116 题专项自查，获取完整六指数报告与家庭会议升级产品。两级是「浅层地基 → 深层家庭能力」的递进引导，不是一一对应，不推算、不诊断。</div>'"
         "+'<button type=\"button\" class=\"chSvLink\" onclick=\"chatHomeFamilyTest()\">进入家庭能量场 →</button>'"
         "+'<button type=\"button\" class=\"chSvLink\" onclick=\"openRoleIntentQuiz()\">了解家庭主理人 →</button></div></details>';")
p_old = "')+'</div><button type=\"button\" class=\"chSvLink\" onclick=\"chatHomeFamilyTest()\">进入家庭能量场 →</button></div></details>'+_chTenDimHtml();"
assert s2.count(p_new)==1 and s2.count(p_old)==0
s2 = s2.replace(p_new, p_old, 1)
# 逆重放改动2头部
h_new = "h+=_chTenDimHtml();h+='<details class=\"chSvScore\"><summary><span class=\"chSvSn\">家庭能量场</span>"
h_old = "h+='<details class=\"chSvScore\"><summary><span class=\"chSvSn\">家庭能量场</span>"
assert s2.count(h_new)==1
s2 = s2.replace(h_new, h_old, 1)
# 精确逆重放第3段：新增内容为 old3 中 </p>' 之后到 \r\n 之前的一段
old3_head = "这些结果只用于生活方式自我观察，不是医学或心理诊断。</p>'"
added3 = ("+'<p style=\"margin:0 0 8px\"><b>家庭主理人 · 两级阶梯</b>：家道六维的六项（作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振）是面向家庭主理人的入门自测（27 题，看家庭日常基本面）；若要看家庭作为一个整体的六项能力画像，需开通「家庭主理人」角色，再完成家庭六 6 卷 116 题专项自查，获取完整六指数报告与家庭会议升级产品。两级是「浅层地基 → 深层家庭能力」的递进关系，不做一一对应，也不推算补齐。</p>'")
assert s2.count(added3)==1, "逆重放第3段锚点异常"
s2 = s2.replace(added3, "", 1)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 %s" % md5(base))
if s2.encode("utf-8")!=base:
    x=s2.encode("utf-8")
    for k in range(min(len(x),len(base))):
        if x[k]!=base[k]:
            print("DIFF @",k,"AFTER",repr(s2[max(0,k-120):k+120]),"EXPECT",repr(base[max(0,k-120):k+120])); break
print("TOTAL PASS=%d FAIL=%d" % (P,F))
sys.exit(0 if F==0 else 1)
