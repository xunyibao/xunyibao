# -*- coding: utf-8 -*-
"""bytes 层注入：轻报告六维雷达 + 弱点提示 + 两轮差异图
基线 026e4f20 -> 输出 .cli_lite_radar.html
"""
import hashlib

SRC = '.cli_specedit.html'
OUT = '.cli_lite_radar.html'
BASE = '.lite_radar_baseline_20261221/index.html'
EXPECT_MD5 = '026e4f208b4a7acb552c87212637ab7a'

def md5(b):
    return hashlib.md5(b).hexdigest()

def lineend(b):
    crlf = b.count(b'\r\n')
    lone_lf = b.count(b'\n') - crlf
    lone_cr = b.count(b'\r') - crlf
    return crlf, lone_lf, lone_cr

b = open(SRC, 'rb').read()
assert md5(b) == EXPECT_MD5, '基线 md5 不符: %s' % md5(b)
base = open(BASE, 'rb').read()
assert md5(base) == EXPECT_MD5, '回退点 md5 不符'
before = lineend(b)

MARK = b'FHES_LITE_RADAR_V1'
assert b.count(MARK) == 0, '标记已存在，勿重复注入'

# ---------- A. 新增函数（插在 chatHomeBrief 定义前） ----------
anchor1 = b'function chatHomeBrief(){'
assert b.count(anchor1) == 1, 'anchor1 不唯一: %d' % b.count(anchor1)

fn = (
'function chGateRadarHtml(){/*FHES_LITE_RADAR_V1*/try{'
'if("function"!=typeof gateHistory||"function"!=typeof famData)return"";'
'var fm=famData(),fid=fm&&fm.id||"",hist=gateHistory(fid);'
'if(!hist||!hist.length)return\'<div class="ch-sec-t">家道六维 · 状态雷达</div>\''
'+\'<div class="ch-empty">完成家道六维评估后，这里会显示六维雷达、需要留意的维度与复测差异。</div>\';'
'var last=hist[hist.length-1],prev=hist.length>1?hist[hist.length-2]:null,'
'dims=last&&last.dims||{},pdims=prev&&prev.dims||{},'
'DD="object"==typeof GATE_DIMS&&GATE_DIMS?GATE_DIMS:'
'[{key:"shi",name:"作息节律"},{key:"qi",name:"饮食结构"},{key:"xing",name:"动静平衡"},'
'{key:"shen",name:"情绪代谢"},{key:"chang",name:"家庭协同"},{key:"kong",name:"环境共振"}],'
'n=DD.length,cx=140,cy=112,R=72,grid="",pts=[],ppt=[],labels="",i,a;'
'for(var f=25;f<=100;f+=25){var r=R*f/100,ring=[];'
'for(i=0;i<n;i++){a=-Math.PI/2+i*2*Math.PI/n;ring.push((cx+r*Math.cos(a)).toFixed(1)+","+(cy+r*Math.sin(a)).toFixed(1))}'
'grid+=\'<polygon points="\'+ring.join(" ")+\'" fill="none" stroke="#E2E8F0" stroke-width="1"/>\'}'
'for(i=0;i<n;i++){a=-Math.PI/2+i*2*Math.PI/n;'
'grid+=\'<line x1="\'+cx+\'" y1="\'+cy+\'" x2="\'+(cx+R*Math.cos(a)).toFixed(1)+\'" y2="\'+(cy+R*Math.sin(a)).toFixed(1)+\'" stroke="#E2E8F0" stroke-width="1"/>\'}'
'for(i=0;i<n;i++){a=-Math.PI/2+i*2*Math.PI/n;var k=DD[i].key,v=Math.max(0,Math.min(100,+dims[k]||0))/100;'
'pts.push((cx+R*v*Math.cos(a)).toFixed(1)+","+(cy+R*v*Math.sin(a)).toFixed(1));'
'if(prev){var pv=Math.max(0,Math.min(100,+pdims[k]||0))/100;'
'ppt.push((cx+R*pv*Math.cos(a)).toFixed(1)+","+(cy+R*pv*Math.sin(a)).toFixed(1))}'
'var lx=cx+(R+18)*Math.cos(a),ly=cy+(R+18)*Math.sin(a);'
'labels+=\'<text x="\'+lx.toFixed(1)+\'" y="\'+ly.toFixed(1)+\'" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="#64748B">\'+DD[i].name+"</text>"}'
'var svg=\'<svg viewBox="0 0 280 232" role="img" aria-label="家道六维状态雷达" style="width:100%;max-width:300px;height:auto;display:block;margin:0 auto">\''
'+grid+(prev?\'<polygon points="\'+ppt.join(" ")+\'" fill="rgba(148,163,184,0.14)" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>\':"")'
'+\'<polygon points="\'+pts.join(" ")+\'" fill="rgba(31,122,92,0.18)" stroke="#1F7A5C" stroke-width="2"/>\'+labels+"</svg>";'
'var h=\'<div class="ch-sec-t">家道六维 · 状态雷达</div>\','
'nm=function(k){for(var j=0;j<n;j++)if(DD[j].key===k)return DD[j].name;return k},weak=[];'
'if(last&&Array.isArray(last.top2)&&last.top2.length)weak=last.top2.slice(0,2);'
'if(!weak.length){var arr=DD.map(function(d){return{k:d.key,s:+dims[d.key]||0}}).sort(function(x,y){return x.s-y.s});'
'weak=arr.slice(0,2).map(function(x){return x.k})}'
'h+=\'<div class="ch-brief-sub">\'+(prev?"实线为本次、虚线为上次":"本次评估")+\'，分数越高表示该维度状态越相对稳定（0–100，非诊断）。</div>\';'
'h+=\'<div style="margin:6px 0">\'+svg+"</div>";'
'h+=\'<div class="ch-brief-body">相对需要留意：<b>\'+weak.map(nm).join("、")+"</b>。可优先从这些方面做小幅、可控的调整，逐步观察变化。</div>";'
'if(prev){var dc=(+last.total||0)-(+prev.total||0),sg=dc>0?"+":"",dt=prev.ts?new Date(prev.ts).toLocaleDateString():"上次";'
'var df=DD.map(function(d){return{n:d.name,d:(+dims[d.key]||0)-(+pdims[d.key]||0)}})'
'.sort(function(x,y){return Math.abs(y.d)-Math.abs(x.d)}).slice(0,2)'
'.map(function(x){return x.n+"（"+(x.d>0?"+":"")+x.d+"）"});'
'h+=\'<div class="ch-brief-body">与 \'+dt+" 相比：整体 "+(+prev.total||0)+" → "+(+last.total||0)+"（"+sg+dc+"）；变化较明显："+df.join("、")+"。</div>"}'
'else h+=\'<div class="ch-brief-sub">完成下一轮评估后，这里会显示与上次的变化对比。</div>\';'
'h+=\'<div class="ch-brief-note">以上为生活方式状态自查的非诊断性总结，仅供自我观察与沟通参考，不构成医疗诊断或治疗建议。</div>\';'
'return h}catch(e){return""}}'
).encode('utf-8')

insert_a = fn + b'\r\n' + anchor1
out = b.replace(anchor1, insert_a, 1)

# ---------- B. 调用点 ----------
anchor2 = '</div>\';var snapshot="暂无可读取的进度数据"'.encode('utf-8')
assert out.count(anchor2) == 1, 'anchor2 不唯一: %d' % out.count(anchor2)
repl2 = '</div>\';/*FHES_LITE_RADAR_V1*/h+=chGateRadarHtml();var snapshot="暂无可读取的进度数据"'.encode('utf-8')
out = out.replace(anchor2, repl2, 1)

# ---------- 断言 ----------
assert out.count(MARK) == 2, '标记数应为2，实际 %d' % out.count(MARK)
assert out.count(b'function chGateRadarHtml(){') == 1, '函数定义数错误'
assert out.count(b'h+=chGateRadarHtml();') == 1, '调用点数错误'

after = lineend(out)
assert after[1] == before[1] and after[2] == before[2], '裸LF/裸CR变化: %s -> %s' % (before, after)
assert after[0] == before[0] + 1, 'CRLF 应+1（新增函数换行），实际 %d->%d' % (before[0], after[0])

# 可逆：移除新增函数块与调用标记后应逐字节还原基线
restored = out.replace(repl2, anchor2, 1)
restored = restored.replace(insert_a, anchor1, 1)
assert restored == base, '可逆性失败：移除注入后与基线不等'

open(OUT, 'wb').write(out)
print('OK  md5=%s  size=%d  delta=%+d' % (md5(out), len(out), len(out)-len(b)))
print('LINEEND before CRLF=%d loneLF=%d loneCR=%d' % before)
print('LINEEND after  CRLF=%d loneLF=%d loneCR=%d' % after)
print('MARK count=%d (fn+call)' % out.count(MARK))
