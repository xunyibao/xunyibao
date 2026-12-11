/* chatKwScript DOM stub 冒烟（增强版）：症状词/导航 tab/面板/快测/最长优先/兜底/链式/幂等 */
const fs=require('fs'),vm=require('vm');
const P='E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html';
const html=fs.readFileSync(P,'utf8');
const s=html.indexOf('<script id="chatKwScript">');
const e=html.indexOf('</script>',s);
const code=html.slice(s+'<script id="chatKwScript">'.length,e);

let calls,store,inp,aiResult;
function fresh(){calls={fnlOpen:[],go:[],panel:[],test:0,scene:[],render:0,toast:[],aiRun:0,prevAsk:0};store={};inp={value:''};aiResult=null}
fresh();
const sessionStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}};
const document={getElementById:id=>id==='chv3Inp'?inp:null};
const showToast=m=>calls.toast.push(m);
const chFnlOpen=sid=>calls.fnlOpen.push(sid);
const switchTab=t=>calls.go.push('switch:'+t);
const fhesAgentRun=()=>{calls.aiRun++;return Promise.resolve(aiResult)};
const aiSanitize=t=>t;
const prevAsk=function(){calls.prevAsk++;const txt=inp.value.trim();if(txt.indexOf('睡不好')>=0||txt.indexOf('失眠')>=0){chFnlOpen('S01');inp.value='';return}return window.chatMvpAsk(txt)};
const window={chatMvpAsk:null,chv3Ask:prevAsk,mvpRedlineCheck:()=>false,mvpDisclaimer:()=>'免责',
  chatMvpRender:()=>calls.render++,chatHomeGo:t=>calls.go.push('go:'+t),chatMvpActsOf:t=>[],
  chPanelOpen:k=>calls.panel.push(k),chatHomeTest:()=>calls.test++,chv3Scene:t=>calls.scene.push(t)};
const sandbox={window,document,sessionStorage,showToast,chFnlOpen,switchTab,fhesAgentRun,aiSanitize,Promise,JSON,console,String,Array,Number,Object};
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

let pass=0,fail=0;
function run(name,input,expect){fresh();inp.value=input;window.chv3Ask();const r=expect(calls,store);
  if(r.ok){console.log('SMOKE OK '+name);pass++}else{console.log('SMOKE FAIL '+name+' :: '+r.msg);fail++}}

// 症状词（本地直开漏斗，不依赖 AI/导航）
run('心累→S03','心累',c=>({ok:c.fnlOpen[0]==='S03'&&c.aiRun===0&&c.prevAsk===0&&inp.value==='',msg:JSON.stringify(c)}));
run('睡不着→S01','我最近睡不着',c=>({ok:c.fnlOpen[0]==='S01'&&c.aiRun===0,msg:JSON.stringify(c)}));
// 导航 7 tab + 面板
run('查报告→panel reports','查报告',c=>({ok:c.panel[0]==='reports'&&c.aiRun===0&&c.prevAsk===0,msg:JSON.stringify(c)}));
run('回家主页→tab dashboard','回家主页',c=>({ok:c.go[0]==='go:dashboard',msg:JSON.stringify(c)}));
run('探微测试→scene tanwei','探微测试',c=>({ok:c.scene[0]==='tanwei'&&c.aiRun===0,msg:JSON.stringify(c)}));
run('去问道→scene wendao','去问道',c=>({ok:c.scene[0]==='wendao',msg:JSON.stringify(c)}));
run('微壹生→scene weiyisheng','微壹生',c=>({ok:c.scene[0]==='weiyisheng',msg:JSON.stringify(c)}));
run('话题索引→tab jiadao','话题索引',c=>({ok:c.go[0]==='go:jiadao',msg:JSON.stringify(c)}));
run('能量站→tab products','能量站',c=>({ok:c.go[0]==='go:products',msg:JSON.stringify(c)}));
run('创业者→tab l3wb','创业者',c=>({ok:c.go[0]==='go:l3wb',msg:JSON.stringify(c)}));
// 面板类
run('我的服务→panel services','我的服务',c=>({ok:c.panel[0]==='services',msg:JSON.stringify(c)}));
run('家庭会议→panel meeting','家庭会议',c=>({ok:c.panel[0]==='meeting',msg:JSON.stringify(c)}));
run('打卡→panel checkin','打卡',c=>({ok:c.panel[0]==='checkin',msg:JSON.stringify(c)}));
run('34项→test','34项',c=>({ok:c.test===1,msg:JSON.stringify(c)}));
// 最长优先：我的报告 不应被"报告"短词抢成 dashboard
run('最长优先 我的报告','我想看我的报告',c=>({ok:c.panel[0]==='reports'&&c.go.length===0,msg:JSON.stringify(c)}));
// 交回原链
run('睡不好→交回原链','睡不好',c=>({ok:c.prevAsk===1&&c.fnlOpen[0]==='S01',msg:JSON.stringify(c)}));

// 兜底：AI 空 → 本地引导
fresh();inp.value='随便聊聊';window.chv3Ask();
setTimeout(()=>{
  const arr=JSON.parse(store['fhes_mvp_chat']||'[]');
  const hit=arr.filter(m=>m.role==='a'&&m.text&&m.text.indexOf('我还在学你这句话')>=0&&m.acts&&m.acts.length===2);
  (hit.length===1&&calls.aiRun===1)?(console.log('SMOKE OK 兜底'),pass++):(console.log('SMOKE FAIL 兜底 :: '+JSON.stringify(arr)),fail++);
  // 幂等
  try{vm.runInContext(code,sandbox);console.log('SMOKE OK 幂等');pass++}catch(err){console.log('SMOKE FAIL 幂等 '+err);fail++}
  // AI 正常 text 保留
  fresh();inp.value='说说今天';aiResult={text:'先照顾好睡眠'};window.chv3Ask();
  setTimeout(()=>{
    const arr2=JSON.parse(store['fhes_mvp_chat']||'[]');
    const ok2=arr2.some(m=>m.role==='a'&&m.text==='先照顾好睡眠'&&m.text.indexOf('暂无内容')<0);
    ok2?(console.log('SMOKE OK AI正常'),pass++):(console.log('SMOKE FAIL AI正常 :: '+JSON.stringify(arr2)),fail++);
    console.log('SMOKE TOTAL '+pass+' pass / '+fail+' fail');
    process.exit(fail?1:0);
  },20);
},20);
