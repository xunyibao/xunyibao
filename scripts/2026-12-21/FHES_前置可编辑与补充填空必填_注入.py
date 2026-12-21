# -*- coding: utf-8 -*-
"""前置可编辑 + 补充填空必填：bytes 层唯一锚点注入，保真行尾。"""
import hashlib

SRC = '.cli_selfcheckfix.html'
OUT = '.cli_specedit.html'
BASE = '.spec_edit_fix_baseline_20261221/index.html'
MARK = b'/*FHES_SPECEDIT_FIX_V1*/'

b = open(SRC, 'rb').read()
base = open(BASE, 'rb').read()
assert b == base, '源与回退点不一致'
def lineend(x):
    return (x.count(b'\n') - x.count(b'\r\n'),
            x.count(b'\r') - x.count(b'\r\n'),
            x.count(b'\r\n'))
before = lineend(b)
print('before md5=%s size=%d lineend=%s' % (hashlib.md5(b).hexdigest(), len(b), before))

repls = []

# A. 新增 specEdit 编辑入口（插在 specReview 定义前）
anchor_review = b'function specReview(sid){'
spec_edit = (
    'function specEdit(sid){'
    'var mid=quizState.memberId||"me",spec=memberSpec(mid),rec=spec&&spec.sheets?spec.sheets[sid]:null;'
    'if(!rec)return specReview(sid);'
    'startSpecSheet(sid,!!quizState.chainPost);'
    'quizState.answers=JSON.parse(JSON.stringify(rec.ans||{}));'
    'quizState.editFromSaved=true;'
    'saveQuizResume();renderQuizQuestion();'
    'showToast("已载入原作答，修改后提交将覆盖本卷记录");'
    'return true}'
).encode('utf-8') + MARK
repls.append((anchor_review, spec_edit + anchor_review, 'A 新增specEdit'))

# B. 两处「查看前置」按钮改 specEdit（字节完全相同，replace all=2）
# 精确字节（按取证字节数组构造，避开转义歧义）
# specReview( \ ' ' + sh.id + " ' ) \ " > 查看前置</button>
_prefix_old = b'specReview(' + bytes([92, 39, 39]) + b'+sh.id+' + bytes([34, 39, 41, 92, 34, 62])
_prefix_new = b'specEdit(' + bytes([92, 39, 39]) + b'+sh.id+' + bytes([34, 39, 41, 92, 34, 62])
btn_old = _prefix_old + '查看前置</button>'.encode('utf-8')
btn_new = _prefix_new + '查看前置</button>'.encode('utf-8')
assert btn_old in open(SRC, 'rb').read(), 'btn_old 不在源中: %r' % btn_old
assert b.count(btn_old) == 2, '查看前置按钮锚点应2处, 实际%d' % b.count(btn_old)
repls.append((btn_old, btn_new, 'B 两处按钮改specEdit'))

# C. answerFilled 补充填空必填校验（整函数替换）
old_af = (b'function answerFilled(item,idx){if("liugen"===quizState.type)return null!=quizState.answers[idx];'
          b'if("spec"!==quizState.type)return!!quizState.answers[item.id];var q=item;if(!q.r)return!0;'
          b'var a=quizState.answers[idx];return"t"===q.t?a&&"string"==typeof a.v&&a.v.trim().length>0:'
          b'!(!a||null==a.v)&&("c"!==q.t&&"cf"!==q.t||a.v.length>0)}')
new_af = (
    'function answerFilled(item,idx){'
    'if("liugen"===quizState.type)return null!=quizState.answers[idx];'
    'if("spec"!==quizState.type)return!!quizState.answers[item.id];'
    'var q=item;if(!q.r)return!0;var a=quizState.answers[idx];'
    'var _base="t"===q.t?!!(a&&"string"==typeof a.v&&a.v.trim().length>0):'
    '(!(!a||null==a.v)&&("c"!==q.t&&"cf"!==q.t||a.v.length>0));'
    'if(_base&&"t"!==q.t){var _o=specOpts(q);for(var _j=0;_j<_o.n.length;_j++){'
    'var _fv=a&&a.f?a.f["n"+_j]:null;if(!(_fv&&String(_fv).trim()))return!1}}'
    'return _base}'
).encode('utf-8') + MARK
repls.append((old_af, new_af, 'C 补充填空必填'))

for old, new, label in repls:
    c = b.count(old)
    expected = 2 if label.startswith('B') else 1
    assert c == expected, '[%s] 锚点数=%d 期望%d' % (label, c, expected)
    if label.startswith('B'):
        b = b.replace(old, new)
    else:
        b = b.replace(old, new, 1)
    print('  applied:', label)

after = lineend(b)
assert after[0] == before[0] and after[1] == before[1], '行尾保真失败 %s != %s' % (before, after)
assert b.count(MARK) == 2, '标记数错误 %d (A/C各1, B按钮不带标记)' % b.count(MARK)
assert b.count(b'function specEdit(sid){') == 1
assert b.count(b'onclick="specEdit(') == 2
assert b.count(b'onclick="specReview(') == 6 - 2  # 剩4处只读
open(OUT, 'wb').write(b)
print('after md5=%s size=%d lineend=%s delta=%+d' % (
    hashlib.md5(b).hexdigest(), len(b), after, len(b) - len(base)))
print('INJECT_OK')
