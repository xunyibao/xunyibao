# -*- coding: utf-8 -*-
"""字节层注入：给导航壳角标同步加幂等 guard，消除无谓 childList mutation。
锚点唯一性校验通过才写回；三副本同步。"""
import io, sys, hashlib, shutil, os

BASE = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.mobile_jitter_baseline_20261221\index.html"
SRC  = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
COPIES = [
    r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_client_fix3.html",
    r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_after_all.html",
]
MARK = "FHES_MOBILE_JITTER_FIX_V1"

old_chat = 'function syncChat(){var b=D.getElementById("chNotifyEntryBtn"),q=D.getElementById("chNotifyEntryBadge"),src=D.getElementById("notifBadge");if(!b||!q)return;var on=!!(src&&src.style.display!=="none"&&src.textContent);q.textContent=src?src.textContent:"0";q.style.display=on?"inline-block":"none"}'
new_chat = 'function syncChat(){var b=D.getElementById("chNotifyEntryBtn"),q=D.getElementById("chNotifyEntryBadge"),src=D.getElementById("notifBadge");if(!b||!q)return;var on=!!(src&&src.style.display!=="none"&&src.textContent),t=src?src.textContent:"0",d=on?"inline-block":"none";if(q.textContent!==t)q.textContent=t;if(q.style.display!==d)q.style.display=d}/*' + MARK + '*/'

old_panel = 'function syncPanel(){var b=D.getElementById("v20PanelBell"),src=D.getElementById("notifBadge");if(!b)return;var q=D.getElementById("v20PanelBadge"),on=!!(src&&src.style.display!=="none"&&src.textContent);if(!q)return;q.textContent=src?src.textContent:"0";q.style.display=on?"inline-block":"none"}'
new_panel = 'function syncPanel(){var b=D.getElementById("v20PanelBell"),src=D.getElementById("notifBadge");if(!b)return;var q=D.getElementById("v20PanelBadge"),on=!!(src&&src.style.display!=="none"&&src.textContent);if(!q)return;var t=src?src.textContent:"0",d=on?"inline-block":"none";if(q.textContent!==t)q.textContent=t;if(q.style.display!==d)q.style.display=d}/*' + MARK + '*/'

raw = io.open(SRC, encoding="utf-8", newline="").read()

def abort(msg):
    sys.exit("ABORT: " + msg)

# 基线校验：必须尚未注入过
if MARK in raw:
    abort("标记已存在，拒绝重复注入")
# 唯一性校验
if raw.count(old_chat) != 1:
    abort("syncChat 锚点数 != 1: %d" % raw.count(old_chat))
if raw.count(old_panel) != 1:
    abort("syncPanel 锚点数 != 1: %d" % raw.count(old_panel))

out = raw.replace(old_chat, new_chat, 1).replace(old_panel, new_panel, 1)

# 写回前确定性校验：逆向可回基线
back = out.replace(new_chat, old_chat, 1).replace(new_panel, old_panel, 1)
if back != raw:
    abort("可逆性校验失败")
if out.count(MARK) != 2:
    abort("标记数 != 2: %d" % out.count(MARK))

io.open(SRC, "w", encoding="utf-8", newline="").write(out)
for c in COPIES:
    shutil.copyfile(SRC, c)

def md5(p):
    return hashlib.md5(io.open(p, "rb").read()).hexdigest()

print("BASE_MD5", md5(BASE))
print("SRC_MD5 ", md5(SRC))
print("BYTES   ", os.path.getsize(SRC))
print("MARK    ", out.count(MARK))
for c in COPIES:
    print("COPY_MD5", md5(c), os.path.basename(c))
print("INJECT_OK")
