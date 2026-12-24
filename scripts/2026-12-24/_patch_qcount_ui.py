# -*- coding: utf-8 -*-
"""首页+自查中心「去自测前告知题量」字节安全补丁。
只改对客展示文案；算法/内核/题量/接口/onclick 全零改。"""
import sys, hashlib

TARGET = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = ".qcount_ui_baseline_20261224/cli_index.html"
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"

raw = open(TARGET, "rb").read()
base_raw = open(BASE, "rb").read()
assert raw == base_raw, "TRUE SOURCE != BASELINE"
s = raw.decode("utf-8")
s0 = s

def le(b):
    crlf = b.count(b"\r\n"); lf = b.count(b"\n"); cr = b.count(b"\r")
    return (crlf, lf - crlf, cr - crlf)
LE0 = le(raw)
assert LE0 == (6301, 63, 96), "LE0 " + str(LE0)
DISC0 = s.count(DISC)
assert DISC0 == 73, "DISC0 %d" % DISC0

PAIRS = [
    # A. 首页三张分数卡·未测评态（去自测前告知题量）
    (
        '<div class="chSvSdesc">需完成六根体感 / 探微测评后聚合，暂不预估。</div><button type="button" class="chSvLink" onclick="chatHomeMe()">去测评 →</button>',
        '<div class="chSvSdesc">本次需答 18 题体感自查（也可先做 36 题探微初查作参考折算）后聚合，暂不预估。</div><button type="button" class="chSvLink" onclick="chatHomeMe()">去测评（18 题）→</button>',
    ),
    (
        '<div class="chSvSdesc">需完成探微测评后读取六指数，暂不预估。</div><button type="button" class="chSvLink" onclick="chatHomeMe()">去测评 →</button>',
        '<div class="chSvSdesc">本次需答 36 题探微初查，读取六个生活化指数，暂不预估。</div><button type="button" class="chSvLink" onclick="chatHomeMe()">去测评（36 题）→</button>',
    ),
    (
        "(_ff.total?('已完成 '+_ff.n+'/'+_ff.total+' 位成员，未测评不推算。'):'需家庭成员各自完成测评后聚合，不做单人推算。')",
        "(_ff.total?('已完成 '+_ff.n+'/'+_ff.total+' 位成员，未测评不推算；每人需答 18 题体感 + 36 题初查。'):'需家庭成员各自完成测评（每人 18 题体感 + 36 题初查）后聚合，不做单人推算。')",
    ),
    # B. 首页侧栏 SOP 八步主线（实际生效的 window.chV2Tasks 覆盖渲染）
    (
        "{k:'assess',  n:'34 项快测', sub:'约 3 分钟看清当下状态', act:'chatHomeTest()', tag:'必走'}",
        "{k:'assess',  n:'34 项快测', sub:'按需单项作答 · 每项 10–21 题', act:'chatHomeTest()', tag:'必走'}",
    ),
    (
        "{k:'tanwei',  n:'探微测评', sub:'生成五层 / 六维数据', act:\"chatHomeGo('tanwei')\", tag:'必走'}",
        "{k:'tanwei',  n:'探微测评', sub:'共 54 题（18 题体感 + 36 题初查）· 生成五层 / 六维', act:\"chatHomeGo('tanwei')\", tag:'必走'}",
    ),
    (
        "{k:'wendao',  n:'问道', sub:'适配改善 · 可选深化', act:\"chatHomeGo('wendao')\", tag:'可选'}",
        "{k:'wendao',  n:'问道', sub:'57 题深度复评 · 可选深化', act:\"chatHomeGo('wendao')\", tag:'可选'}",
    ),
    (
        "{k:'weiyisheng', n:'微壹生', sub:'精报告 · 可选深化', act:\"chatHomeGo('weiyisheng')\", tag:'可选'}",
        "{k:'weiyisheng', n:'微壹生', sub:'首答 ≤64 题 · 可选深化', act:\"chatHomeGo('weiyisheng')\", tag:'可选'}",
    ),
    # C. conceptsGuide 说明弹层（theory）
    (
        "来自探微测评的六个生活化指数：身心和谐、活力、自我成长、生活丰盈度、洞察判断力、社会影响力。",
        "需答 36 题探微初查，来自其中的六个生活化指数：身心和谐、活力、自我成长、生活丰盈度、洞察判断力、社会影响力。",
    ),
    (
        "不是一个人替全家打分，而是每位家庭成员各自完成后再合起来，并参考谁是家庭主要支撑者做加权。",
        "不是一个人替全家打分，而是每位家庭成员各自完成个人测评（每人 18 题体感自查 + 36 题探微初查）后再合起来，并参考谁是家庭主要支撑者做加权。",
    ),
    # D. 自查中心补缺题量
    (
        '家能量周自查 <span style="font-size:13px;font-weight:400;color:var(--text-light)">气·形·神 · 每周日晚饭后全家共填</span>',
        '家能量周自查 <span style="font-size:13px;font-weight:400;color:var(--text-light)">共 25 题 · 每周日晚饭后全家共填</span>',
    ),
    (
        "本盒子即「客户引导查询流程」：含引导模式——开启后系统会提示你下一步该做哪一项；34 项全部（前置调查 + 后置六本源核查）完成后，可一键生成「34 项自查综合报告（可打印 PDF）」，作为你的生活方式自查证据。",
        "本盒子即「客户引导查询流程」：按需逐项作答，每项约 10–21 题（全部前置 456 题，后置核查须先完成对应前置）；含引导模式——开启后系统会提示你下一步该做哪一项；34 项全部完成后，可一键生成「34 项自查综合报告（可打印 PDF）」，作为你的生活方式自查证据。",
    ),
    (
        "全部 34 项专项调查表 · AI 管家匹配 / 自选均可直接作答，与六根测试推荐项的进度自动合并。",
        "全部 34 项专项调查表 · 按需逐项作答，每项约 10–21 题；AI 管家匹配 / 自选均可直接作答，与体感自查推荐项的进度自动合并。",
    ),
    # E. 首页 CH_G4 快捷卡（34 项入口）
    (
        'CH_G4=[{t:"34 项异常特征自查",s:"系统自查",test:!0},{t:"嫌费事？直接测试",s:"快速测评",test:!0}]',
        'CH_G4=[{t:"34 项异常特征自查",s:"系统自查 · 每项 10–21 题",test:!0},{t:"嫌费事？直接测试",s:"快速测评 · 按需单项",test:!0}]',
    ),
]

for i, (o, n) in enumerate(PAIRS):
    c = s.count(o)
    assert c == 1, "PAIR %d count=%d" % (i, c)
    assert o != n
    s = s.replace(o, n, 1)

out = s.encode("utf-8")
assert le(out) == LE0, "LINE ENDING DRIFT %s -> %s" % (LE0, le(out))
assert s.count(DISC) == DISC0, "DISC DRIFT"
open(TARGET, "wb").write(out)
print("PATCHED", len(PAIRS), "pairs;", len(raw), "->", len(out), "B (+%d)" % (len(out) - len(raw)))
print("MD5", hashlib.md5(out).hexdigest())
print("LE", le(out), "DISC", s.count(DISC))
