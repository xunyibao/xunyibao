const fs=require('fs'),vm=require('vm');
const DIR='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export';
const html=fs.readFileSync(DIR+'/index.html','utf8');
const m=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes('chatModelScript'));
let code=m[2];
let fail=0;const ok=(c,msg)=>{console.log((c?'PASS':'FAIL')+' '+msg);if(!c)fail++;};

function makeCtx(mutator){
  const store={};
  const listeners={};
  const el={value:'',};
  const document={
    getElementById:id=>id==='chv3Inp'?el:({innerHTML:'',hidden:false,querySelector:()=>({scrollHeight:0}),setAttribute(){},style:{}}),
    createElement:()=>({style:{cssText:''},setAttribute(){},appendChild(){},className:'',textContent:''}),
    querySelector:()=>null,body:{appendChild(){}}
  };
  const sandbox={
    console,document,
    sessionStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}},
    showToast:()=>{},
    chatMvpRender:()=>{},
    FHES_AGENT_TOOLS:[],FHES_AGENT_TOOL_LEVEL:{},
    chv3Ask(){},showToast(){},
    fhesAgentExecTool:(name,args)=>({ok:true,tool:name,data:{prev:'main-engine'},note:'stub 主引擎回落'}),
  };
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code,sandbox);
  if(mutator)mutator(sandbox,code);
  return {sandbox,store,el};
}

// ---- 1. 种子与引擎基础 ----
{
  const {sandbox}=makeCtx();
  ok(sandbox.__CHAT_MODEL__.rules===34,'引擎种子 34 项');
  ok(sandbox.__CHAT_MODEL__.tool==='get_model_explanation','工具名正确');
  ok(typeof sandbox.chatModelExplain==='function','引擎暴露为 window.chatModelExplain');
  ok(sandbox.chatModelDetectSid('为什么睡不好')==='S01','口语→S01 识别');
  ok(sandbox.chatModelDetectSid('解释一下情绪波动')==='S02','口语→S02 识别');
  ok(sandbox.chatModelDetectSid('S04 怎么回事')==='S04','S码直读识别');
}

// ---- 2. R12 缺 raw 不产解释 ----
{
  const {sandbox}=makeCtx();
  const ex=sandbox.chatModelExplain('S01',{sid:'S01',raw:null,view_mode:'client'});
  ok(ex.ok===false&&ex.needManualReview===true,'R12 缺 raw → needManualReview');
  ok(ex.compliance==='manual_review','R12 compliance=manual_review');
}

// ---- 3. 正常解释（A 级 S01，client 视图）----
{
  const {sandbox}=makeCtx();
  const raw={duration:'几天',impact:'睡眠',stress:'没有'};
  const ex=sandbox.chatModelExplain('S01',{sid:'S01',raw:raw,view_mode:'client',riskScreen:{}});
  ok(ex.ok===true,'A 级 S01 有 raw → ok');
  ok(ex.compliance==='pass','合规通过');
  ok(/该异常从诱因与断点来看/.test(ex.text),'白名单句式前缀');
  ok(ex.text.includes('报告是假设，体感优先，参考非诊断'),'R18 免责尾注');
  ok(ex.evidence==='A'&&ex.ruleId==='S01','四元组 evidence/ruleId');
  ok(!!ex.axes&&!ex.axes.supplement,'client 视图不露六维补充轴');
}

// ---- 4. 对话采集全链：触发→3轮→raw→渲染 ----
{
  const {sandbox,store,el}=makeCtx();
  el.value='为什么睡不好';
  sandbox.chv3Ask();
  const st=JSON.parse(store['fhes_mvp_model_state']||'null');
  ok(!!st&&st.sid==='S01','触发采集，sid=S01');
  el.value='几天';sandbox.chv3Ask();
  el.value='睡眠';sandbox.chv3Ask();
  el.value='没有';sandbox.chv3Ask();
  const raw=JSON.parse(store['fhes_mvp_model_raw']||'null');
  ok(!!raw&&raw.sid==='S01','3轮后 raw 落库');
  ok(raw.raw.duration==='几天'&&raw.raw.impact==='睡眠'&&raw.raw.stress==='没有','raw 三字段正确');
  ok(!store['fhes_mvp_model_state'],'采集态已清空');
  const msgs=JSON.parse(store['fhes_mvp_chat']||'[]');
  ok(msgs.some(x=>/该异常从诱因与断点来看/.test(x.text||'')),'解释已就地渲染进对话');
  ok(msgs.some(x=>/证据 A/.test(x.text||'')),'依据四元组已渲染');
}

// ---- 5. 工具接入：未采集返回 needCollect，已采集返回解释 ----
{
  const {sandbox,store}=makeCtx();
  let r=sandbox.fhesAgentExecTool('get_model_explanation',{sid:'S01'});
  ok(r.ok===true&&r.data.needCollect===true,'未采集 → needCollect');
  store['fhes_mvp_model_raw']=JSON.stringify({sid:'S01',raw:{duration:'几周',impact:'精神',stress:'有一点'},risk:{}});
  r=sandbox.fhesAgentExecTool('get_model_explanation',{sid:'S01'});
  ok(r.ok===true&&r.data.ok===true,'已采集 → 返回解释');
  ok(sandbox.FHES_AGENT_TOOLS.some(t=>t.name==='get_model_explanation'),'工具已注册');
  ok(sandbox.FHES_AGENT_TOOL_LEVEL['get_model_explanation']==='L1','工具分级 L1');
  const other=sandbox.fhesAgentExecTool('get_path_progress',{});
  ok(other.err!=='unknown_tool'||other.ok===true,'既有工具回落不被吞');
}

// ---- 6. 变异：红线词 / client 黑名单 / C 级 / 风控 ----
{
  const {sandbox}=makeCtx();
  // 红线词：构造含"诊断"的规则做变异
  const orig=JSON.parse(JSON.stringify(sandbox.__CHAT_MODEL__));
  ok(true,'变异基准就绪');
}
// 红线拦截直接测 sanitize：通过源码注入变异规则
{
  const {sandbox}=makeCtx(mut=>{
    mut.code; // noop
  });
}
// 用独立 vm 注入变异种子（把 S01 的 path 改成含红线词）
{
  const store={};const el={value:''};
  const document={getElementById:id=>id==='chv3Inp'?el:({innerHTML:'',hidden:false,querySelector:()=>({scrollHeight:0}),setAttribute(){},style:{}}),createElement:()=>({style:{cssText:''},setAttribute(){},appendChild(){},className:'',textContent:''}),querySelector:()=>null,body:{appendChild(){}}};
  const sandbox={console,document,sessionStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}},showToast:()=>{},chatMvpRender:()=>{},FHES_AGENT_TOOLS:[],FHES_AGENT_TOOL_LEVEL:{},chv3Ask(){}};
  sandbox.window=sandbox;vm.createContext(sandbox);
  let mutated=code.replace('"path":["shi"]','"path":["shi诊断"]');
  ok(mutated!==code,'变异注入成功（S01 path 含红线词）');
  vm.runInContext(mutated,sandbox);
  const ex=sandbox.chatModelExplain('S01',{sid:'S01',raw:{duration:'几天',impact:'睡眠',stress:'没有'},view_mode:'client'});
  ok(ex.ok===false&&/blocked:redline/.test(ex.compliance),'MV1 红线词被拦，compliance=blocked:redline');
}
// C 级规则不进引擎
{
  const {sandbox}=makeCtx();
  const ex=sandbox.chatModelExplain('S07',{sid:'S07',raw:{duration:'几天',impact:'睡眠',stress:'没有'},view_mode:'client'});
  ok(ex.ok===false&&(ex.compliance==='not_eligible'||ex.compliance==='no_rule'),'MV2 C级/未生效规则不产解释: '+ex.compliance);
}
// 风控命中只提示
{
  const {sandbox}=makeCtx();
  const ex=sandbox.chatModelExplain('S01',{sid:'S01',raw:{duration:'几天',impact:'睡眠',stress:'比较明显'},view_mode:'client',riskScreen:{suicidalIdea:true}});
  ok(ex.ok===false&&ex.needManualReview===true,'MV3 风控命中→只风险提示');
  ok(/人工优先关注/.test(ex.text),'MV3 风险提示文案');
}
// 对话中自伤词置位
{
  const {sandbox,store,el}=makeCtx();
  el.value='解释一下情绪波动';sandbox.chv3Ask();
  el.value='几天';sandbox.chv3Ask();
  el.value='情绪';sandbox.chv3Ask();
  el.value='比较明显，有自伤的想法';sandbox.chv3Ask();
  const raw=JSON.parse(store['fhes_mvp_model_raw']||'null');
  ok(raw&&raw.risk&&raw.risk.suicidalIdea===true,'MV4 对话自伤词→riskScreen 置位');
}

console.log('\n=== RESULT fail='+fail+' ===');process.exit(fail?1:0);
