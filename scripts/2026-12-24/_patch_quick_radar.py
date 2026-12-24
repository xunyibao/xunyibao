# -*- coding: utf-8 -*-
"""四份快速报告：雷达图实测分/满分刻度 + 总分 + 未测完 + 短板提升/深入核查引导。
字节安全：单次 read-bytes -> 精确 replace -> write-bytes；新增片段压单行，行尾零漂移。"""
import hashlib, json, re

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.quickradar_baseline_20261224/cli_index.html"
raw = open(BASE, "rb").read()
s = raw.decode("utf-8")
base_md5 = hashlib.md5(raw).hexdigest()[:8]
assert base_md5 == "11c397b4", "基线指纹异常 " + base_md5

spec = {"patches": []}
def rep(name, old, new):
    global s
    c = s.count(old)
    assert c == 1, "%s 锚点计数异常 %d" % (name, c)
    assert new.count("\r\n") == old.count("\r\n"), "%s CRLF 行尾漂移" % name
    stripped = new.replace("\r\n", "")
    assert "\n" not in stripped and "\r" not in stripped, "%s 含裸换行" % name
    s = s.replace(old, new, 1)
    spec["patches"].append({"name": name, "old": old, "new": new})

# ============ 改动1：五层/六维共用 radar() —— 轴标签下加「实测分/100」，满分刻度100 ============
old1 = """labels+='<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="'+(missing[i]?'#B6C4BE':'#64748B')+'">'+E(names[i])+(missing[i]?' · 待补':'')+'</text>';"""
new1 = """var _sv=partial?(missing[i]?'待补/100':'有证据'):(missing[i]?'未测/100':(Math.max(0,Math.min(100,Number(vals[i])||0))+'/100'));labels+='<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="'+(missing[i]?'#B6C4BE':'#64748B')+'">'+E(names[i])+(missing[i]?' · 待补':'')+'<tspan x="'+lx.toFixed(1)+'" dy="13" font-size="10" font-weight="700" fill="'+(missing[i]?'#B6C4BE':(partial?'#94A3B8':'#0A5D55'))+'">'+_sv+'</tspan></text>';"""
rep("radar_axis_score", old1, new1)

# 五层/六维共用 radar() SVG：最外环顶部加满分刻度「100」
old1b = """return '<svg viewBox="0 0 280 232" role="img" aria-label="证据雷达" style="width:100%;max-width:300px;height:auto;display:block;margin:0 auto">'+grid+'<polygon points="'+pts.join(' ')+'" fill="'+(partial?'rgba(148,163,184,0.12)':'rgba(31,122,92,0.18)')+'" stroke="'+(partial?'#94A3B8':'#1F7A5C')+'" stroke-width="2"/>'+labels+'</svg>';"""
new1b = """return '<svg viewBox="0 0 280 232" role="img" aria-label="证据雷达" style="width:100%;max-width:300px;height:auto;display:block;margin:0 auto">'+grid+'<text x="'+(cx+4)+'" y="'+(cy-R+2)+'" font-size="9" fill="#94A3B8">100</text>'+'<polygon points="'+pts.join(' ')+'" fill="'+(partial?'rgba(148,163,184,0.12)':'rgba(31,122,92,0.18)')+'" stroke="'+(partial?'#94A3B8':'#1F7A5C')+'" stroke-width="2"/>'+labels+'</svg>';"""
rep("radar_full_mark", old1b, new1b)

# ============ 改动2：新增总分条 + 未测完/短板/深入核查 只读辅助函数 ============
old2 = """  function report(kind){"""
new2 = (
    "  window.chQuickScoreBar=function(items){"
      "var done=items.filter(function(x){return x.score!=null}),sum=0;"
      "done.forEach(function(x){sum+=Math.max(0,Math.min(100,Math.round(Number(x.score)||0)))});"
      "var full=items.length*100,avg=done.length?Math.round(sum/done.length):0;"
      "return '<div class=\"ch-brief-body\" style=\"margin:4px 0 6px\"><b>总分</b>：实测合计 '+sum+' / 满分 '+full+' · 均分 '+avg+' / 100（共 '+items.length+' 项，每项满分 100；已测 '+done.length+' 项）</div>';"
    "};"
    "window.chQuickMoreHtml=function(cfg){"
      "var h='<div class=\"ch-brief-sub\" style=\"margin-top:6px\"><b>还有哪些没测完</b>：'+cfg.undone+'</div>';"
      "if(cfg.improve)h+='<div class=\"ch-brief-sub\" style=\"margin-top:4px\"><b>短板如何提升</b>：'+cfg.improve+'</div>';"
      "if(cfg.deeper)h+='<div class=\"ch-brief-sub\" style=\"margin-top:4px\"><b>更精确的结论</b>：'+cfg.deeper+'</div>';"
      "return h;"
    "};"
    "  function report(kind){"
)
rep("helper_score_more", old2, new2)

# ============ 改动3：五层/六维 measured 态雷达图前加总分条 ============
old3 = """if(d.mode==='measured'){\r\n      h+='<div style="margin:6px 0">'+radar(d.vals,d.disp,d.missing,false)+'</div>';"""
new3 = """if(d.mode==='measured'){h+=chQuickScoreBar(d.vals.map(function(v,i){return{name:d.disp[i],score:v}}));\r\n      h+='<div style="margin:6px 0">'+radar(d.vals,d.disp,d.missing,false)+'</div>';"""
rep("report_scorebar", old3, new3)

# ============ 改动4：五层/六维 尾部按模式追加「未测完/短板/深入核查」 ============
old4 = """if(d.mode==='measured'){var _lim='five'===kind?50:70;h+=weakBridgeHtml(kind,d.vals.map(function(v,i){return{name:d.disp[i],score:v}}).filter(function(x){return x.score<_lim}));}h+=links(kind);return h;"""
new4 = (
    "if(d.mode==='measured'){var _lim='five'===kind?50:70;"
      "h+=weakBridgeHtml(kind,d.vals.map(function(v,i){return{name:d.disp[i],score:v}}).filter(function(x){return x.score<_lim}));"
      "h+=chQuickMoreHtml({"
        "undone:'本快速报告的 '+d.vals.length+' 项已全部测得（来自'+E(d.source)+'）；要给出更精确的结论，可继续完成 34 项前置调查与对应完整报告。',"
        "improve:'上方已按相对需要留意的维度给出小动作、可配合练习与可选配套，由顾问结合你的情况确认。',"
        "deeper:(kind==='five'?'建议完成六根体感 18 题与探微测评':'建议完成探微测评')+'，并按需进入问道专项或咨询顾问；当前仅为生活方式自我观察参考，非诊断。'"
      "});"
    "}else if(d.mode==='partial'){"
      "h+=chQuickMoreHtml({"
        "undone:'尚未测得：'+d.disp.filter(function(_,i){return d.missing[i]}).map(E).join('、')+'（灰轴待补，图上填充仅表示有证据、不代表分值）。',"
        "improve:'先补齐上述待补维度，再看完整分析；已观察到的维度可先从一件小事开始调整。',"
        "deeper:'完成六根体感 / 探微测评后可获得实测分数与更精确的结论；当前非诊断。'"
      "});"
    "}else if(d.mode==='reference'){"
      "h+=chQuickMoreHtml({"
        "undone:'本体系的实测尚未完成，当前仅按家道六维维度名作参考映射，不用于完整分析。',"
        "improve:'先完成本体系实测，再依据真实分数看短板与提升建议。',"
        "deeper:'完成六根体感 / 探微测评后可获得实测雷达与更精确的结论；当前非诊断。'"
      "});"
    "}else{"
      "h+=chQuickMoreHtml({"
        "undone:'五项/六项测评均尚未完成，因此暂无总分与实测分。',"
        "improve:'点击下方入口完成任一测评后，即可看到各项实测分、总分与短板提升建议。',"
        "deeper:'当前不出图、不推断、不补值；非诊断。'"
      "});"
    "}"
    "h+=links(kind);return h;"
)
rep("report_more", old4, new4)

# ============ 改动5：十维 reportTen() —— 总分条 + 满分刻度说明 + 未测完/深入核查 ============
old5 = """h+='<div style="margin:6px 0">'+(typeof rptRadar==='function'?rptRadar(rows,'#8B5CF6','十维生命状态'):'')+'</div>';"""
new5 = (
    "h+=chQuickScoreBar(rows.map(function(r){return{name:r.dim,score:r.noData?null:r.score}}));"
    "h+='<div class=\"ch-brief-sub\" style=\"margin:2px 0\">每项满分 100 分；图上标注客户实测分，「—」为未作答项，不猜、不补。</div>';"
    "h+='<div style=\"margin:6px 0\">'+(typeof rptRadar==='function'?rptRadar(rows,'#8B5CF6','十维生命状态'):'')+'</div>';"
)
rep("ten_scorebar", old5, new5)

old5b = """+weakBridgeHtml('ten',low.map(function(r){return{name:r.dim,score:r.score}}));}else h+='<div class="ch-empty">完成 36 题探微初查"""
new5b = (
    "+weakBridgeHtml('ten',low.map(function(r){return{name:r.dim,score:r.score}}))"
    "+chQuickMoreHtml({"
      "undone:(rows.filter(function(r){return r.noData}).length?('尚未测完：'+rows.filter(function(r){return r.noData}).map(function(r){return E(r.dim)}).join('、')+'（未作答项不猜、不补）。'):'十项已全部测得。')+' 要给出更精确的结论，可继续完成 34 项前置调查与对应完整报告。',"
      "improve:'上方已按相对需要留意的维度给出小动作、可配合练习与可选配套，由顾问结合你的情况确认。',"
      "deeper:'建议完成 36 题探微初查并按需进入问道专项或咨询顾问；当前仅为生活方式自我观察参考，非诊断。'"
    "});"
    "}else h+='<div class=\"ch-empty\">完成 36 题探微初查"
)
rep("ten_more", old5b, new5b)

# ============ 改动6：家道六维 chGateRadarHtml() —— 轴标签加实测分/100 + 满分刻度 ============
old6a = """labels+='<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="#64748B">'+DD[i].name+"</text>"}"""
new6a = """var _gv=(null==dims[k]||dims[k]==='')?'未测/100':(Math.max(0,Math.min(100,+dims[k]||0))+'/100');labels+='<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="#64748B">'+DD[i].name+'<tspan x="'+lx.toFixed(1)+'" dy="13" font-size="10" font-weight="700" fill="#0A5D55">'+_gv+'</tspan></text>'}"""
rep("gate_axis_score", old6a, new6a)

old6b = """var svg='<svg viewBox="0 0 280 232" role="img" aria-label="家道六维状态雷达" style="width:100%;max-width:300px;height:auto;display:block;margin:0 auto">'+grid+(prev?'<polygon points="'+ppt.join(" ")+'" fill="rgba(148,163,184,0.14)" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>':"")"""
new6b = """var svg='<svg viewBox="0 0 280 232" role="img" aria-label="家道六维状态雷达" style="width:100%;max-width:300px;height:auto;display:block;margin:0 auto">'+grid+'<text x="'+(cx+4)+'" y="'+(cy-R+2)+'" font-size="9" fill="#94A3B8">100</text>'+(prev?'<polygon points="'+ppt.join(" ")+'" fill="rgba(148,163,184,0.14)" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>':"")"""
rep("gate_full_mark", old6b, new6b)

# ============ 改动7：家道六维 —— 总分条 + 未测完 + 短板提升(GATE_TO_PRACTICE) + 深入核查 ============
old7 = """h+='<div style="margin:6px 0">'+svg+"</div>";"""
new7 = (
    "var _items=DD.map(function(d){return{name:d.name,score:(null==dims[d.key]||dims[d.key]==='')?null:Math.max(0,Math.min(100,+dims[d.key]||0))}});"
    "h+=chQuickScoreBar(_items);"
    "h+='<div class=\"ch-brief-sub\" style=\"margin:2px 0\">每项满分 100 分；图上标注本次实测分（虚线为上次）。</div>';"
    "h+='<div style=\"margin:6px 0\">'+svg+\"</div>\";"
)
rep("gate_scorebar", old7, new7)

old7b = """h+='<div class="ch-brief-note">以上为生活方式状态自查的非诊断性总结，仅供自我观察与沟通参考，不构成医疗诊断或治疗建议。</div>';return h}catch(e){return""}}"""
new7b = (
    "var _und=_items.filter(function(x){return x.score==null});"
    "var _gp=(typeof GATE_TO_PRACTICE==='object'&&GATE_TO_PRACTICE)?GATE_TO_PRACTICE:{};"
    "var _gd={shi:'锁定作息节律最需留意的家庭成员做探微，或咨询顾问',qi:'锁定饮食结构最不规律的成员做探微，或咨询顾问',xing:'锁定久坐最多的成员做探微，或咨询顾问',shen:'户主做探微，必要时进入问道或咨询顾问',kong:'先做环境整理清单，再按需深入测评',chang:'建议顾问介入，结合家庭会议做整体梳理'};"
    "var _wk=weak.map(function(k){return DD.filter(function(d){return d.key===k})[0]||null}).filter(Boolean);"
    "var _imp=_wk.map(function(d){return d.name+'：'+(_gp[d.key]||'可先从一件小事开始小幅调整')}).join('；');"
    "var _dep=_wk.map(function(d){return _gd[d.key]||'按需进入探微或咨询顾问'}).join('；');"
    "h+=chQuickMoreHtml({"
      "undone:(_und.length?('尚未测得：'+_und.map(function(x){return E(x.name)}).join('、')+'。'):'家道六维 6 项已全部测得。')+' 如需家庭作为整体的六项能力画像，可开通「家庭主理人」并完成家庭六 6 卷 116 题专项自查。',"
      "improve:_imp?(_imp+'（由顾问结合你的情况确认）'):'各项均在观察区间，保持当前节奏即可。',"
      "deeper:(_dep?_dep+'；':'')+'要给出更精确的结论，可继续完成 34 项前置调查与对应完整报告；当前仅为生活方式自我观察参考，非诊断。'"
    "});"
    "h+='<div class=\"ch-brief-note\">以上为生活方式状态自查的非诊断性总结，仅供自我观察与沟通参考，不构成医疗诊断或治疗建议。</div>';return h}catch(e){return\"\"}}"
)
rep("gate_more", old7b, new7b)

# ============ 红线词/体系词/价格 零增 ============
BAD = ["时气形神场空", "三魂七魄", "疗效", "治愈", "处方", "治疗", "好转", "排毒", "瞑眩", "作息规律", "¥", "￥"]
s_dec = s.decode("utf-8") if isinstance(s, bytes) else s
base_dec = raw.decode("utf-8")
for b in BAD:
    d = s_dec.count(b) - base_dec.count(b)
    assert d <= 0, "禁用词/价格增量异常 %s +%d" % (b, d)

out = s_dec.encode("utf-8")
open(CLI, "wb").write(out)
json.dump(spec, open("_patch_quick_radar_spec.json", "w", encoding="utf-8"), ensure_ascii=False)
c = s_dec.count("\r\n"); l = s_dec.count("\n"); cr = s_dec.count("\r")
print("PATCH OK", base_md5, "->", hashlib.md5(out).hexdigest()[:8], len(out), "DELTA", len(out) - len(raw))
print("CRLF=%d bareLF=%d bareCR=%d DISC=%d" % (c, l - c, cr - c, s_dec.count("仅为生活方式自我观察参考，不构成医学或心理诊断。")))
