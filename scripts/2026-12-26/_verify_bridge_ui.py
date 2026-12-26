# -*- coding: utf-8 -*-
"""桥接表对客落码 契约/语法/行尾/免责/红线/逆重放 全量验证"""
import re, os, json, hashlib, subprocess, sys

SRC = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.bridge_ui_baseline_20261224/cli_index.html"
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"

def md5(b): return hashlib.md5(b).hexdigest()[:8]
def eol(b):
    crlf=b.count(b"\r\n"); lf=b.count(b"\n"); cr=b.count(b"\r")
    return (crlf, lf-crlf, cr-crlf)

raw=open(SRC,"rb").read(); base=open(BASE,"rb").read()
s=raw.decode("utf-8"); b=base.decode("utf-8")
spec=json.load(open("C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bridge_ui_spec.json",encoding="utf-8"))
P=F=0
def ok(c,m):
    global P,F
    if c: P+=1; print("PASS",m)
    else: F+=1; print("FAIL",m)

ok(md5(base)=="83a3eb60", "回退点逐字节=改前本地态 83a3eb60")
ok(md5(raw)=="11c397b4", "CLI 改后 11c397b4 / %dB (+%dB)" % (len(raw),len(raw)-len(base)))
ok(eol(raw)==eol(base)==(6301,63,96), "行尾(6301/63/96)零漂移")
ok(s.count(DISC)==b.count(DISC)==73, "免责尾句73处不变")
for bad in ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律"]:
    ok(s.count(bad)<=b.count(bad), "禁用词零增: "+bad)
ok(s.count("¥")==b.count("¥") and s.count("￥")==b.count("￥"), "价格符号零增")

# 桥接常量键完整
B=json.loads(spec["block"].split("var CH_WEAK_BRIDGE=",1)[1].split(";",1)[0])
assert ("var CH_WEAK_BRIDGE="+json.dumps(B,ensure_ascii=False,separators=(",",":"))) in s, "桥接常量未逐字入链"
ok(set(B.keys())=={"five","six","ten"}, "三面键齐备")
ok((len(B["five"]),len(B["six"]),len(B["ten"]))==(5,6,10), "5+6+10=21子项齐备")
allitems=sum((list(v.values()) for v in B.values()),[])
for bad2 in ["时气形神场空","三魂七魄","MC_","GATE_TO_PRACTICE","¥","￥","不臆造","C级","P0","A级","B级"]:
    ok(all(bad2 not in json.dumps(e,ensure_ascii=False) for e in allitems), "桥接常量零内部锚点/红线: "+bad2)
ok(all(("a" in e or "p" in e or "s" in e) for e in allitems), "21项均有对客建议内容")
# 无A/B级对应的两项不臆造动作
ok("a" not in B["ten"]["生殖内分泌"] and "a" not in B["ten"]["散结化解"], "无A/B级对应两项不输出动作")

# 挂接锚点
ok(s.count("if(d.mode==='measured'){var _lim='five'===kind?50:70;")==1, "五层/六维 measured 态挂接")
ok(s.count("+weakBridgeHtml('ten',low.map(")==1, "十维 low(<50) 挂接")
ok(s.count("function weakBridgeHtml(kind,items)")==1, "弱项建议展示函数唯一")

# 既有契约零改
for kw in ["function gateScore","function layerScore","function famIndexDetail","function hunpoOf",
           "function memberTanwei","function deriveHunpoTen","var GATE_DIMS=","var GATE_Q=",
           "var GATE_TO_PRACTICE=","var GATE_TO_DEEPTEST=","function chV2Scores","function _chTenDimHtml",
           "function reportTen","function links(","ROLE_CODE_PREFIX","function openRoleIntentQuiz(){",
           "FHES_SKU=","PRACTICE_SEED=","FHES_REC_MATRIX=","window.chFiveReportHtml","window.chTenDimReportHtml"]:
    ok(s.count(kw)==b.count(kw), "契约在链不增不减: "+kw)

# script 块语法
blocks=re.findall(r"<script[^>]*>([\s\S]*?)</script>",s,re.I)
bad=[]; tmp="_chk_block.js"
for idx,blk in enumerate(blocks):
    if not blk.strip(): continue
    open(tmp,"w",encoding="utf-8").write(blk)
    r=subprocess.run(["node","--check",tmp],capture_output=True,text=True)
    if r.returncode!=0: bad.append((idx,r.stderr[:200]))
if os.path.exists(tmp): os.remove(tmp)
ok(len(bad)==0, "%d 个 script 块 node --check 0 错" % len(blocks))
if bad: print("BAD",bad[:3])

# 逆重放三处改动 -> 逐字节回基线
s2=s
assert s2.count(spec["block"])==1
s2=s2.replace(spec["block"],"",1)
assert s2.count(spec["new2"])==1
s2=s2.replace(spec["new2"],spec["anchor2"],1)
assert s2.count(spec["new3"])==1
s2=s2.replace(spec["new3"],spec["anchor3"],1)
ok(s2.encode("utf-8")==base, "逆重放逐字节回基线 %s" % md5(base))
if s2.encode("utf-8")!=base:
    x=s2.encode("utf-8")
    for k in range(min(len(x),len(base))):
        if x[k]!=base[k]:
            print("DIFF @",k,"AFTER",repr(s2[max(0,k-120):k+120]),"EXPECT",repr(base[max(0,k-120):k+120])); break
print("TOTAL PASS=%d FAIL=%d" % (P,F))
sys.exit(0 if F==0 else 1)
