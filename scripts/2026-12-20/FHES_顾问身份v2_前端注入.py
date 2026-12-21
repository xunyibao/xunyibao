# -*- coding: utf-8 -*-
"""FHES 顾问身份体系统一 v2 · 前端注入（CLI + ADV index.html）
bytes 层精确替换、行尾保真（CLI 混合 LF/CR/CRLF，ADV 全 CRLF）、唯一锚点断言：
  CLI: 授权弹窗 placeholder/提示加"同码歧义"口径。
  ADV: 人员列表工号列显示 6 位码（uid前6位）、角色列标注多角色以云端为准；
       角色授权码管理页顶部标注与顾问工号无关。
不改数据流、不改角色选择逻辑（buildRoleSel 多角色切换保持）、不改权益码状态机。
"""
import sys
sys.stdout.reconfigure(encoding='utf-8')

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
ADV = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html'

def inject(path, edits, label):
    with open(path, 'rb') as f:
        b = f.read()
    orig = b
    crlf0 = b.count(b'\r\n'); lf0 = b.count(b'\n') - crlf0; cr0 = b.count(b'\r') - crlf0
    print('=== %s BEFORE bytes=%d CRLF=%d loneLF=%d loneCR=%d ===' % (label, len(b), crlf0, lf0, cr0))
    for name, old, new in edits:
        ob = old.encode('utf-8'); nb = new.encode('utf-8')
        c = b.count(ob)
        assert c == 1, '%s anchor[%s] count=%d' % (label, name, c)
        b = b.replace(ob, nb)
        print('  %s OK (delta=%+dB)' % (name, len(nb) - len(ob)))
    crlf1 = b.count(b'\r\n'); lf1 = b.count(b'\n') - crlf1; cr1 = b.count(b'\r') - crlf1
    assert (lf1, cr1) == (lf0, cr0), '%s line-ending contamination lf=%d/%d cr=%d/%d' % (label, lf0, lf1, cr0, cr1)
    with open(path, 'wb') as f:
        f.write(b)
    print('=== %s AFTER bytes=%d CRLF=%d loneLF=%d loneCR=%d delta=%+dB ===\n' % (label, len(b), crlf1, lf1, cr1, len(b) - len(orig)))

# ---------- CLI ----------
cli_edits = [
    ('placeholder 工号口径',
     'placeholder="6位工号/邀请码（也支持顾问UID）"',
     'placeholder="6位顾问工号（同码会提示歧义，也支持UID）"'),
    ('校验提示加歧义口径',
     '请填写顾问工号（6位）或顾问 UID',
     '请填写6位顾问工号；若提示工号歧义请改用顾问 UID'),
]
inject(CLI, cli_edits, 'CLI')

# ---------- ADV ----------
adv_edits = [
    ('工号列显示6位码',
     "<tr><td>'+escHtml(u.id)+'</td><td>'+escHtml(u.name)+'</td><td>'+escHtml(u.username)+'</td><td>'+badge(rn.n,'b-blue')+'</td>",
     "<tr><td><span title=\"平台 uid: '+escHtml(u.id)+'\">'+escHtml(String(u.id||'').slice(0,6).toUpperCase())+'</span> <span style=\"font-size:10px;color:#64748B\">6位工号</span></td><td>'+escHtml(u.name)+'</td><td>'+escHtml(u.username)+'</td><td>'+badge(rn.n,'b-blue')+' <span style=\"font-size:10px;color:#64748B\">多角色以云端为准</span></td>"),
    ('权益码页标注隔离',
     'p.innerHTML=\'<div class="card"><div class="card-h">角色授权码管理</div><div class="card-b"><div style="font-size:13px;color:var(--mut)">拉取中…</div></div></div>\'',
     'p.innerHTML=\'<div class="card"><div class="card-h">角色授权码管理</div><div class="card-b"><div style="font-size:12px;color:#64748B;margin-bottom:8px">说明：此码为客户付费解锁 L2/L3/L4 工作台的角色权益码（H-FAM/H-BIZ/H-SVC），与 6 位顾问工号、顾问角色无关，不可混用。</div><div style="font-size:13px;color:var(--mut)">拉取中…</div></div></div>\''),
]
inject(ADV, adv_edits, 'ADV')
