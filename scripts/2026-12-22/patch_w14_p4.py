# -*- coding: utf-8 -*-
"""W1-4 字节安全补丁：纯展示层文案（P4-A 档位区间消歧 + P4-B AI 入口分工命名）。
从 .w14_baseline_20261222 反复重放；双端混合行尾零漂移断言。"""
import io, os, hashlib

B = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包'
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.w14_baseline_20261222'
CLI = B + '/_publish_relay_oldcloud_export/index.html'
ADV = B + '/_publish_relay_newcloud/public/index.html'

def md5(b): return hashlib.md5(b).hexdigest()[:8]
def line_sig(b):
    crlf=b.count(b'\r\n'); lf=b.count(b'\n'); cr=b.count(b'\r')
    return (crlf, lf, cr, lf-crlf, cr-crlf)  # crlf,totalLF,totalCR,bareLF,bareCR

OLD_NOTE = '判定档位：化境≥85/通透≥70/觉醒≥55/探索≥40/蛰伏<40/无数据=暂无数据'
NEW_NOTE = '判定档位：化境 85-100 / 通透 70-84 / 觉醒 55-69 / 探索 40-54 / 蛰伏 <40；无数据独立显示为暂无数据，不并入档位序列'

def patch(tag, src, dst, reps):
    orig = io.open(src, 'rb').read()
    sig0 = line_sig(orig)
    s = orig.decode('utf-8')
    for old, new, want in reps:
        got = s.count(old)
        assert got == want, (tag, 'count mismatch', old[:40], got, want)
        s = s.replace(old, new)
    b = s.encode('utf-8')
    assert line_sig(b) == sig0, (tag, 'LINE DRIFT', sig0, line_sig(b))
    with io.open(dst, 'wb') as f: f.write(b)
    print(tag, md5(orig), '->', md5(b), 'bytes', len(b), 'linesig', line_sig(b))

p = patch('CLI', BASE+'/cli_index.html', CLI, [
    (OLD_NOTE, NEW_NOTE, 2),
    ('aria-label="FHES AI 助手"', 'aria-label="FHES 健康生活助手"', 1),
    ('aria-label="关闭 AI 助手"', 'aria-label="关闭 健康生活助手"', 1),
    ('<div class="ag-drawer-title">AI 助手 <span class="ag-drawer-sub">按页面已有进度说明 · 非诊断</span></div>',
     '<div class="ag-drawer-title">健康生活助手 <span class="ag-drawer-sub">结果解读问答 · 按页面已有进度说明 · 非诊断</span></div>', 1),
    ('你是 FHES 结果引导助手', '你是 FHES 结果解读问答助手', 1),
    ('showToast("打开 AI 助手失败")', 'showToast("打开健康生活助手失败")', 2),
])
q = patch('ADV', BASE+'/adv_index.html', ADV, [(OLD_NOTE, NEW_NOTE, 2)])
