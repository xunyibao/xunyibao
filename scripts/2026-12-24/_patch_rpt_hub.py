# -*- coding: utf-8 -*-
"""报告中心重构为「全部子报告/总报告模块化汇总地」：
1) 新增 CH_RPT_HUB 模块化目录（28卡，覆盖主理人列举14类+侧边栏4卡+既有9tab）
2) 报告中心首屏改为模块化卡片网格（简明不长篇），点卡片进真实入口/详情
3) 侧边栏五层/六维/十维/家能量卡汇聚到报告中心并高亮定位对应模块
字节安全：单次 read-bytes -> 精确 replace -> write-bytes；新增片段单行，行尾零漂移。"""
import hashlib, json

CLI = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
BASE = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.rpt_hub_baseline_20261224/cli_index.html"
raw = open(BASE, "rb").read()
s = raw.decode("utf-8")
base_md5 = hashlib.md5(raw).hexdigest()[:8]
assert base_md5 == "551fbbd8", "基线指纹异常 " + base_md5
spec = {"patches": []}
def rep(name, old, new):
    global s
    c = s.count(old)
    assert c == 1, "%s 锚点计数异常 %d" % (name, c)
    assert new.count("\r\n") == old.count("\r\n"), "%s CRLF 行尾漂移" % name
    st = new.replace("\r\n", "")
    assert "\n" not in st and "\r" not in st, "%s 含裸换行" % name
    s = s.replace(old, new, 1)
    spec["patches"].append({"name": name, "old": old, "new": new})

# ============ 改动1：CSS 追加模块化目录样式（单行，接在 chP2ACss 尾行后）============
old1 = """.chRptFoot button{border:1px solid #1c6b4c;background:transparent;color:#1c6b4c;border-radius:9px;padding:7px 13px;cursor:pointer;font-size:13px}\r\n</style>"""
new1 = (""".chRptFoot button{border:1px solid #1c6b4c;background:transparent;color:#1c6b4c;border-radius:9px;padding:7px 13px;cursor:pointer;font-size:13px}"""
        """.chRptHubG{margin:0 0 14px}.chRptHubT{font-size:13px;font-weight:600;color:#0A5D55;margin:0 0 7px;padding-left:8px;border-left:3px solid #1c6b4c}"""
        """.chRptMods{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px}"""
        """.chRptMod{border:1px solid #d5e3d9;background:#f7faf7;border-radius:9px;padding:9px 11px;cursor:pointer}"""
        """.chRptMod:hover{border-color:#1c6b4c}.chRptMod.on{border-color:#1c6b4c;background:#eaf6f1}"""
        """.chRptModH{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:13px;color:#1e293b;font-weight:600}"""
        """.chRptModSt{font-size:11px;border-radius:6px;padding:1px 6px;font-weight:400;white-space:nowrap}"""
        """.chRptModSt.done{background:#e3f5ec;color:#1c6b4c}.chRptModSt.todo{background:#eef2f5;color:#64748b}.chRptModSt.role{background:#fff2e0;color:#b45309}"""
        """.chRptModD{font-size:11px;color:#7a8f82;margin-top:4px;line-height:1.5}.chRptBody{margin-top:12px}\r\n</style>""")
rep("hub_css", old1, new1)

# ============ 改动2：新增模块化目录常量/渲染/调度 + 改造 chRptReportsHtml ============
# 模块定义：[key, 分组index, 名称, 一句定位, 类型(quick/tab/quiz/advisor), 参数, 状态键]
MODULES = [
    ["liugen18","0","探微初查 · 18 项轴数据","六根体感自查，聚合五层能量场","quiz","startQuiz('liugen')","liugen"],
    ["tanwei36","0","探微初查 · 36 项轴数据","探微六指数与十维生命状态基准","quiz","startQuiz('tanwei')","tanwei"],
    ["fiveLayer","0","五层能量场","生理机能等五层内外双向实测雷达","quick","chFiveReportHtml()","five"],
    ["sixRoot","0","六维本源","身心和谐等六维实测雷达","quick","chSixReportHtml()","six"],
    ["tenDim","0","十维生命状态","意识清晰等十项生命状态","quick","chTenDimReportHtml()","ten"],
    ["awareness","0","身心觉察","身体紧绷点与情绪信号记录","quiz","goKuaiCha()","aware"],
    ["personalRpt","0","个人自测报告","个人评估汇总与正式报告","tab","personal","personal"],
    ["gate","1","家庭地基","家道六维 27 题入门自测，看家庭日常基本面","quiz","chFamGo('gate')","gate"],
    ["familyWeekly","1","家能量周自查","25 题，每周全家共填","quiz","twSubSet(2)","weekly"],
    ["familyField","1","家庭能量场","家庭聚合视图与两级阶梯引导","quick","chFamFieldHtml()","famfield"],
    ["homeSix","1","家宅六（家庭六）","家庭六 S37–S42 专项自查","quiz","chRptHubSixPick('家庭六')","homesix"],
    ["familyRpt","1","家庭报告","家庭整体报告，需家人知情确认","tab","family","family"],
    ["meeting","1","家庭会议陪跑","家庭共识与会议升级陪伴","panel","meeting","none"],
    ["wendao","2","问道","57 题练习与调整","quiz","startQuiz('wendao')","wendao"],
    ["wdRetest","2","问道深度复评","57 题复评，更新六指数基准","quiz","wdSubSet(1)","none"],
    ["renzhai","2","人宅自查","人宅环境自查","quiz","openDwellingCheck()","renzhai"],
    ["weiyisheng","2","微壹生","日新长期陪伴与周期回顾","quiz","startQuiz('weiyisheng')","weiyisheng"],
    ["quad","2","四象人生","四象人生报告","tab","quad","none"],
    ["personalSix","3","微壹生个人六（个人六）","个人六 S49–S54 六维五段指数","quiz","switchStageTab(2)","none"],
    ["careerSix","3","事业六","事业六 S43–S48 专项自查","quiz","chRptHubSixPick('事业六')","careersix"],
    ["startup","3","创业自查","创业深度题库自查","quiz","startBSheet('solo_deep','B01',{deep:true})","none"],
    ["ownerCheck","3","家庭主理人自查","开通家庭主理人角色引导","quiz","openRoleIntentQuiz()","none"],
    ["advisorCheck","3","顾问自查","属顾问端审核与自查，客户端只读说明","advisor","audit","advisor"],
    ["consultant","4","顾问报告","顾问完整解读与建议","tab","consultant","none"],
    ["annual","4","年度报告","年度状态回顾","tab","annual","none"],
    ["elder","4","长辈周报","长辈安康周报","tab","elder","none"],
    ["spec34","4","34 项综合","34 项前置/后置对照报告","tab","spec34","none"],
    ["client","4","客户评定","客户评定表","tab","client","none"],
    ["anomaly","4","异常反馈","异常上报与跟进","tab","anomaly","none"],
]
GROUPS = ["个人测评轴", "家庭与地基", "问道与深度", "专项与角色", "综合与总报告"]
hub_js = (
    "var CH_RPT_HUB_GROUPS=" + json.dumps(GROUPS, ensure_ascii=False, separators=(",", ":")) + ";"
    "var CH_RPT_HUB=" + json.dumps(MODULES, ensure_ascii=False, separators=(",", ":")) + ";"
    "function chRptHubStat(k){var r={done:'已实测',todo:'待测评',role:'需开通',advisor:'顾问端',none:'记录'},v='',f='';"
      "try{"
        "if('five'===k){f=layerScore('me');v=f&&f.scores?'done':'todo'}"
        "else if('six'===k){f=memberTanwei('me');v=f&&f.indices&&f.indices.length?'done':'todo'}"
        "else if('ten'===k){f=hunpoOf('me');v=f&&f.vals?'done':'todo'}"
        "else if('liugen'===k){v='function'==typeof memberLiugen&&memberLiugen('me')?'done':'todo'}"
        "else if('tanwei'===k){v='function'==typeof tanweiCheckDone&&tanweiCheckDone('me')?'done':'todo'}"
        "else if('gate'===k){f=(typeof famData==='function'&&famData())||null;v=f&&'function'==typeof gateHistory&&gateHistory(f.id||'').length?'done':'todo'}"
        "else if('weekly'===k){v='function'==typeof weeklyHistory&&weeklyHistory().length?'done':'todo'}"
        "else if('famfield'===k){f=(typeof famData==='function'&&famData())||null;v=f&&'function'==typeof famIndexDetail&&null!=famIndexDetail(f).idx?'done':'todo'}"
        "else if('aware'===k){v='function'==typeof evalEbBodyRecords&&evalEbBodyRecords().length?'done':'todo'}"
        "else if('personal'===k){v='function'==typeof quizSelfReportUnlocked&&quizSelfReportUnlocked('me')?'done':'todo'}"
        "else if('wendao'===k){v='function'==typeof wendaoDone&&wendaoDone('me')?'done':'todo'}"
        "else if('renzhai'===k){f='function'==typeof dwData?dwData():null;v=f&&f.ts?'done':'todo'}"
        "else if('weiyisheng'===k){v='function'==typeof weiyishengKey&&load(weiyishengKey('me'))?'done':'todo'}"
        "else if('family'===k){v='role'}"
        "else if('advisor'===k){v='advisor'}"
        "else v='none';"
      "}catch(e){v='none'}"
      "return {t:r[v]||r.none,c:v};}"
    "function chRptHubHtml(){var h='<div class=\"chRptHub\" id=\"chRptHub\">';"
      "for(var g=0;g<CH_RPT_HUB_GROUPS.length;g++){"
        "h+='<div class=\"chRptHubG\"><div class=\"chRptHubT\">'+CH_RPT_HUB_GROUPS[g]+'</div><div class=\"chRptMods\">';"
        "for(var i=0;i<CH_RPT_HUB.length;i++){var m=CH_RPT_HUB[i];if(String(m[1])!==String(g))continue;"
          "var st=chRptHubStat(m[6]);"
          "h+='<div class=\"chRptMod\" id=\"chRptMod_'+m[0]+'\" data-key=\"'+m[0]+'\" onclick=\"chRptHubPick(\\''+m[0]+'\\')\">'+'<div class=\"chRptModH\"><span>'+m[2]+'</span><span class=\"chRptModSt '+st.c+'\">'+st.t+'</span></div>'+'<div class=\"chRptModD\">'+m[3]+'</div></div>';"
        "}h+='</div></div>';}"
      "return h+'</div>';}"
    "function chRptHubSixPick(sys){try{var btn='function'==typeof showSpecPicker?showSpecPicker:null;"
      "var fn=window['openSixSurveyPicker']||window['chSixSurveyPicker'];"
      "if('function'==typeof fn)return fn(sys);"
      "if('function'==typeof switchTab)switchTab('six');"
      "else showToast('请在能量站打开'+sys+'专项自查');}catch(e){}}"
    "function chRptHubPick(key){var m=null;for(var i=0;i<CH_RPT_HUB.length;i++)if(CH_RPT_HUB[i][0]===key){m=CH_RPT_HUB[i];break}if(!m)return;"
      "var cards=document.querySelectorAll('.chRptMod');if(cards)for(var j=0;j<cards.length;j++)try{cards[j].classList.remove('on')}catch(e){}"
      "var el=document.getElementById('chRptMod_'+key);el&&el.classList.add('on');"
      "var body=document.getElementById('chRptBody'),t=m[4],arg=m[5];"
      "if('quick'===t){if(body)try{body.innerHTML='function'==typeof chRptRender?chRptRenderHubQuick(arg):''}catch(e){};return}"
      "if('tab'===t){try{chRptSwitch(arg)}catch(e){};return}"
      "if('panel'===t){try{chPanelOpen(arg)}catch(e){};return}"
      "chPanelClose();setTimeout(function(){try{(new Function(arg+';'))()}catch(e){try{showToast('请先在首页进入对应入口')}catch(e2){}}},20);}"
    "function chRptRenderHubQuick(fn){try{if('chFiveReportHtml()'===fn&&'function'==typeof chFiveReportHtml)return chFiveReportHtml();if('chSixReportHtml()'===fn&&'function'==typeof chSixReportHtml)return chSixReportHtml();if('chTenDimReportHtml()'===fn&&'function'==typeof chTenDimReportHtml)return chTenDimReportHtml();if('chFamFieldHtml()'===fn&&'function'==typeof chFamFieldHtml)return chFamFieldHtml();return '<div class=\"chPanelEmpty\">报告暂不可用</div>'}catch(e){return '<div class=\"chPanelEmpty\">报告加载失败</div>'}}"
    "function chRptHubOpen(key){try{chPanelOpen('reports')}catch(e){}setTimeout(function(){try{chRptHubPick(key);"
      "var c=document.getElementById('chRptMod_'+key);c&&c.scrollIntoView&&c.scrollIntoView({block:'center'});}catch(e){}},40);}"
)
old2 = """function chRptReportsHtml(){return'<div class="chRptNote">报告仅作生活化状态参考，非医疗评估；未测项明确标注、不推算、不补齐、不编造。</div>'+chRptTabsHtml()+'<div class="chRptBody" id="chRptBody"></div><div class="chRptFoot"><button type="button" onclick="try{openRptConsent()}catch(e){}">授权顾问查看 · 管理</button></div>'}"""
new2 = hub_js + """function chRptReportsHtml(){return'<div class="chRptNote">报告仅作生活化状态参考，非医疗评估；未测项明确标注、不推算、不补齐、不编造。这里是全部子报告与总报告的汇总地，点选模块进入对应内容。</div>'+chRptHubHtml()+'<div class="chRptBody" id="chRptBody"></div><div class="chRptFoot"><button type="button" onclick="try{openRptConsent()}catch(e){}">授权顾问查看 · 管理</button></div>'}"""
rep("hub_core", old2, new2)

# ============ 改动3：打开报告中心时默认展示目录（不自动铺开个人自测长报告）============
old3 = """_chRptOrigOpen&&(chPanelOpen=function(kind,opts){var r=_chRptOrigOpen(kind,opts);return r&&"reports"===kind&&setTimeout(function(){try{chRptRender("personal")}catch(e){}},0),r});"""
new3 = """_chRptOrigOpen&&(chPanelOpen=function(kind,opts){var r=_chRptOrigOpen(kind,opts);return r&&"reports"===kind&&setTimeout(function(){try{var b=document.getElementById('chRptBody');b&&(b.innerHTML='')}catch(e){}},0),r});"""
rep("hub_open_default", old3, new3)

# ============ 改动4：侧边栏四卡汇聚到报告中心并定位对应模块 ============
old4a = """<button type="button" class="chSvLink" onclick="chPanelOpen(\\'fiveLayer\\')">查看五层报告 →"""
new4a = """<button type="button" class="chSvLink" onclick="chRptHubOpen(\\'fiveLayer\\')">查看全部报告 · 五层 →"""
rep("hub_side_five", old4a, new4a)

old4b = """<button type="button" class="chSvLink" onclick="chPanelOpen(\\'sixRoot\\')">查看六维报告 →"""
new4b = """<button type="button" class="chSvLink" onclick="chRptHubOpen(\\'sixRoot\\')">查看全部报告 · 六维 →"""
rep("hub_side_six", old4b, new4b)

old4c = """<button type="button" class="chSvLink" onclick="chPanelOpen(\\'tenDim\\')">查看十维报告 →"""
new4c = """<button type="button" class="chSvLink" onclick="chRptHubOpen(\\'tenDim\\')">查看全部报告 · 十维 →"""
rep("hub_side_ten", old4c, new4c)

old4d = """+'<button type="button" class="chSvLink" onclick="chatHomeFamilyTest()">进入家庭能量场 →</button>'+'<button type="button" class="chSvLink" onclick="openRoleIntentQuiz()">了解家庭主理人 →</button>"""
new4d = """+'<button type="button" class="chSvLink" onclick="chatHomeFamilyTest()">进入家庭能量场 →</button>'+'<button type="button" class="chSvLink" onclick="chRptHubOpen(\\'familyField\\')">查看全部报告 · 家能量 →</button>'+'<button type="button" class="chSvLink" onclick="openRoleIntentQuiz()">了解家庭主理人 →</button>"""
rep("hub_side_family", old4d, new4d)

# ============ 红线/体系词/价格 零增 ============
BAD = ["时气形神场空", "三魂七魄", "疗效", "治愈", "处方", "治疗", "好转", "排毒", "瞑眩", "作息规律", "¥", "￥"]
s_dec = s.decode("utf-8") if isinstance(s, bytes) else s
base_dec = raw.decode("utf-8")
for b in BAD:
    d = s_dec.count(b) - base_dec.count(b)
    assert d <= 0, "禁用词/价格增量异常 %s +%d" % (b, d)

out = s_dec.encode("utf-8")
open(CLI, "wb").write(out)
json.dump(spec, open("_patch_rpt_hub_spec.json", "w", encoding="utf-8"), ensure_ascii=False)
c = s_dec.count("\r\n"); l = s_dec.count("\n"); cr = s_dec.count("\r")
print("PATCH OK", base_md5, "->", hashlib.md5(out).hexdigest()[:8], len(out), "DELTA", len(out) - len(raw))
print("CRLF=%d bareLF=%d bareCR=%d DISC=%d" % (c, l - c, cr - c, s_dec.count("仅为生活方式自我观察参考，不构成医学或心理诊断。")))
