# -*- coding: utf-8 -*-
"""ADV 真源补隐私与免责提示：唯一锚点 #sideFoot 后插入 details 折叠块。
纯 CRLF 保真，count 断言，回退点 .adv_privacy_baseline_20261222/。不部署。
"""
import hashlib, sys

P = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html'

# 唯一锚点：sideFoot 整行（ADV 独有，CLI 无）
ANCHOR = '<div class="side-f" id="sideFoot">v1.0 · 本地存储 · FHES 顾问工作台 V5.0.14</div>'

BLOCK = (
    ANCHOR + '\r\n'
    + '<details class="side-f" id="advPrivacyNote" role="note">\r\n'
    + '<summary style="cursor:pointer;list-style:none">【系统隐私与免责提示】▾</summary>\r\n'
    + '<ol style="margin:6px 0 0;padding-left:18px;line-height:1.6">\r\n'
    + '<li>1.信息使用：本平台收集的信息仅用于为您提供个性化的生活方式分析与健康管理服务，我们遵循“最小必要”原则，未经您许可不会对外泄露。</li>\r\n'
    + '<li>2.授权承诺：为家人或他人建立档案时，您承诺已获得被管理人本人（或监护人）的充分知情与授权，由此产生的责任由您自行承担。</li>\r\n'
    + '<li>3.服务边界：本系统为生活方式赋能工具，仅用于个人生活习惯复盘与科普，不提供任何医学诊断、治疗或处方服务。</li>\r\n'
    + '<li>4.免责声明：输出内容仅作生活参考，不能替代医院检查与执业医师专业判断。身体如有不适，请及时前往正规医疗机构就诊。本平台不对因使用本系统内容而产生的任何直接或间接后果承担责任。</li>\r\n'
    + '<li>5.权利保障：您有权随时撤回同意并要求删除您的个人信息。</li>\r\n'
    + '</ol>\r\n'
    + '</details>'
)


def main():
    b = open(P, 'rb').read()
    before = hashlib.md5(b).hexdigest()
    s = b.decode('utf-8')

    assert s.count(ANCHOR) == 1, '锚点应恰好1处，实为%d' % s.count(ANCHOR)
    assert s.count('id="advPrivacyNote"') == 0, 'advPrivacyNote 已存在，避免重复注入'
    assert s.count('【系统隐私与免责提示】') == 0, 'ADV 已有新标题，避免重复'

    # 行尾基线：ADV 纯 CRLF
    assert b.count(b'\n') == b.count(b'\r\n'), 'ADV 非纯CRLF，停止'

    s2 = s.replace(ANCHOR, BLOCK, 1)
    out = s2.encode('utf-8')

    # 行尾保真：新增行全部 CRLF，no bare LF/CR
    assert out.count(b'\n') == out.count(b'\r\n'), '注入后出现裸LF'
    assert out.count(b'\r') == out.count(b'\r\n'), '注入后出现裸CR'

    out_s = out.decode('utf-8')
    assert out_s.count('id="advPrivacyNote"') == 1
    assert out_s.count('【系统隐私与免责提示】') == 1
    for kw in ['1.信息使用：','2.授权承诺：','3.服务边界：','4.免责声明：','5.权利保障：',
               '遵循“最小必要”原则','充分知情与授权',
               '本平台不对因使用本系统内容而产生的任何直接或间接后果承担责任。',
               '您有权随时撤回同意并要求删除您的个人信息。']:
        assert kw in out_s, '缺关键词[%s]' % kw

    open(P, 'wb').write(out)
    after = hashlib.md5(out).hexdigest()
    print('PASS ADV 注入 + 纯CRLF保真 + 五条断言')
    print('BEFORE', before, 'AFTER', after, 'SIZE', len(b), '->', len(out), 'delta', len(out)-len(b))

if __name__ == '__main__':
    try:
        main()
    except AssertionError as e:
        print('FAIL', e); sys.exit(1)
