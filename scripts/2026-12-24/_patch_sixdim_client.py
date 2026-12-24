# -*- coding: utf-8 -*-
"""六维本源对客描述统一改码（字节安全补丁）。
只改对客展示字符串与雷达展示名/结论标签；算法/内核常量/内部匹配数组 names/CH_SUP/免责尾句零改。
口径（主理人 12-23 拍板：对客彻底隐藏「时气形神场空」坐标名，只讲生活化指数）：
  - measured（探微六指数实测，tw.indices）-> 探微六指数名：
      身心和谐 / 活力 / 自我成长 / 生活丰盈度 / 洞察判断力 / 社会影响力
      严格按 disp[i] <-> idx[i] 对齐（TQ_INDICES 顺序），零臆造、零改分值。
  - partial（34 项定稿标签，CH_SUP 单字坐标）/ reference（家道六维）/ 补充轴标签云：
      属 X 轴本体六维坐标（GATE_DIMS 同源）-> 六项生活维度名：
      作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振
"""
import hashlib

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.sixdim_client_baseline_20261224/cli_index.html'

b = open(SRC, 'rb').read()
orig_md5 = hashlib.md5(b).hexdigest()
assert orig_md5 == '113815bc06dc6f59ed3ebe1eaa214e2b', 'BASE MD5 DRIFT ' + orig_md5
assert open(BASE, 'rb').read() == b, 'BASE FILE DRIFT'

def eol(buf):
    crlf = buf.count(b'\r\n'); lf = buf.count(b'\n'); cr = buf.count(b'\r')
    return (crlf, lf, cr, lf - crlf, cr - crlf)

EOL0 = eol(b)
s = b.decode('utf-8')

TQ_LIT = "['身心和谐','活力','自我成长','生活丰盈度','洞察判断力','社会影响力']"
GD_LIT = "['作息节律','饮食结构','动静平衡','情绪代谢','家庭协同','环境共振']"

PAIRS = [
 # 1 prepare 六维 disp：measured 用探微六指数生活化名；内部 names 保留供匹配
 ("var names=kind==='five'?['体','觉','行','社','环']:['时','气','形','神','场','空'],disp=kind==='five'?['生理机能','感官体验','能量管理','身心投射','身心平衡']:names,vals=[],missing=[],mode='none',source='',weak=[],tags=[];",
  "var names=kind==='five'?['体','觉','行','社','环']:['时','气','形','神','场','空'],disp=kind==='five'?['生理机能','感官体验','能量管理','身心投射','身心平衡']:" + TQ_LIT + ",vals=[],missing=[],mode='none',source='',weak=[],tags=[];",
  1, 'prepare 六维 disp 探微六指数生活化'),
 # 2 measured 结论 weak：用 disp[i] 而非 names[i] 单字坐标
 ('var ps=vals.map(function(v,i){return {n:names[i],v:v}}).sort(function(x,y){return x.v-y.v});weak=ps.slice(0,2).map(function(x){return x.n})',
  'var ps=vals.map(function(v,i){return {n:disp[i],v:v}}).sort(function(x,y){return x.v-y.v});weak=ps.slice(0,2).map(function(x){return x.n})',
  1, 'measured 结论 weak 生活化'),
 # 3 partial：34 项定稿标签属 X 轴本体坐标，轴名与 tags 均映射为六项生活维度名
 ("if(o.n>=3&&o.hits.length>=1){mode='partial';source='34 项部分作答（'+o.n+' 项）· 定稿标签映射';tags=o.hits;names.forEach(function(nm,i){",
  "if(o.n>=3&&o.hits.length>=1){mode='partial';source='34 项部分作答（'+o.n+' 项）· 定稿标签映射';if(kind==='six')disp=" + GD_LIT + ";tags=o.hits.map(function(t){var _i=names.indexOf(t);return _i>=0&&kind==='six'?disp[_i]:t});names.forEach(function(nm,i){",
  1, 'partial 证据轴名+tags 生活化'),
 # 4 reference 家道六维参考：轴名用六项生活维度名，避免单字坐标
 ("if(g&&g.dims){mode='reference';source='家道六维映射参考（非本体系实测）';var gk=['shi','qi','xing','shen','chang','kong'];",
  "if(g&&g.dims){mode='reference';source='家道六维映射参考（非本体系实测）';if(kind==='six')disp=" + GD_LIT + ";var gk=['shi','qi','xing','shen','chang','kong'];",
  1, 'reference 六维 disp 生活化'),
 # 5 gateNote 英文键 -> 生活维度名（家道六维参考说明）
 ("return '<div class=\"ch-brief-sub\">家道六维参考：'+Object.keys(g.dims).map(function(k){return E(k)+' '+E(g.dims[k])}).join(' / ')+'（非本体系实测，不用于完整分析）。</div>'",
  "return '<div class=\"ch-brief-sub\">家道六维参考：'+Object.keys(g.dims).map(function(k){return E(({shi:'作息节律',qi:'饮食结构',xing:'动静平衡',shen:'情绪代谢',chang:'家庭协同',kong:'环境共振'})[k]||k)+' '+E(g.dims[k])}).join(' / ')+'（非本体系实测，不用于完整分析）。</div>'",
  1, 'gateNote 英文键生活化'),
 # 6 补充轴标题去坐标名（X 轴本体坐标 -> 六项生活维度名，与标签云一致）
 ('<div class="ch-sec-t">本源补充轴 · 六维（时 / 气 / 形 / 神 / 场 / 空）</div>',
  '<div class="ch-sec-t">本源补充轴 · 六维（作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振）</div>',
  1, '本源补充轴标题去坐标名'),
 # 7 补充轴标签云 sups 单字坐标 -> 六项生活维度名（与 GATE_DIMS 同源）
 ("sups.map(function(x){return'<span class=\"ch-tag ch-tag-sup\">'+chEsc(x)+\"</span>\"})",
  "sups.map(function(x){return'<span class=\"ch-tag ch-tag-sup\">'+chEsc(({时:'作息节律',气:'饮食结构',形:'动静平衡',神:'情绪代谢',场:'家庭协同',空:'环境共振'})[x]||x)+\"</span>\"})",
  1, '补充轴标签云生活化'),
 # 8 结果一览 家道六维 sub 去坐标名
 ('rows.push({n:"家道六维",t:g.total,sub:"时气形神场空",color:"#7C3AED"})',
  'rows.push({n:"家道六维",t:g.total,sub:"六项生活维度",color:"#7C3AED"})',
  1, '四模块结果一览 sub 去坐标名'),
]

for old, new, cnt, tag in PAIRS:
    c = s.count(old)
    assert c == cnt, 'COUNT MISMATCH [%s] expect %d got %d : %s' % (tag, cnt, c, old[:90])
    assert old != new, 'NO-OP ' + tag
    s = s.replace(old, new)

# 算法/内核/内部映射/免责零改断言
DISC = '仅为生活方式自我观察参考，不构成医学或心理诊断。'
assert s.count(DISC) == 73, 'DISCLAIMER DRIFT %d' % s.count(DISC)
for tok in ["['时','气','形','神','场','空']", 'CH_SUP={shi:"时",qi:"气",xing:"形",shen:"神",chang:"场",kong:"空"}',
            'TQ_INDICES=[{key:"harmony",name:"身心和谐"', 'GATE_DIMS=[{key:"shi",name:"作息节律"',
            'function prepare(kind){', 'function report(kind){', 'function hits34(kind){',
            'radar(d.vals,d.disp,d.missing,']:
    assert tok in s, 'CORE DRIFT ' + tok

# 对客坐标名零残留断言
for resid in ['时气形神场空', '时 / 气 / 形 / 神 / 场 / 空',
              '本源补充轴 · 六维（时 / 气 / 形 / 神 / 场 / 空）',
              'sub:"时气形神场空"']:
    assert s.count(resid) == 0, 'RESIDUAL ' + resid + ' x%d' % s.count(resid)

out = s.encode('utf-8')
assert eol(out) == EOL0, 'EOL DRIFT %s -> %s' % (EOL0, eol(out))
open(SRC, 'wb').write(out)
print('PATCHED', SRC)
print('MD5', orig_md5, '->', hashlib.md5(out).hexdigest(), 'BYTES', len(b), '->', len(out), '(+%d)' % (len(out)-len(b)))
print('EOL', EOL0, 'ZERO DRIFT')
print('PAIRS', len(PAIRS), 'DISCLAIMER', s.count(DISC))
