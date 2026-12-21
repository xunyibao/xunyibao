# -*- coding: utf-8 -*-
"""顾问端客户快测 OTP 修复：新增 consE(id) 取可见表单元素，替换 6 处 getElementById。
二进制保真（rb/wb），纯 CRLF，唯一锚点 + 基线 md5 校验。服务端零改。
"""
import hashlib, sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html"
BASE_MD5 = "5964be4c8eb2afa37e703c2f18c7bccf"
MARK = "FHES_ADV_OTP_DUP_FIX_V1"

HELPER = "function consE(id){var r=document.getElementById('consAcctBody');var e=r?r.querySelector('#'+id):null;return e||document.getElementById(id)}/*" + MARK + "*/\r\n"

# (old, new) 精确字节锚点，共 6 处替换 + 1 处 helper 插入
PAIRS = [
    # helper 插入点（唯一）
    ("function consAcctSend(){",
     HELPER + "function consAcctSend(){"),
    # 1) consPhone
    ("var phone=(document.getElementById('consPhone').value||'').trim();",
     "var phone=(consE('consPhone').value||'').trim();"),
    # 2) consPhoneErr
    ("var err=document.getElementById('consPhoneErr');err.textContent='';",
     "var err=consE('consPhoneErr');err.textContent='';"),
    # 3) consSendBtn (send 中)
    ("var btn=document.getElementById('consSendBtn');if(btn){btn.disabled=true;btn.textContent='发送中…';}",
     "var btn=consE('consSendBtn');if(btn){btn.disabled=true;btn.textContent='发送中…';}"),
    # 4) consSendBtn (startCd 中)
    ("function consStartCd(){var btn=document.getElementById('consSendBtn');if(!btn)return;",
     "function consStartCd(){var btn=consE('consSendBtn');if(!btn)return;"),
    # 5) consAcctMsg (consMsg 中)
    ("function consMsg(m){var el=document.getElementById('consAcctMsg');if(el)el.textContent=m;}",
     "function consMsg(m){var el=consE('consAcctMsg');if(el)el.textContent=m;}"),
    # 6) consCode (consAcctVerify 中)
    ("var code=(document.getElementById('consCode').value||'').trim();",
     "var code=(consE('consCode').value||'').trim();"),
]


def md5(b):
    return hashlib.md5(b).hexdigest()


def main():
    with open(SRC, "rb") as f:
        raw = f.read()
    if md5(raw) != BASE_MD5:
        sys.exit("ABORT: md5 非基线 %s（实际 %s）" % (BASE_MD5, md5(raw)))
    s = raw.decode("utf-8")
    if MARK in s:
        sys.exit("ABORT: 标记已存在，拒绝重复注入")

    out = s
    for old, new in PAIRS:
        c = out.count(old)
        if c != 1:
            sys.exit("ABORT: 锚点计数=%d（应为1）:: %s" % (c, old[:60]))
        out = out.replace(old, new, 1)

    if out.count(MARK) != 1:
        sys.exit("ABORT: 标记数异常")
    # 6 处目标 getElementById 应消失，helper 内保留 consAcctBody/全局回退两处 getElementById
    for old, _ in PAIRS[1:]:
        if old in out:
            sys.exit("ABORT: 替换未生效 :: %s" % old[:50])
    # CRLF 保真：helper 新增 1 个 CRLF，其余不变
    if raw.count(b"\r\n") + 1 != out.encode("utf-8").count(b"\r\n"):
        sys.exit("ABORT: CRLF 计数异常")
    if b"\r" in out.encode("utf-8").replace(b"\r\n", b""):
        sys.exit("ABORT: 出现裸 CR")

    raw2 = out.encode("utf-8")
    with open(SRC, "wb") as f:
        f.write(raw2)
    print("OK  BASE=%s  NEW=%s  BYTES=%d  (+%d)" % (BASE_MD5, md5(raw2), len(raw2), len(raw2) - len(raw)))
    print("MARK=%s x%d  REPLACE=%d  CRLF=%d" % (MARK, out.count(MARK), len(PAIRS) - 1, raw2.count(b"\r\n")))


if __name__ == "__main__":
    main()
