/*
 * smoke：DOM stub 实测 chMenuFixScript 运行时行为（node/vm）
 * 断言：7 按钮中 5 项 onclick 指向真实入口、energy/role 不变、无占位、幂等重跑无副作用
 */
const fs=require('fs');
const vm=require('vm');
const P='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const html=fs.readFileSync(P,'utf8');
const m=html.match(/<script id="chMenuFixScript">([\s\S]*?)<\/script>/);
if(!m){console.error('NO BLOCK');process.exit(1);}
const code=m[1];

let pass=0, fail=0;
function ck(n,c){ if(c){pass++;}else{fail++;console.error('  FAIL:',n);} }

// ---- DOM stub ----
function mkBtn(kind,label){
  return {
    _attr:{'data-chpanel-kind':kind,'onclick':"chPanelOpen('"+kind+"')"},
    label:label,
    getAttribute(k){return this._attr[k]||'';},
    setAttribute(k,v){return this._attr[k]=String(v);},
  };
}
const buttons=[
  mkBtn('topics','快查·34项'),
  mkBtn('stage:tanwei','探微·三阶段'),
  mkBtn('stage:wendao','问道'),
  mkBtn('stage:weiyisheng','微壹生'),
  mkBtn('energy','能量站'),
  mkBtn('home','家主页'),
  mkBtn('role','创业者'),
];
const panel={getElementsByTagName(){return buttons;}};
const document={
  readyState:'complete',
  getElementById(id){return id==='chMorePanel'?panel:null;},
  addEventListener(){},
};
let timerFired=0;
const sandbox={document, setTimeout:(fn)=>{timerFired++;fn();}, window:{}, console};
vm.createContext(sandbox);
vm.runInContext(code,sandbox); // 同步 fixAll + setTimeout(fixAll,0) 立即执行

const EXPECT={
  'topics':"chatHomeTest()",
  'stage:tanwei':"chv3Scene('tanwei')",
  'stage:wendao':"chv3Scene('wendao')",
  'stage:weiyisheng':"chv3Scene('weiyisheng')",
  'home':"chatHomeGo('dashboard')",
};
for(const b of buttons){
  const kind=b.getAttribute('data-chpanel-kind');
  const oc=b.getAttribute('onclick');
  if(kind in EXPECT){
    ck(kind+' → '+EXPECT[kind], oc===EXPECT[kind]);
    ck(kind+' 打幂等标记', b.getAttribute('data-chmenu-real')==='1');
  }else{
    // energy / role 应保持原样（未被改写）
    ck(kind+' 未改动', oc==="chPanelOpen('"+kind+"')");
  }
}
ck('setTimeout 兜底已跑', timerFired>=1);
ck('无按钮落占位面板', buttons.every(b=>!/chPanelOpen\('(topics|stage:|home)/.test(b.getAttribute('onclick'))));

// 幂等：再跑一次，onclick 不变
const before=buttons.map(b=>b.getAttribute('onclick'));
vm.runInContext(code,sandbox);
const after=buttons.map(b=>b.getAttribute('onclick'));
ck('幂等重跑 onclick 不变', JSON.stringify(before)===JSON.stringify(after));

// fallback 场景：无 data-chpanel-kind，仅 onclick 含 chatHomeGo(tab)
const btn2={_attr:{onclick:"chatHomeGo('tanwei')"},getAttribute(k){return this._attr[k]||''},setAttribute(k,v){this._attr[k]=String(v)}};
const panel2={getElementsByTagName(){return [btn2];}};
const doc2={readyState:'complete',getElementById(){return panel2},addEventListener(){}};
vm.runInContext(code,vm.createContext({document:doc2,setTimeout:()=>{},window:{},console}));
ck('fallback: chatHomeGo(tab) → 真实入口', btn2.getAttribute('onclick')==="chv3Scene('tanwei')");

console.log(`=== smoke: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
