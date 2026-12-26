# -*- coding: utf-8 -*-
"""回归校验：确认两条发布线改动仅为口径注释，数据定义与云配置未变。"""
import io, os

ROOT = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包"
BAK = "_bak_caliber_20261207_230557"
PAIRS = [
    (os.path.join(ROOT, BAK, "relay", "family.html"), os.path.join(ROOT, "_publish_relay_oldcloud_export", "family.html")),
    (os.path.join(ROOT, BAK, "personal", "family.html"), os.path.join(ROOT, "publish-personal", "family.html")),
]
DATA_KEYS = [
    "var EB_BODY=[", "var EB_EMO=[", "EB_ATTR_LAYERS=[", "EB_PARTS_ATTR={",
    "EB_BODY_REL=[", "EB_EMO_REL=[", "GATE_Q=[", "function renderJiadao()",
]

for old, new in PAIRS:
    a = io.open(old, encoding="utf-8", newline="").read()
    b = io.open(new, encoding="utf-8", newline="").read()
    al, bl = a.splitlines(), b.splitlines()
    # 差异只应集中在锚点附近：去掉新增注释块后应逐行全等
    i = b.find("FHES-DATA-CALIBER-V1")
    line_start = b.rfind("\n", 0, i) + 1
    line_end = b.find("-->", i) + len("-->")
    stripped = b[:line_start] + b[line_end:]
    same_after_strip = stripped == a.replace(
        '<!-- Tab: 快查（V4.75.0 改名：原"家道六维"语义已错位于家庭六维 Gate 迁探微·家庭地基评估；现承载 身心觉察 + 详细自查·34项） -->',
        '<!-- Tab: 快查（V4.75.0 改名：原"家道六维"语义已错位于家庭六维 Gate 迁探微·家庭地基评估；现承载 身心觉察 + 详细自查·34项）',
        1,
    )
    print("===", os.path.basename(os.path.dirname(new)))
    print("NET_LINES", len(bl) - len(al))
    print("CRLF_EQ", b.count("\r\n") == b.count("\n"))
    print("OLD_ANCHOR_GONE", '现承载 身心觉察 + 详细自查·34项） -->' not in b)
    print("ONLY_COMMENT_DIFF", same_after_strip)
    print("CALIBER_COUNT", b.count("FHES-DATA-CALIBER-V1"))
    print("DATA_KEYS_INTACT", all(k in b for k in DATA_KEYS))
    if "relay" in new:
        print("CLOUD_KEY_OK", "wbpk_lrDReXkYidh0zgWetbmYVG_e043KRaQ9iuHZ3R6cMfo1vZeRgnrZQ7r" in b)
    else:
        print("DOMAIN_GATE_OK", "xunyibao-family-health" in b and "xunyibao-advisor-workbench" in b)
