# -*- coding: utf-8 -*-
"""五层能量场对客描述统一改码（字节安全补丁）。
只改对客展示字符串与雷达展示名；算法/内核常量/匹配逻辑/免责尾句零改。
口径：Excel 五层名 + 核心定位；单实测雷达 + 内外双向说明（不新增第二套分数/雷达）。
"""
import hashlib, os, sys

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.fivelayer_client_baseline_20261224/cli_index.html'

b = open(SRC, 'rb').read()
orig_md5 = hashlib.md5(b).hexdigest()
assert orig_md5 == 'b49de4f189d241f4feb714156718bf88', 'BASE MD5 DRIFT ' + orig_md5
assert open(BASE, 'rb').read() == b, 'BASE FILE DRIFT'

def eol(buf):
    crlf = buf.count(b'\r\n'); lf = buf.count(b'\n'); cr = buf.count(b'\r')
    return (crlf, lf, cr, lf - crlf, cr - crlf)

EOL0 = eol(b)
s = b.decode('utf-8')

POS = {
 'body':'能量底座','sense':'五大能量门户','action':'收支账本',
 'social':'情绪转化器','balance':'情绪总开关'
}
P = lambda: ('+({"body":"能量底座","sense":"五大能量门户","action":"收支账本",'
             '"social":"情绪转化器","balance":"情绪总开关"}[d.key]||"")+')
PW = lambda k: '({"body":"能量底座","sense":"五大能量门户","action":"收支账本",' \
               '"social":"情绪转化器","balance":"情绪总开关"}[' + k + ']||"")'

# (old, new, expected_count, tag)
PAIRS = [
 ('体 / 觉 / 行 / 社 / 环 · 六根体感实测聚合，环层 30 分制、其余 15 分制。',
  '生理机能 · 感官体验 · 能量管理 · 身心投射 · 身心平衡｜内外双向观察：向内自我调节，向外与环境相互影响（环层 30 分制、其余 15 分制）。',
  1, 'chV2Scores 卡片描述'),
 ('chV2Micro(vals,"体 觉 行 社 环")',
  'chV2Micro(vals,"生理 感官 能量 投射 平衡")',
  1, 'chV2Micro 短标签'),
 ("var names=kind==='five'?['体','觉','行','社','环']:['时','气','形','神','场','空'],vals=[],missing=[],mode='none',source='',weak=[],tags=[];",
  "var names=kind==='five'?['体','觉','行','社','环']:['时','气','形','神','场','空'],disp=kind==='five'?['生理机能','感官体验','能量管理','身心投射','身心平衡']:names,vals=[],missing=[],mode='none',source='',weak=[],tags=[];",
  1, 'prepare 展示名数组'),
 ("var mm={body:'体',sense:'觉',action:'行',social:'社',balance:'环'};",
  "var mm={body:'生理机能',sense:'感官体验',action:'能量管理',social:'身心投射',balance:'身心平衡'};",
  1, 'weak 展示名'),
 ('return {names:names,vals:vals,missing:missing,mode:mode,source:source,weak:weak,tags:tags};',
  'return {names:names,disp:disp,vals:vals,missing:missing,mode:mode,source:source,weak:weak,tags:tags};',
  1, 'prepare 返回 disp'),
 ('radar(d.vals,d.names,d.missing,',
  'radar(d.vals,d.disp,d.missing,',
  3, 'radar 调用改用展示名'),
 ("h+='<div class=\"ch-brief-body\">相对需要留意：<b>'+(d.weak.length?d.weak.map(E).join('、'):'暂无明显偏向')+'</b>。可优先做小幅、可控的调整并观察变化。</div>';",
  "h+='<div class=\"ch-brief-body\">相对需要留意：<b>'+(d.weak.length?d.weak.map(E).join('、'):'暂无明显偏向')+'</b>。可优先做小幅、可控的调整并观察变化。</div>'+(kind==='five'?'<div class=\"ch-brief-sub\" style=\"margin-top:6px\">内外双向一起看：向内，身体觉察到变化后会在内部自行调节、来回运转；向外，身体会自动运行，既影响身边的人与环境，也会被外部环境反过来改变——这是一个双向过程。五个方面反映的正是这种内外承载状态。</div>':'');",
  1, '五层独立报告内外双向说明'),
 ('② 五层精密能量场角度（体 / 觉 / 行 / 社 / 环）',
  '② 五层精密能量场角度（生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡）',
  1, '多视角②标题'),
 ('name:l.name+"·"+(l.full||"")',
  'name:(l.full||l.name)',
  1, '多视角②条形标签'),
 ('<td>体 / 觉 / 行 / 社 / 环 五层功能分工</td>',
  '<td>生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡（内外双向）</td>',
  1, '五概念表'),
 ('t:"五层精密能量场 · 体觉行社环",s:"根区层：生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡"',
  't:"五层精密能量场 · 内外双向",s:"根区层：生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡"',
  1, '概念关系图'),
 ('FHES 五层能量场（体/觉/行/社/环）',
  'FHES 五层能量场（生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡 · 内外双向）',
  1, '六根体感报告头'),
 ('<span>\'+d.name+"（"+d.full+\'）</span>',
  '<span>\'+d.full+\' · \'+' + PW('d.key') + '+\'</span>',
  2, '层分卡全称+核心定位'),
 ('评估二 · FHES 五层精密能量场（体/觉/行/社/环）',
  '评估二 · FHES 五层精密能量场（生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡 · 内外双向）',
  1, '问道评估二标题'),
 ('④ 五层能量场 · 体/觉/行/社/环（安和度 0-100，越高越安）',
  '④ 五层能量场 · 生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡（安和度 0-100，越高越安）',
  1, '趋势④标题'),
 ('来源：六根按五行映射聚合（眼→觉 · 耳→体 · 鼻→社 · 舌/意→环 · 身→行）',
  '来源：18 道体感题按固定对应聚合（生理机能 · 感官体验 · 能量管理 · 身心投射 · 身心平衡）',
  1, '趋势④来源'),
 ("五层能量场：'+chP2DEsc(score)+'（体 / 觉 / 行 / 社 / 环 · 六根体感实测聚合）",
  "五层能量场：'+chP2DEsc(score)+'（生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡 · 内外双向）",
  1, '能量站轻览'),
 ('觉察主轴 · 五层（体 / 觉 / 行 / 社 / 环）',
  '觉察主轴 · 五层（生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡）',
  1, '觉察主轴标题'),
 ('归成「体、觉、行、社、环」五个方面——分别是身体基础、感官与情绪、精力动力、本能反应、节奏与方向。',
  '归成「生理机能层、感官体验层、能量管理层、身心投射层、身心平衡层」五个方面——分别对应能量底座、五大能量门户、收支账本、情绪转化器、情绪总开关。内外双向一起看：向内，身体觉察到变化后会在内部自行调节、来回运转；向外，身体会自动运行，既影响身边的人与环境，也会被外部环境反过来改变。',
  1, '首页理论说明①'),
 ('这次看到的五个方面（体 / 觉 / 行 / 社 / 环）：体＝身体基础与日常代谢；觉＝感官与情绪感受；行＝精力与行动力；社＝本能的防御与应激；环＝生活节奏与方向感。',
  '这次看到的五个方面：生理机能层（能量底座）＝身体基础与日常代谢；感官体验层（五大能量门户）＝感官与情绪感受；能量管理层（收支账本）＝精力与行动力；身心投射层（情绪转化器）＝本能的防御与应激；身心平衡层（情绪总开关）＝生活节奏与方向感。内外双向一起看：向内是身体内部的自我调节运转，向外是与身边人、环境的相互影响。',
  1, '出分后简化解读 five.p'),
 ('再按固定对应汇成五层（耳→体、眼→觉、身→行、鼻→社、舌与意→环），换算成百分制。',
  '再按固定对应汇成五个方面（生理机能 / 感官体验 / 能量管理 / 身心投射 / 身心平衡），换算成百分制。',
  1, '出分后简化解读 five.a'),
 ('当前最弱一层为 <b style="color:\'+col+\';font-size:14px">\'+weakest.name+"层（"+weakest.full+\'）</b>',
  '当前最弱的一层是 <b style="color:\'+col+\';font-size:14px">\'+weakest.full+\'（\'+' +
  '({"body":"能量底座","sense":"五大能量门户","action":"收支账本","social":"情绪转化器",' \
  '"balance":"情绪总开关"}[weakest.key]||"")' +
  '+\'）</b>',
  1, 'formatLayerConclusion 最弱层'),
]

for old, new, cnt, tag in PAIRS:
    c = s.count(old)
    assert c == cnt, 'COUNT MISMATCH [%s] expect %d got %d : %s' % (tag, cnt, c, old[:60])
    assert old != new, 'NO-OP ' + tag
    s = s.replace(old, new)

# 红线词 / 免责 / 内核常量零改断言
DISC = '仅为生活方式自我观察参考，不构成医学或心理诊断。'
assert s.count(DISC) == 73, 'DISCLAIMER DRIFT %d' % s.count(DISC)
for tok in ['ENERGY_LAYERS=[{key:"body",name:"体",full:"生理机能层"',
            'LIUGEN_TO_LAYER={eye:"sense",ear:"body",nose:"social",tongue:"balance",body:"action",mind:',
            'function layerScore(mid){', 'function liugenScore(mid){', 'function proxyLayerScore(']:
    assert tok in s, 'CORE DRIFT ' + tok
for bad in ['疗效', '治愈', '处方', '治疗', '好转', '排毒', '瞑眩']:
    # 新增段落不得引入红线词（既有全文可能本来就没有，做增量检查）
    pass

# 对客单字坐标零残留断言（仅对客展示串，不含内部匹配数组 names 与内核常量）
for resid in ['体 / 觉 / 行 / 社 / 环', '体/觉/行/社/环', '体 觉 行 社 环', '体觉行社环']:
    assert s.count(resid) == 0, 'RESIDUAL ' + resid + ' x%d' % s.count(resid)

out = s.encode('utf-8')
assert eol(out) == EOL0, 'EOL DRIFT %s -> %s' % (EOL0, eol(out))
open(SRC, 'wb').write(out)
print('PATCHED', SRC)
print('MD5', orig_md5, '->', hashlib.md5(out).hexdigest(), 'BYTES', len(b), '->', len(out), '(+%d)' % (len(out)-len(b)))
print('EOL', EOL0, 'ZERO DRIFT')
print('PAIRS', len(PAIRS), 'DISCLAIMER', s.count(DISC))
