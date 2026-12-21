# -*- coding: utf-8 -*-
"""顾问工号授权 · 前端 bytes 层注入
CLI: 授权弹窗文案改工号口径（保留 UID 兜底提示）——行尾混合 裸LF60/裸CR76/CRLF5733 保真
ADV: 顾问端「邀请码」→「工号」文案；详情页 <details> 默认展开(open)露出短信登录入口——全 CRLF 保真
"""
import sys

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
ADV = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html'

def B(s): return s.encode('utf-8')

def load(p):
    return open(p, 'rb').read(), len(open(p, 'rb').read())

def rep(b, old, new, tag):
    c = b.count(old)
    if c != 1:
        print('FAIL anchor %s count=%d' % (tag, c)); sys.exit(1)
    print('OK  anchor %s (+%d B)' % (tag, len(new) - len(old)))
    return b.replace(old, new, 1)

def lineends(b, tag, expect_lf=None, expect_cr=None):
    crlf = b.count(b'\r\n'); lf = b.count(b'\n') - crlf; cr = b.count(b'\r') - crlf
    print('%s LINE_END CRLF=%d loneLF=%d loneCR=%d' % (tag, crlf, lf, cr))
    if expect_lf is not None and lf != expect_lf: print('FAIL %s loneLF changed' % tag); sys.exit(1)
    if expect_cr is not None and cr != expect_cr: print('FAIL %s loneCR changed' % tag); sys.exit(1)

# ================= CLI =================
b, n0 = load(CLI)
b = rep(b,
    B('顾问 UID <input id="fhesConsentTo" placeholder="授权对象"'),
    B('顾问工号 <input id="fhesConsentTo" placeholder="6位工号/邀请码（也支持顾问UID）"'),
    'cli_label')
b = rep(b, B("msg.textContent='请填写顾问 UID'; return;"),
        B("msg.textContent='请填写顾问工号（6位）或顾问 UID'; return;"), 'cli_err1')
b = rep(b, B("msg.textContent='请登录并填写顾问 UID'; return;"),
        B("msg.textContent='请登录并填写顾问工号（6位）或顾问 UID'; return;"), 'cli_err2')
lineends(b, 'CLI', expect_lf=60, expect_cr=76)
open(CLI, 'wb').write(b)
print('WROTE CLI %d -> %d B (+%d)' % (n0, len(b), len(b)-n0))

# ================= ADV =================
b, n0 = load(ADV)
b = rep(b, B('你的顾问邀请码：'), B('你的顾问工号（发给客户填在授权弹窗）：'), 'adv_label')
b = rep(b, B('把此码发给客户，客户在客户端「云端账户」输入即可绑定你。'),
        B('把此工号发给客户：客户在客户端「数据授权」弹窗输入即可授权你；在「云端账户」输入可绑定归属。'), 'adv_hint')
b = rep(b,
    B('<details class="otp-more" style="border-top:1px solid #e2e8f0;margin-top:16px;padding-top:14px">'),
    B('<details class="otp-more" open style="border-top:1px solid #e2e8f0;margin-top:16px;padding-top:14px">'),
    'adv_details_open')
b = rep(b, B('更多登录方式（手机验证码）'), B('手机验证码登录（顾问请勿用账密）'), 'adv_summary')
lineends(b, 'ADV', expect_lf=0, expect_cr=0)
open(ADV, 'wb').write(b)
print('WROTE ADV %d -> %d B (+%d)' % (n0, len(b), len(b)-n0))
