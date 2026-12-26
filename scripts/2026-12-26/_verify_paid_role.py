# -*- coding: utf-8 -*-
"""付费角色价值专区 契约/语法/行尾/红线/逆重放 验收（CLI + ADV）"""
import hashlib, re, subprocess, sys

BASEDIR = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.paidrole_baseline_20261224"
CFG = [
    ("CLI",
     r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html",
     BASEDIR + r"/cli_index.html", "368392d9", "880b7293", (6301, 63, 96), 75, 76,
     "fhesPaidRoleCliBlock", r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_paid_role_cli_block.js",
     ['FHP_DISCLAIM','window.FHP','fhes_six_ans_','__famUpgApi','__careerUpgApi',
      'fhpZoneHtml("family")','fhpZoneHtml("career")','fhpSvcHtml','renderL2FamilyWorkbench',
      'renderL3WorkbenchTab','renderSvcConsole','id="l2Workbench"','id="l3Workbench"','id="svcWorkbench"',
      '专项测评专区','对客服务工具包','FHP.open','FHP.answer','FHP.back']),
    ("ADV",
     r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html",
     BASEDIR + r"/adv_index.html", "088e150e", "5768866e", (18178, 0, 0), 6, 7,
     "fhesPaidRoleAdvBlock", r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_paid_role_adv_block.js",
     ['FHA_DISCLAIM','window.FHA','fhes_six_ans_','FHES_SIX_INDEX_SURVEYS','FHES_PERSONAL_SIX_SURVEYS',
      'FHES_SIX_ADV','fhaZoneHtml','renderRoleSvc','__rsTab','getElementById("page-rolesvc")','id="fhaSixZone"',
      '六指数测评交付专区','家庭主理人','创业者','健康顾问']),
]
BAD = ["时气形神场空","三魂七魄","疗效","治愈","处方","治疗","好转","排毒","瞑眩","作息规律","¥","￥",
       "褪黑素","胰岛素","皮质醇","血糖","血氧","副交感","葡萄糖","酒精代谢","深睡减少","下降50%","有效10倍"]
XBOUND = ["evalsnap", "evalSnapOf", "quantOf", "FHES_SIX_SYSTEM", "fhes_six_ans_X",
          "PRODUCTS", "POST_SHEETS", "fetch(", "XMLHttpRequest", "outerHTML", "MutationObserver"]
DISC = "仅为生活方式自我观察参考，不构成医学或心理诊断。"
P = F = 0
def ok(c, m):
    global P, F
    if c: P += 1; print("PASS", m)
    else: F += 1; print("FAIL", m)

for name, CLI, BASE, bmd5, cmd5, tail_exp, disc_b, disc_c, bid, JS, kws in CFG:
    print("\n========== " + name + " ==========")
    argv = {}
    if name == "CLI" and len(sys.argv) > 1: CLI = sys.argv[1]
    if name == "ADV" and len(sys.argv) > 2: CLI = sys.argv[2]
    out = open(CLI, "rb").read(); base = open(BASE, "rb").read()
    s = out.decode("utf-8"); b = base.decode("utf-8")
    def tail(x):
        c = x.count("\r\n"); l = x.count("\n"); cr = x.count("\r"); return (c, l-c, cr-c)
    ok(hashlib.md5(base).hexdigest()[:8] == bmd5, "基线指纹 %s" % bmd5)
    ok(hashlib.md5(out).hexdigest()[:8] == cmd5, "当前指纹 %s" % hashlib.md5(out).hexdigest()[:8])
    ok(tail(s) == tail(b) == tail_exp, "行尾零漂移 %s" % (tail(s),))
    ok(s.count(DISC) == disc_c and b.count(DISC) == disc_b, "免责尾句 %d→%d (+1)" % (disc_b, disc_c))
    for w in BAD:
        ok(s.count(w) <= b.count(w), "禁用词零增 %s (%d→%d)" % (w, b.count(w), s.count(w)))
    blocks = re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>", s, re.I)
    errs = []
    for i, blk in enumerate(blocks):
        code = blk.strip()
        if not code: continue
        r = subprocess.run(["node", "--check"], input=code.encode("utf-8"), capture_output=True)
        if r.returncode != 0: errs.append((i, r.stderr.decode("utf-8","replace")[:400]))
    ok(len(errs) == 0, "%d script 块语法0错 %s" % (len(blocks), errs[:2]))
    m = re.search(r'<script id="' + bid + r'">([\s\S]*?)</script>', s)
    ok(bool(m), "独立追加块 %s 在链" % bid)
    eb = m.group(1) if m else ""
    js_src = open(JS, encoding="utf-8").read()
    ok(" ".join(js_src.splitlines()) == eb, "新增块逐字等于源文件")
    for kw in kws:
        ok(kw in eb, "追加块契约 %s" % kw)
    for w in XBOUND:
        ok(w not in eb, "新增片段零越界 %s" % w)
    s2 = s.replace('<script id="' + bid + '">' + eb + '</script>', '', 1)
    ok(s2.encode("utf-8") == base, "逆重放逐字节回基线 %s" % bmd5)

print("\nTOTAL PASS=%d FAIL=%d" % (P, F))
sys.exit(0 if F == 0 else 1)
