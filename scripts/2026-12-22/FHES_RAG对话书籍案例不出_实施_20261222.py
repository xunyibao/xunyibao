# -*- coding: utf-8 -*-
"""RAG 对话书籍案例不出 · 链路修正实施（规格见 FHES_RAG对话书籍案例不出_根因与链路修正_专项规格_待授权_20261222.md）
改动1 CLI: aiSystemMsg 措辞，允许引用检索内容但转述为生活化引导。
改动2 relay: RAG system 从 unshift(最前) 改为插到 user 前(最后一条 system)。
字节级替换，行尾保真，唯一锚点 + count 断言。
"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
RELAY = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js'

def md5(b): return hashlib.md5(b).hexdigest()

# ========== 改动1：CLI aiSystemMsg 措辞 ==========
b = open(CLI, 'rb').read()
assert md5(b) == 'a80008ad746c1c7ab8819f642948d12e', 'CLI 基线不符: ' + md5(b)
old_phrase = '一次只问一个点。只依据下面给定的事实说话，不得推断或补充未给出的数据；严禁'.encode('utf-8')
new_phrase = ('一次只问一个点。回答可依据两类事实：①下方给定的进度快照；②检索到的知识库参考内容。'
              '对知识库内容须转述为生活化引导语言，不照搬原文、不标注书名章节；'
              '两类事实之外不得推断或补充未给出的数据；严禁').encode('utf-8')
assert b.count(old_phrase) == 1, 'CLI 措辞锚点不唯一: %d' % b.count(old_phrase)
out = b.replace(old_phrase, new_phrase)
# 行尾保真
assert (out.count(b'\r\n'), out.count(b'\n'), out.count(b'\r')) == (b.count(b'\r\n'), b.count(b'\n'), b.count(b'\r'))
# 旧措辞零残留、新措辞唯一
assert out.count(old_phrase) == 0 and out.count(new_phrase) == 1
open(CLI, 'wb').write(out)
print('CLI written:', md5(b), '->', md5(out), 'bytes', len(b), '->', len(out))

# ========== 改动2：relay RAG system 注入顺序 ==========
d = open(RELAY, 'rb').read()
assert md5(d) == 'b4859ad858deee58e7db993368ff7828', 'relay 基线不符: ' + md5(d)
old_block = (
    "          const messages = Array.isArray(body.history) ? body.history.slice(-12) : [];\r\n"
    "          if (_ragCtx) messages.unshift({ role: 'system', content: '以下是经检索的知识库参考内容（离线确定性检索，仅供参考，不构成医学或心理诊断）。回答须基于这些内容，不得引入好转/排毒/瞑眩等表述，不得给出诊断或用药建议：\\n' + _ragCtx });\r\n"
    "          messages.push({ role: 'user', content: String(body.text || '') });\r\n"
).encode('utf-8')
new_block = (
    "          const messages = Array.isArray(body.history) ? body.history.slice(-12) : [];\r\n"
    "          messages.push({ role: 'user', content: String(body.text || '') });\r\n"
    "          if (_ragCtx) messages.splice(-1, 0, { role: 'system', content: '以下是经检索的知识库参考内容（离线确定性检索，仅供参考，不构成医学或心理诊断）。回答须基于这些内容，不得引入好转/排毒/瞑眩等表述，不得给出诊断或用药建议：\\n' + _ragCtx });\r\n"
).encode('utf-8')
assert d.count(old_block) == 1, 'relay 注入块锚点不唯一: %d' % d.count(old_block)
outd = d.replace(old_block, new_block)
assert outd.count(b'if (_ragCtx) messages.unshift') == 0, '旧 unshift 仍残留'
assert outd.count(b'if (_ragCtx) messages.splice(-1, 0,') == 1, '新 splice 不唯一'
assert (outd.count(b'\r\n'), outd.count(b'\n'), outd.count(b'\r')) == (d.count(b'\r\n'), d.count(b'\n'), d.count(b'\r'))
open(RELAY, 'wb').write(outd)
print('RELAY written:', md5(d), '->', md5(outd), 'bytes', len(d), '->', len(outd))
