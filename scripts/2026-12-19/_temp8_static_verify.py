# -*- coding: utf-8 -*-
"""8点温度注入 · 静态验收：剥离还原逐字节比对 + 语法检查 + 行尾保真 + 标记唯一"""
import io, sys, hashlib, re, os, subprocess, tempfile

CLI = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
ADV = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html"
BAK_CLI = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_bak_temp8_20261219\CLI_index.html"
BAK_ADV = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_bak_temp8_20261219\ADV_index.html"

SID_CLI = "fhesTemp8CliBlock"
SID_ADV = "fhesTemp8AdvBlock"
MARK_CLI = "__FHES_TEMP8_CLI_V1__"
MARK_ADV = "__FHES_TEMP8_ADV_V1__"

def read(p):
    with io.open(p, "r", encoding="utf-8", newline="") as f: return f.read()

def strip_block(s, sid):
    """剥离 <script id=sid>...</script> 整段（含尾随一个CRLF），返回剥离后字符串"""
    pat = re.compile(r'<script id="' + re.escape(sid) + r'">.*?</script>\r?\n?', re.S)
    m = pat.search(s)
    if not m:
        return None, 0
    return s[:m.start()] + s[m.end():], len(re.findall(pat, s))

def node_check(scripts, tag):
    bad = 0
    for i, sc in enumerate(scripts):
        body = re.sub(r'^<script[^>]*>', '', sc)
        body = re.sub(r'</script>$', '', body)
        if not body.strip(): continue
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as tf:
            tf.write(body); path = tf.name
        try:
            r = subprocess.run(["node", "--check", path], capture_output=True, text=True)
            if r.returncode != 0:
                bad += 1
                print("  BAD script[%d] %s: %s" % (i, tag, r.stderr.strip()[:200]))
        finally:
            os.unlink(path)
    return bad

def verify(label, path, bak, sid, mark, expect_mark=1):
    print("\n=== %s ===" % label)
    s = read(path)
    b = open(path, "rb").read()
    crlf = b.count(b"\r\n"); lf = b.count(b"\n"); cr = b.count(b"\r")
    print("行尾 CRLF=%d bareLF=%d bareCR=%d bytes=%d" % (crlf, lf-crlf, cr-crlf, len(b)))
    print("标记 %s 出现=%d scriptid=%s 出现=%d" % (mark, s.count(mark), sid, s.count(sid)))
    stripped, cnt = strip_block(s, sid)
    ok_strip = (stripped is not None and cnt == 1)
    print("剥离块数=%d" % cnt)
    if not ok_strip:
        print("  FAIL 剥离失败"); return False
    bak_s = read(bak)
    same = (stripped == bak_s)
    print("剥离还原逐字节全等: %s (stripped md5=%s bak md5=%s)" % (
        "YES" if same else "NO",
        hashlib.md5(stripped.encode("utf-8")).hexdigest()[:8],
        hashlib.md5(bak_s.encode("utf-8")).hexdigest()[:8]))
    # 语法：全 script 块
    scripts = re.findall(r'<script[^>]*>.*?</script>', s, re.S)
    bad = node_check(scripts, label)
    print("全 script 块数=%d 语法BAD=%d" % (len(scripts), bad))
    ok_all = same and bad == 0 and s.count(mark) >= expect_mark and s.count(sid) == 1
    print(">>> %s %s" % (label, "PASS" if ok_all else "FAIL"))
    return ok_all

if __name__ == "__main__":
    r1 = verify("CLI", CLI, BAK_CLI, SID_CLI, MARK_CLI)
    r2 = True
    if os.path.exists(ADV):
        r2 = verify("ADV", ADV, BAK_ADV, SID_ADV, MARK_ADV)
    else:
        print("\nADV 尚未注入，跳过")
    sys.exit(0 if (r1 and r2) else 1)
