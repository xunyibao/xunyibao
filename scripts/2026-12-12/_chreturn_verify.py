# -*- coding: utf-8 -*-
"""方案A verify 结构断言 + mutant 变异零假绿（块内精确定位）"""
import re, sys

P = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE = open(P, "rb").read().decode("utf-8")

def extract(t):
    c = re.search(r'<style id="chReturnFixCss">(.*?)</style>', t, re.S)
    j = re.search(r'<script id="chReturnFixScript">(.*?)</script>', t, re.S)
    return (c.group(1) if c else None, j.group(1) if j else None)

C0, J0 = extract(BASE)

CLOSE_FNS = ['chPanelClose','fhesAgentClose','closeReportView','closeModal',
             'chQuickClose','chDeepClose','closeRolePage','closeNotifCenter',
             'closeIdentityPanel','fhesArchiveClose']

def build(C, J):
    """用给定块文本重建完整 HTML（块内变异用）"""
    t = BASE
    t = re.sub(r'(<style id="chReturnFixCss">).*?(</style>)',
               lambda m: m.group(1) + (C or '') + m.group(2), t, count=1, flags=re.S)
    t = re.sub(r'(<script id="chReturnFixScript">).*?(</script>)',
               lambda m: m.group(1) + (J or '') + m.group(2), t, count=1, flags=re.S)
    return t

def verify(t, tag="BASE"):
    r = []
    def ck(cond, msg): r.append((tag+" "+msg, bool(cond)))
    ck(t.count('id="chReturnFixCss"') == 1, "css块唯一")
    ck(t.count('id="chReturnFixScript"') == 1, "script块唯一")
    C, J = extract(t)
    ck(C is not None, "css块可提取")
    ck(J is not None, "script块可提取")
    if C is not None:
        ck('z-index:2147483600 !important' in C, "z-index置顶")
        ck('background:rgba(14,124,113,.82) !important' in C, "半透明背景")
        ck('opacity:.9}' in C, "半透明opacity")
        ck('#chReturnFab[hidden]{display:none !important}' in C, "hidden语义保留")
    if J is not None:
        ck("setAttribute('onclick','chReturnHome()')" in J, "onclick覆盖")
        for fn in CLOSE_FNS:
            ck(("'%s'" % fn) in J, "清场含"+fn)
        ck('chV2Drawer(false)' in J, "侧栏关闭")
        ck('window.chatHomeShow()' in J, "回首页调用")
    ck("h+='</body></html>';" in t, "源码裸露保护串完整")
    bi = t.find('<script id="chReturnFixScript">')
    m = re.search(r'<script id="chScript">(.*?)</script>', t, re.S)
    ck(bi > 0 and m and bi > m.end(), "fix块在主脚本外")
    ck(t.rfind('</body>') > bi, "fix块在真body前")
    return r

def mut(old, new, where):
    """where: 'C' css块 / 'J' js块 / 'H' 全HTML"""
    if where == 'C':
        assert old in C0, "anchor missing in C: " + old[:50]
        return build(C0.replace(old, new, 1), J0)
    if where == 'J':
        assert old in J0, "anchor missing in J: " + old[:50]
        return build(C0, J0.replace(old, new, 1))
    assert old in BASE, "anchor missing in H: " + old[:50]
    return BASE.replace(old, new, 1)

def main():
    res = verify(BASE)
    ok = sum(1 for _, v in res if v)
    print("=== verify: %d/%d ===" % (ok, len(res)))
    for msg, v in res:
        if not v: print("  FAIL:", msg)

    mutants = [
        ("篡改z-index",      mut('z-index:2147483600', 'z-index:9001', 'C')),
        ("删半透明背景",       mut('background:rgba(14,124,113,.82)', 'background:#0E7C71', 'C')),
        ("删opacity",        mut('opacity:.9}', 'opacity:1}', 'C')),
        ("删hidden语义",      mut('#chReturnFab[hidden]{display:none !important}', '#chReturnFab[hidden]{display:block !important}', 'C')),
        ("改onclick",        mut("setAttribute('onclick','chReturnHome()')", "setAttribute('onclick','void(0)')", 'J')),
        ("删清场chPanelClose", mut("'chPanelClose','fhesAgentClose'", "'fhesAgentClose'", 'J')),
        ("删侧栏关闭",         mut('chV2Drawer(false)', 'void 0', 'J')),
        ("删回首页调用",       mut('window.chatHomeShow()', 'window.noSuchFn()', 'J')),
        ("删清场closeModal",   mut("'closeModal','chQuickClose'", "'chQuickClose'", 'J')),
        ("破坏保护串",         mut("h+='</body></html>';", "h+='</body>';", 'H')),
    ]
    caught = 0
    for name, mt in mutants:
        mr = verify(mt, "MUT")
        fails = [m for m, v in mr if not v]
        if fails:
            caught += 1
            print("  mutant %-18s -> CAUGHT (%d)" % (name, len(fails)))
        else:
            print("  mutant %-18s -> ESCAPED !!! 假绿" % name)
    print("=== mutant: %d/%d 捕获，零逃逸=%s ===" % (caught, len(mutants), caught == len(mutants)))
    sys.exit(0 if (ok == len(res) and caught == len(mutants)) else 1)

if __name__ == "__main__":
    main()
