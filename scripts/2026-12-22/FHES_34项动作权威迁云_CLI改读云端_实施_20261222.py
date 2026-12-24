# -*- coding: utf-8 -*-
"""CLI 改读云端动作权威：两个 getter 优先云端 + 预取注入 + 展示标注。锚点唯一，混合行尾保真。"""
import hashlib
P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
b = open(P,'rb').read()
assert hashlib.md5(b).hexdigest() == '94a9d4aad518435c91294a00fc378701'

def C(s): return s.replace('\n','\r\n').encode('utf-8')
def rep(old, new, expect=1):
    global b
    ob = C(old); cnt = b.count(ob)
    assert cnt == expect, ('anchor', cnt, expect, old[:70])
    b = b.replace(ob, C(new), expect)

# 1) 两个 getter 优先读云端（引擎与导出函数逐字不动）
rep("function chModelLiveRules(){return CH_MODEL_RULES_SEED;}\n"
    "function chModelLiveCases(){return CH_MODEL_CASES_SEED;}",
    "function chModelLiveRules(){var _c=(typeof window!=='undefined')?window.__FHES_ACTIONS_CLOUD:null;return (_c&&Array.isArray(_c.rules)&&_c.rules.length===34)?_c.rules:CH_MODEL_RULES_SEED;}\n"
    "function chModelLiveCases(){var _c=(typeof window!=='undefined')?window.__FHES_ACTIONS_CLOUD:null;return (_c&&Array.isArray(_c.cases)&&_c.cases.length===34)?_c.cases:CH_MODEL_CASES_SEED;}")

# 2) 预取 + 注入：插在 ring6CandidateActions 之前（与 ring6 同 script 块，可访问 apiGet）
anchor = 'function ring6CandidateActions(abn){'
rep(anchor,
    "var CH_ACTIONS_SRC='local',CH_ACTIONS_VER='';\n"
    "function chActionsPrefetch(){\n"
    "  try{\n"
    "    if(typeof apiGet!=='function')return;\n"
    "    apiGet('/api/actions/cases').then(function(d){\n"
    "      if(!d||!d.ok||!Array.isArray(d.cases)||d.cases.length!==34||!Array.isArray(d.rules)||d.rules.length!==34)return;\n"
    "      window.__FHES_ACTIONS_CLOUD={cases:d.cases,rules:d.rules,version:d.actionsVersion||'',digest:d.digest||''};\n"
    "      CH_ACTIONS_SRC='cloud';CH_ACTIONS_VER=d.actionsVersion||'';\n"
    "      try{localStorage.setItem('wb_fhes_actions_cloud_v1',JSON.stringify({cases:d.cases,rules:d.rules,version:d.actionsVersion||'',digest:d.digest||'',ts:Date.now()}));}catch(e){}\n"
    "      if(typeof rptPersonalReportHtml==='function'){try{var _el=document.getElementById('fhesClientChainPane');if(_el&&_el.parentNode){_el.parentNode.innerHTML=rptPersonalReportHtml(window.__fhesChainMid||'');}}catch(e){}}\n"
    "    }).catch(function(){});\n"
    "  }catch(e){}\n"
    "}\n"
    + anchor)

# 3) 展示标注：数据源文案按来源动态（注意在单引号 JS 串内，须闭合-拼接-重开）
rep('数据源：候选案例库（A/B 级证据 + C 级待验证候选）· 顾问未发布时的临时参考',
    "数据源：'+(((typeof window!=='undefined')&&window.__FHES_ACTIONS_CLOUD&&Array.isArray(window.__FHES_ACTIONS_CLOUD.cases)&&window.__FHES_ACTIONS_CLOUD.cases.length===34)?'云端权威':'本地缓存')+'候选案例库（A/B 级证据 + C 级待验证候选）· 顾问未发布时的临时参考")

# 4) 触发预取：IIFE 初始化区 ensureCss() 后调用一次（同块可见，页面加载即拉云端）
rep("  ensureCss();\n  window.fhesClientChainPaneHtml=paneHtml;",
    "  ensureCss();\n  try{ if(typeof chActionsPrefetch==='function') chActionsPrefetch(); }catch(e){}\n  window.fhesClientChainPaneHtml=paneHtml;")

open(P,'wb').write(b)
print('CLI written', len(b), 'md5', hashlib.md5(b).hexdigest())
d=open(P,'rb').read()
print('CRLF',d.count(b'\r\n'),'LF',d.count(b'\n'),'bareLF',d.count(b'\n')-d.count(b'\r\n'))
