// v17 顾问端服务跟进 · 专项测试（纯 vm + mock DOM，含变异零假绿）
const fs=require('fs'),vm=require('vm');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const BODY=(()=>{const b=fs.readFileSync('_v17_adv_block.js','utf8');const m=b.match(/<script[^>]*>([\s\S]*)<\/script>/);return m[1]})();
const tick=()=>new Promise(r=>setTimeout(r,10));
function matches(e,s){if(!e||!e.className)return false;return s.split('.').filter(Boolean).every(c=>e.className.split(/\s+/).indexOf(c)>=0)}
function newEl(tag,els){
  const e={tagName:tag||'div',_id:'',className:'',textContent:'',value:'',checked:false,
    style:{cssText:''},children:[],attributes:{},parentNode:null,nextSibling:null,listeners:{},
    setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]},
    appendChild(c){const p=this.children[this.children.length-1];if(p)p.nextSibling=c;c.nextSibling=null;this.children.push(c);c.parentNode=this;return c},
    insertBefore(c,r){const i=r?this.children.indexOf(r):-1;if(i>=0)this.children.splice(i,0,c);else this.children.push(c);c.parentNode=this;return c},
    querySelector(s){if(/^[a-z]+$/.test(s))return this.children.filter(c=>c.tagName===s)[0]||null;return this.children.filter(c=>matches(c,s))[0]||null},
    querySelectorAll(s){if(/^[a-z]+$/.test(s))return this.children.filter(c=>c.tagName===s);return this.children.filter(c=>matches(c,s))},
    remove(){if(this.parentNode){const i=this.parentNode.children.indexOf(this);if(i>=0)this.parentNode.children.splice(i,1)}},
    addEventListener(t,fn){(this.listeners[t]=this.listeners[t]||[]).push(fn)}};
  Object.defineProperty(e,'id',{get(){return this._id||''},set(v){this._id=v;if(v)els[v]=e}});
  let _h='';Object.defineProperty(e,'innerHTML',{get(){return _h},set(v){_h=String(v);this.children=[];const re=/id="([^"]+)"/g;let m;while((m=re.exec(_h))!==null){const id=m[1];const c=newEl('div',els);c.id=id;this.children.push(c);c.parentNode=this}}});
  return e;
}
function makeSb(opts){
  opts=opts||{};const els={};
  const work=newEl('div',els);work.id='advHubWork';work.className='advhub-work';
  const head={children:[],appendChild(c){this.children.push(c)}};
  const posted=[];
  const owners=opts.owners!==undefined?opts.owners:[{id:'o1',name:'张女士'},{id:'o2',name:'李先生'}];
  const sb={
    document:{getElementById:id=>els[id]||null,
      querySelector:sel=>{
        if(sel==='input[name="v17Owner"]:checked'||sel==='input[name="v17SOwner"]:checked')
          return opts.noSel?null:{value:opts.selValue||'o1',parentNode:{textContent:'张女士'}};
        return null;
      },
      createElement:t=>newEl(t,els),head,documentElement:head,addEventListener(){}},
    setInterval:()=>1,clearInterval(){},setTimeout:f=>{f();return 1},clearTimeout(){},
    Date,Math,JSON,RegExp,String,Number,Array,Object,Promise,encodeURIComponent,parseInt,
    escHtml:s=>String(s==null?'':s),
    consAcctState:()=>({uid:'adv1',code:'ADV1'}),
    showToast:()=>{},confirm:()=>opts.confirm!==false,
    localStorage:{_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}},
    apiGet:()=>Promise.resolve({notifications:[]}),
    apiPost:(u,b)=>{posted.push({u,b});return Promise.resolve({ok:opts.postFail?0:1})},
    __advNotifyBatch:opts.noBatchApi?undefined:{batchOwners:()=>Promise.resolve(owners)},
    _els:els,_work:work,_posted:posted,_head:head,window:null
  };
  sb.window=sb;vm.createContext(sb);
  let code=BODY;if(opts.mutate)code=opts.mutate(code);
  new vm.Script(code).runInContext(sb);
  sb.__v17FollowApi.attachBar();
  return sb;
}
function fill(sb,vals){Object.keys(vals).forEach(id=>{const e=sb._els[id];if(e)e.value=vals[id]})}

(async()=>{
  console.log('# A 挂载与边界');
  {
    const sb=makeSb();
    ok(!!sb._els['v17FollowBar'],'操作条已挂载');
    ok(/服务跟进/.test(sb._els['v17FollowBar'].innerHTML),'含服务跟进按钮');
    ok(/推送服务卡/.test(sb._els['v17FollowBar'].innerHTML),'含推送服务卡按钮');
    ok(typeof sb.v17FollowOpen==='function'&&typeof sb.v17SvcCardOpen==='function','全局入口已暴露');
    ok(!!sb._els['v17FollowCss'],'CSS 已注入');
    ok(sb.__v17FollowApi.BAN.test('保证治愈'),'违禁词规则生效');
    ok(!sb.__v17FollowApi.BAN.test('注意作息'),'正常文案不误拦');
  }
  console.log('# B 客户源与幂等');
  {
    const sb=makeSb();
    const list=await sb.__v17FollowApi.owners();
    ok(list.length===2&&list[0].id==='o1','客户源复用 batchOwners');
    sb.__v17FollowApi.attachBar();sb.__v17FollowApi.attachBar();
    ok(Object.keys(sb._els).filter(k=>k==='v17FollowBar').length===1,'操作条不重复');
    ok(sb._head.children.filter(c=>c.id==='v17FollowCss').length===1,'CSS 不重复');
    const alt=makeSb({noBatchApi:true});
    const l2=await alt.__v17FollowApi.owners();
    ok(Array.isArray(l2),'无 batchApi 时自建客户源不报错');
  }
  console.log('# C 服务跟进写入（标记+dedup）');
  {
    const sb=makeSb();
    sb.__v17FollowApi.openFollow();await tick();
    fill(sb,{v17Conc:'先调睡眠时段',v17Next:'2026-12-18T10:00'});
    sb._els['v17Stage'].value='week2';sb._els['v17Method'].value='微信';
    sb._els['v17Save'].onclick();await tick();
    const p=sb._posted[sb._posted.length-1];
    ok(!!p&&p.u==='/api/notification','跟进写入 /api/notification');
    ok(p&&/⟦FHES-NODE:1⟧/.test(p.b.body),'body 含 NODE 标记');
    ok(p&&/"stage":"week2"/.test(p.b.body)&&/"method":"微信"/.test(p.b.body),'stage/method 编码正确');
    ok(p&&/2026-12-18T10:00/.test(p.b.body),'next 编码正确');
    ok(p&&/^svcnode::/.test(p.b.dedup_key),'dedup 用 svcnode:: 前缀');
    ok(p&&p.b.owner_id==='o1','owner 正确');
    ok(/已保存并同步给客户/.test(sb._els['v17Msg'].textContent),'成功提示');
  }
  console.log('# D 服务卡推送');
  {
    const sb=makeSb();
    sb.__v17FollowApi.openSvcCard();await tick();
    fill(sb,{v17Label:'2 周复查',v17Min:'2',v17Due:'2026-12-18',v17Note:'请抽空完成'});
    sb._els['v17Scene'].value='wendao';
    sb._els['v17SSend'].onclick();await tick();
    const p=sb._posted[sb._posted.length-1];
    ok(!!p&&/⟦FHES-SVC:1⟧/.test(p.b.body),'body 含 SVC 标记');
    ok(p&&/"scene":"wendao"/.test(p.b.body),'scene 编码正确');
    ok(p&&/"minutes":2/.test(p.b.body),'minutes 编码正确');
    ok(p&&/^svc::/.test(p.b.dedup_key),'dedup 用 svc:: 前缀');
  }
  console.log('# E 校验与失败态');
  {
    const sb=makeSb();sb.__v17FollowApi.openFollow();await tick();
    fill(sb,{v17Conc:'保证治愈'});sb._els['v17Save'].onclick();
    ok(/违规/.test(sb._els['v17Msg'].textContent),'违禁词拦截');
    ok(sb._posted.length===0,'违规不写入');
  }
  {
    const sb=makeSb({noSel:true});sb.__v17FollowApi.openFollow();await tick();
    fill(sb,{v17Conc:'正常结论'});sb._els['v17Save'].onclick();
    ok(/请选择客户/.test(sb._els['v17Msg'].textContent),'未选客户拦截');
  }
  {
    const sb=makeSb({postFail:true});sb.__v17FollowApi.openFollow();await tick();
    fill(sb,{v17Conc:'正常结论'});sb._els['v17Save'].onclick();await tick();
    ok(/同步失败/.test(sb._els['v17Msg'].textContent),'失败态提示');
  }
  console.log('# F 变异零假绿');
  {
    const m1=makeSb({mutate:c=>c.replace("if(BAN.test(conc)){msg.textContent='含违规表述（诊断/疗效等），请改为关怀性记录';return}","")});
    m1.__v17FollowApi.openFollow();await tick();
    fill(m1,{v17Conc:'保证治愈'});m1._els['v17Save'].onclick();await tick();
    ok(m1._posted.length>0,'变异1 违禁词断言被打破');
  }
  {
    const m2=makeSb({mutate:c=>c.replace("dedup_key:'svc::'","dedup_key:'wrong::'")});
    m2.__v17FollowApi.openSvcCard();await tick();
    fill(m2,{v17Label:'任务'});m2._els['v17SSend'].onclick();await tick();
    ok(!/^svc::/.test(m2._posted[m2._posted.length-1].b.dedup_key),'变异2 dedup 断言被打破');
  }
  console.log('\n==== RESULT pass='+P+' fail='+F+' ====');
  process.exit(F?1:0);
})().catch(e=>{console.error('ERR',e);process.exit(1)});
