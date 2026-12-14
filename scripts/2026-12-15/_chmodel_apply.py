# -*- coding: utf-8 -*-
"""FHES 客户端接 get_model_explanation · 对话即时采集 raw · 注入脚本
独立块 chatModelScript，后定义覆盖，不改既有函数体；CRLF 保真，双副本一致。"""
import os, hashlib

SRC  = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
CONS = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html"

def md5(b):
    return hashlib.md5(b).hexdigest()

cons = open(CONS, 'rb').read().split(b'\n')
# 顾问端：L6549 种子（1-based -> index 6548），L6590-6663 引擎（index 6589:6663）
seed_line = cons[6548].decode('utf-8')
engine = b'\n'.join(cons[6589:6663]).decode('utf-8')

# 改名映射（客户端无同名，加 CH_ 前缀便于取证与隔离）
RENAMES = [
    ('MODEL_RULES_SEED', 'CH_MODEL_RULES_SEED'),
    ('ME_BAN_BOTH',      'CH_ME_BAN_BOTH'),
    ('ME_BAN_CLIENT',    'CH_ME_BAN_CLIENT'),
    ('ME_ALLOW_HEAD',    'CH_ME_ALLOW_HEAD'),
    ('ME_DISCLAIM',      'CH_ME_DISCLAIM'),
    ('ME_RISK_KEYS',     'CH_ME_RISK_KEYS'),
    ('ME_AWARE_PARTS',   'CH_ME_AWARE_PARTS'),
    ('ME_RISK_TEXT',     'CH_ME_RISK_TEXT'),
    ('consModelSanitize','chModelSanitize'),
    ('consModelExplain', 'chModelExplain'),
    ('_meQuad',          '_chMeQuad'),
]
for a, b in RENAMES:
    seed_line = seed_line.replace(a, b)
    engine = engine.replace(a, b)

# 规则来源：改走本地种子，不依赖顾问端 meLiveRules / fhesModelSeed
OLD_RULES = "var rules=(typeof meLiveRules==='function')?meLiveRules():((typeof fhesModelSeed==='function')?fhesModelSeed('MODEL_RULES'):[]);"
NEW_RULES = "var rules=(typeof chModelLiveRules==='function')?chModelLiveRules():CH_MODEL_RULES_SEED;"
assert OLD_RULES in engine, "规则来源原句未命中，停止动码"
engine = engine.replace(OLD_RULES, NEW_RULES)

COLLECT_JS = r'''
/* ===== CHATMODEL —— 对话即时采集 raw + 工具接入（主理人拍板：对话中即时采集） ===== */
function chModelLiveRules(){return CH_MODEL_RULES_SEED;}
var CH_MVP_RAW_KEY='fhes_mvp_model_raw',CH_MVP_STATE_KEY='fhes_mvp_model_state';
var CH_CN_ALIAS={'睡不好':'S01','失眠':'S01','入睡':'S01','睡眠':'S01','情绪波动':'S02','情绪':'S02','心情':'S02','精力透支':'S03','精力':'S03','疲惫':'S03','乏力':'S03','消化不适':'S04','消化':'S04','胃口':'S04','肠胃':'S04','疼痛':'S05','酸痛':'S05','呼吸':'S06','胸闷':'S06','皮肤':'S07','过敏':'S07','代谢':'S08','体重':'S08'};
var CH_Q=['这个状态大概持续多久了？回「几天」「几周」或「更久」就行。','它主要影响你哪一块？「睡眠」「精神」「身体感受」或「情绪」，选一个就好。','最近有没有让你特别紧张或难受的事？「没有」「有一点」或「比较明显」。'];
function chModelDetectSid(t){var s=String(t||'');var m=s.match(/\bS(\d{2})\b/);if(m){var id='S'+m[1];for(var i=0;i<CH_MODEL_RULES_SEED.length;i++)if(CH_MODEL_RULES_SEED[i].c===id)return id;}for(var k in CH_CN_ALIAS)if(s.indexOf(k)>=0)return CH_CN_ALIAS[k];for(var j=0;j<CH_MODEL_RULES_SEED.length;j++){var n=String(CH_MODEL_RULES_SEED[j].n||'');if(n.length>=2&&s.indexOf(n)>=0)return CH_MODEL_RULES_SEED[j].c;}return '';}
function chModelIsExplain(t){return /(解释|解读|为什么|为何|怎么回事|什么原因|从哪来|怎么理解|分析一下)/.test(String(t||''));}
function chModelLoad(key){try{var v=JSON.parse(sessionStorage.getItem(key)||'null');return v&&typeof v==='object'?v:null;}catch(e){return null;}}
function chModelSave(key,v){try{sessionStorage.setItem(key,JSON.stringify(v));}catch(e){}}
function chModelClear(key){try{sessionStorage.removeItem(key);}catch(e){}}
function chModelPush(m){try{var a=JSON.parse(sessionStorage.getItem('fhes_mvp_chat')||'[]');if(!Array.isArray(a))a=[];a.push(m);sessionStorage.setItem('fhes_mvp_chat',JSON.stringify(a.slice(-20)));}catch(e){}try{if('function'==typeof window.chatMvpRender)window.chatMvpRender();}catch(e){}}
function chModelPick(t,opts){for(var i=0;i<opts.length;i++)if(String(t).indexOf(opts[i])>=0)return opts[i];return opts[0];}
function chModelStart(sid){var st={sid:sid,answers:[],risk:{suicidalIdea:false,domesticViolenceEnv:false,clinicalMentalDiagnose:false,severeSomaticDiscomfort:false}};chModelSave(CH_MVP_STATE_KEY,st);chModelPush({role:'sys',text:'我先了解三点，好给你一个更贴近的解释（一次只问一个，随时可停）。'});chModelPush({role:'a',text:CH_Q[0]});}
function chModelFinish(st){chModelClear(CH_MVP_STATE_KEY);var raw={duration:chModelPick(st.answers[0],['几天','几周','更久']),impact:chModelPick(st.answers[1],['睡眠','精神','身体感受','情绪']),stress:chModelPick(st.answers[2],['没有','有一点','比较明显'])};chModelSave(CH_MVP_RAW_KEY,{sid:st.sid,raw:raw,risk:st.risk});var ex=chModelExplain(st.sid,{sid:st.sid,raw:raw,rsStage:null,view_mode:'client',riskScreen:st.risk});if(ex&&ex.ok){chModelPush({role:'a',text:ex.text});chModelPush({role:'sys',text:'依据：证据 '+ex.evidence+' · 规则 '+ex.ruleId+' · 版本 v'+ex.version+'（参考非诊断）'});}else{chModelPush({role:'a',text:(ex&&ex.text)||'这条解释当前不可用，具体以页面显示为准。'});}return ex;}
function chModelAnswer(t,st){var txt=String(t||'');st.answers.push(txt);if(/(自伤|自杀|不想活|结束生命|伤害自己)/.test(txt))st.risk.suicidalIdea=true;if(st.answers.length<3){chModelSave(CH_MVP_STATE_KEY,st);chModelPush({role:'a',text:CH_Q[st.answers.length]});return null;}return chModelFinish(st);}
var CH_TOOL={name:'get_model_explanation',description:'只读：按S码读生效规则出可追溯的生活化状态解释；需先在对话中回答三个观察问题；不诊断不处方',parameters:{type:'object',properties:{sid:{type:'string'}},required:['sid'],additionalProperties:false}};
try{if('undefined'!=typeof FHES_AGENT_TOOLS&&Array.isArray(FHES_AGENT_TOOLS))FHES_AGENT_TOOLS.push(CH_TOOL);if('undefined'!=typeof FHES_AGENT_TOOL_LEVEL)FHES_AGENT_TOOL_LEVEL[CH_TOOL.name]='L1';}catch(e){}
var _chPrevExec='function'==typeof window.fhesAgentExecTool?window.fhesAgentExecTool:null;
window.fhesAgentExecTool=function(name,args){if(name===CH_TOOL.name){var sid=String((args&&args.sid)||'');if(!sid)return{ok:false,tool:name,err:'sid_required'};var got=chModelLoad(CH_MVP_RAW_KEY);if(!got||got.sid!==sid)return{ok:true,tool:name,data:{needCollect:true,hint:'请在对话里回答三个观察问题后再看解释'},note:'只读引导，未采集不产解释'};var ex=chModelExplain(sid,{sid:sid,raw:got.raw,rsStage:null,view_mode:'client',riskScreen:got.risk||{}});return{ok:true,tool:name,data:ex,note:'只读解释，参考非诊断'};}if(_chPrevExec)try{return _chPrevExec.apply(this,arguments);}catch(e){}return{ok:false,tool:name,err:'unknown_tool'};};
var _chPrevAsk='function'==typeof window.chv3Ask?window.chv3Ask:null;
window.chv3Ask=function(){var ta=document.getElementById('chv3Inp'),txt=(ta&&ta.value||'').trim();if(!txt){try{showToast('说说状态，或选一个主题')}catch(e){}return;}var st=chModelLoad(CH_MVP_STATE_KEY);if(st&&st.answers&&st.answers.length<3){if(ta)ta.value='';chModelAnswer(txt,st);return;}var sid=chModelDetectSid(txt);if(sid&&chModelIsExplain(txt)){if(ta)ta.value='';chModelStart(sid);return;}if(_chPrevAsk)try{return _chPrevAsk.apply(this,arguments);}catch(e){}};
window.chatModelExplain=chModelExplain;
window.chatModelDetectSid=chModelDetectSid;
window.chatModelReset=function(){chModelClear(CH_MVP_STATE_KEY);chModelClear(CH_MVP_RAW_KEY);};
window.__CHAT_MODEL__={engine:'client',rules:CH_MODEL_RULES_SEED.length,tool:CH_TOOL.name,inline:true};
'''

block = ('<script id="chatModelScript">!function(){\n'
         + seed_line + '\n'
         + engine + '\n'
         + COLLECT_JS + '\n'
         + '}();</script>')

MARKER = 'id="chatModelScript"'
for name in ('index.html', 'family.html'):
    path = os.path.join(SRC, name)
    raw = open(path, 'rb').read()
    if MARKER.encode() in raw:
        print('SKIP already injected:', name, md5(raw))
        continue
    pos = raw.rfind(b'</body>')
    assert pos > 0, '未找到 </body>，停止动码'
    crlf = b'\r\n' if b'\r\n' in raw else b'\n'
    body = block.replace('\n', '\r\n') if crlf == b'\r\n' else block
    out = raw[:pos] + body.encode('utf-8') + crlf + raw[pos:]
    open(path, 'wb').write(out)
    print('INJECTED', name, 'before=', md5(raw), 'after=', md5(out), 'delta=', len(out) - len(raw), 'B')

for name in ('index.html', 'family.html'):
    b = open(os.path.join(SRC, name), 'rb').read()
    print('FINAL', name, md5(b), len(b), 'bareLF=', b.count(b'\n') - b.count(b'\r\n'))
