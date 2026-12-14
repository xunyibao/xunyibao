// v18 专项：vm + mock DOM/localStorage，覆盖 CLI 双写/回查 + ADV 档案聚合，含变异零假绿
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const W='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/';
let pass=0,fail=0;
function ok(name,fn){try{fn();console.log('  PASS',name);pass++}catch(e){console.log('  FAIL',name,'::',e.message);fail++}}
function blockCode(path){const s=fs.readFileSync(W+path,'utf8');let c=s.slice(s.indexOf('<script')+8,s.rindex?0:s.lastIndexOf('</script>'));c=c.slice(c.indexOf('>')+1);return c}

// ---- mock localStorage ----
function mockLS(seed){
  const m=Object.assign({},seed||{});
  return {
    get length(){return Object.keys(m).length},
    key(i){return Object.keys(m)[i]||null},
    getItem(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},
    setItem(k,v){m[k]=String(v)},
    removeItem(k){delete m[k]},
    clear(){for(const k in m)delete m[k]},
    _m:m
  };
}
// ---- mock element ----
function el(id){return {id:id,style:{setProperty:(p,v,pr)=>{el_set(id,p,v)},display:'',cssText:''},children:[],parentNode:null,
  set innerHTML(v){this._html=v},get innerHTML(){return this._html||''},
  set textContent(v){this_text(id,v)},get textContent(){return this._text||''},
  appendChild(c){this.children.push(c);c.parentNode=this;return c},
  insertBefore(c,ref){const i=ref?this.children.indexOf(ref):-1;if(i<0)this.children.push(c);else this.children.splice(i,0,c);c.parentNode=this;return c},
  remove(){if(this.parentNode){const i=this.parentNode.children.indexOf(this);if(i>=0)this.parentNode.children.splice(i,1)}},
  querySelector(){return null},querySelectorAll(){return []},getAttribute(){return null}};}
const el_set=(id,p,v)=>{},el_text=(id,v)=>{};
function mockDoc(){
  const store={};
  return {
    _store:store,
    getElementById(id){return store[id]||null},
    createElement(tag){const e=el('');e.tag=tag;return e},
    querySelector(sel){if(sel==='.chv3Scenes')return store['__scenes']||null;return null},
    querySelectorAll(){return []},
    head:{appendChild(){}},documentElement:{appendChild(){}},
    body:{appendChild(el){if(el&&el.id)store[el.id]=el;return el},removeChild(){}},
    execCommand(){return true},
    _put(id,e){store[id]=e;return e}
  };
}
function loadBlock(code,ctx){
  const sandbox=Object.assign({
    console,setTimeout,clearTimeout,setInterval:()=>0,clearInterval:()=>{},Promise,JSON,Date,Math,Number,String,Object,Array,RegExp,Error,
    navigator:{clipboard:{writeText:()=>Promise.resolve()}}
  },ctx);
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code,sandbox);
  return sandbox;
}

// ================= CLI =================
console.log('\n== CLI v18FamilyMeetingBlock ==');
const cliCode=blockCode('_v18_client_block.js');
function cliCtx(ls){
  const D=mockDoc();
  const scenes=D._put('__scenes',el('scenes'));const par=el('parent');par.appendChild(scenes);D._store['__scenesParent']=par;
  // wrap scenes.parentNode.insertBefore for addBtnRow
  scenes.parentNode=par;
  D.querySelector=(sel)=>sel==='.chv3Scenes'?scenes:null;
  return {document:D,localStorage:ls,window:undefined,
    curUser:()=>({id:'U123'}),showToast:(m)=>{ctx_toasts.push(m)},CH_V3_MODE:'self',
    chv3Mode:function(mode){this.CH_V3_MODE=(mode==='family')?'family':(mode==='service'?'service':'self')}};
}
let ctx_toasts=[];

// 双写：fid 存在 → 写归户键，含 quotaDetail，原字段不删改
ok('CLI 双写 fid 归户键含额度明细',()=>{
  ctx_toasts=[];
  const seed={'wb_fhes_u_U123_meeting_u_U123_1000':JSON.stringify({meetingId:'MT-1',fid:'F1',quotaCode:'QC',quotaUsed:2,generatedAt:1000,minutes:{summary:'s',consensusPoints:[{topic:'t',decision:'d'}],signatures:[]}}),
    'wb_fhes_u_U123_entitlements':JSON.stringify({k1:{sku:'CONSULT',quota:10,usedCount:3,expiryDate:'2027-01-01',grantedAt:900,kind:'consult',source:'redeem',ref:'act:x'}})};
  const ls=mockLS(seed),ctx=cliCtx(ls);
  const s=loadBlock(cliCode,ctx);
  const n=s.__v18FamilyMeeting.dualWrite();
  assert.strictEqual(n,1);
  const fk='wb_fhes_fid_F1_meeting_1000';
  const out=JSON.parse(ls.getItem(fk));
  assert.strictEqual(out.meetingId,'MT-1');assert.strictEqual(out.fid,'F1');
  assert.strictEqual(out.archiveKind,'family-meeting');assert.strictEqual(out.ownerUid,'U123');
  assert.ok(out.quotaDetail);assert.strictEqual(out.quotaDetail.sku,'CONSULT');assert.strictEqual(out.quotaDetail.quota,10);
  assert.strictEqual(out.quotaDetail.usedCount,3);assert.strictEqual(out.quotaDetail.kind,'consult');
});
// 无 fid → 不双写
ok('CLI 无 fid 不双写',()=>{
  const seed={'wb_fhes_u_U123_meeting_u_U123_1000':JSON.stringify({meetingId:'MT-x',fid:null,generatedAt:1000})};
  const ls=mockLS(seed),s=loadBlock(cliCode,cliCtx(ls));
  assert.strictEqual(s.__v18FamilyMeeting.dualWrite(),0);
  assert.strictEqual(ls.getItem('wb_fhes_fid_null_meeting_1000'),null);
});
// 幂等：二次不重写
ok('CLI 双写幂等',()=>{
  const seed={'wb_fhes_u_U123_meeting_u_U123_1000':JSON.stringify({meetingId:'MT-1',fid:'F1',generatedAt:1000})};
  const ls=mockLS(seed),s=loadBlock(cliCode,cliCtx(ls));
  assert.strictEqual(s.__v18FamilyMeeting.dualWrite(),1);
  assert.strictEqual(s.__v18FamilyMeeting.dualWrite(),0);
});
// 无权益 → quotaDetail null 不臆造
ok('CLI 无权益 quotaDetail=null',()=>{
  const seed={'wb_fhes_u_U123_meeting_u_U123_1000':JSON.stringify({meetingId:'MT-1',fid:'F1',quotaCode:'QC',quotaUsed:2,generatedAt:1000})};
  const ls=mockLS(seed),s=loadBlock(cliCode,cliCtx(ls));
  s.__v18FamilyMeeting.dualWrite();
  const out=JSON.parse(ls.getItem('wb_fhes_fid_F1_meeting_1000'));
  assert.strictEqual(out.quotaDetail,null);
  // 老字段保留
  assert.strictEqual(out.quotaCode,'QC');assert.strictEqual(out.quotaUsed,2);
});
// 回查列表：按 generatedAt 倒序，不收 fid 归户键
ok('CLI 回查列表倒序且不混 fid 键',()=>{
  const seed={
    'wb_fhes_u_U123_meeting_u_U123_1000':JSON.stringify({meetingId:'old',generatedAt:1000}),
    'wb_fhes_u_U123_meeting_u_U123_2000':JSON.stringify({meetingId:'new',generatedAt:2000}),
    'wb_fhes_fid_F1_meeting_3000':JSON.stringify({meetingId:'fid',generatedAt:3000})};
  const ls=mockLS(seed),s=loadBlock(cliCode,cliCtx(ls));
  const list=s.__v18FamilyMeeting.listMeetings();
  assert.strictEqual(list.length,2);
  assert.strictEqual(list[0].data.meetingId,'new');assert.strictEqual(list[1].data.meetingId,'old');
});
// 额度行：取 quotaDetail 优先，缺失显示—
ok('CLI 额度行字段合并',()=>{
  const seed={},s=loadBlock(cliCode,cliCtx(mockLS(seed)));
  const q=s.__v18FamilyMeeting.quotaLine({quotaCode:'QC',quotaUsed:5,quotaDetail:{sku:'S',quota:9,expiryDate:'2027',usedCount:7,kind:'consult',source:'redeem',ref:'r'}});
  assert.ok(q.indexOf('额度码 S')>=0);assert.ok(q.indexOf('已核销 7')>=0);assert.ok(q.indexOf('总额度 9')>=0);
  assert.strictEqual(s.__v18FamilyMeeting.quotaLine({}),'—');
});
// 未登录打开回查 → toast 提示
ok('CLI 未登录回查提示',()=>{
  ctx_toasts=[];
  const ctx=cliCtx(mockLS({}));ctx.curUser=()=>null;
  const s=loadBlock(cliCode,ctx);
  s.__v18FamilyMeeting.openRecords();
  assert.ok(ctx_toasts.some(m=>m.indexOf('请先登录')>=0));
});

// ================= ADV =================
console.log('\n== ADV v18FamilyArchiveBlock ==');
const advCode=blockCode('_v18_adv_block.js');
function advCtx(c){
  const D=mockDoc();
  return {document:D,console,JSON,Date,Math,Number,String,Object,Array,RegExp,Error,Promise,setTimeout,clearTimeout,
    state:{detailTab:'overview'},getCid:()=>'C1',getClient:()=>c,escHtml:(x)=>String(x),
    showToast:()=>{},setInterval:()=>0,clearInterval:()=>{}};
}
const clientWith=(fd)=>({id:'C1',name:'客户甲',fidData:fd});
ok('ADV 归户纪要聚合倒序',()=>{
  const fd={
    'wb_fhes_fid_F1_meeting_1000':JSON.stringify({meetingId:'old',generatedAt:1000,minutes:{consensusPoints:[{topic:'a'}],signatures:[]}}),
    'wb_fhes_fid_F1_meeting_2000':JSON.stringify({meetingId:'new',generatedAt:2000,archiveKind:'family-meeting',minutes:{consensusPoints:[{topic:'x'},{topic:'y'}],signatures:[{}]}}),
    'wb_fhes_fid_F1_meta':JSON.stringify({name:'F'})};
  const s=loadBlock(advCode,advCtx(clientWith(fd)));
  const list=s.__v18FamilyArchiveApi.meetingsOf(clientWith(fd));
  assert.strictEqual(list.length,2);assert.strictEqual(list[0].data.meetingId,'new');
  const sum=s.__v18FamilyArchiveApi.summary(list);
  assert.strictEqual(sum.n,2);assert.strictEqual(sum.pts,3);assert.strictEqual(sum.sigs,1);
});
ok('ADV 聚合只认 fid_meeting 键',()=>{
  const fd={'wb_fhes_u_X_meeting_1000':JSON.stringify({meetingId:'x'}),'wb_fhes_fid_F1_report':JSON.stringify({})};
  const s=loadBlock(advCode,advCtx(clientWith(fd)));
  assert.strictEqual(s.__v18FamilyArchiveApi.meetingsOf(clientWith(fd)).length,0);
});
ok('ADV 档案卡含额度明细与空态',()=>{
  const fd={'wb_fhes_fid_F1_meeting_1000':JSON.stringify({meetingId:'MT',generatedAt:1000,minutes:{summary:'摘要',consensusPoints:[],signatures:[]},quotaDetail:{sku:'S',usedCount:4,quota:8,expiryDate:'2027'}})};
  const s=loadBlock(advCode,advCtx(clientWith(fd)));
  const h=s.__v18FamilyArchiveApi.paneHtml(clientWith(fd));
  assert.ok(h.indexOf('家庭陪跑档案')>=0);
  assert.ok(h.indexOf('额度码 S')>=0);assert.ok(h.indexOf('已核销 4')>=0);assert.ok(h.indexOf('总额度 8')>=0);
  const h2=s.__v18FamilyArchiveApi.paneHtml(clientWith({fidData:{}}));
  assert.ok(h2.indexOf('客户端尚未归档会议纪要')>=0);
});
ok('ADV 额度缺失不臆造',()=>{
  const s=loadBlock(advCode,advCtx(clientWith({})));
  assert.strictEqual(s.__v18FamilyArchiveApi.quotaLine({}),'—');
  const q=s.__v18FamilyArchiveApi.quotaOf({quotaCode:'QC',quotaUsed:2});
  assert.strictEqual(q.code,'QC');assert.strictEqual(q.used,2);assert.strictEqual(q.quota,null);
});

// ================= 变异零假绿 =================
console.log('\n== 变异零假绿 ==');
// 变异1：CLI 双写去掉 quotaDetail → 应被断言捕获
ok('变异1 CLI 去 quotaDetail 被捕获',()=>{
  const mutated=cliCode.replace('out.quotaDetail=entQuotaDetail();','out.quotaDetail=null;');
  assert.ok(mutated!==cliCode,'变异未生效');
  const seed={'wb_fhes_u_U123_meeting_u_U123_1000':JSON.stringify({fid:'F1',generatedAt:1000}),
    'wb_fhes_u_U123_entitlements':JSON.stringify({k:{kind:'consult',sku:'S',quota:9}})};
  const ls=mockLS(seed),s=loadBlock(mutated,cliCtx(ls));
  s.__v18FamilyMeeting.dualWrite();
  const out=JSON.parse(ls.getItem('wb_fhes_fid_F1_meeting_1000'));
  let caught=false;try{assert.strictEqual(out.quotaDetail.sku,'S')}catch(e){caught=true}
  assert.ok(caught,'变异未被捕获（假绿）');
});
// 变异2：CLI 回查改成正序 → 应被断言捕获
ok('变异2 CLI 回查正序被捕获',()=>{
  const mutated=cliCode.replace('out.sort(function(a,b){return b.ts-a.ts});','out.sort(function(a,b){return a.ts-b.ts});');
  assert.ok(mutated!==cliCode);
  const seed={'wb_fhes_u_U123_meeting_u_U123_1000':JSON.stringify({meetingId:'old',generatedAt:1000}),
    'wb_fhes_u_U123_meeting_u_U123_2000':JSON.stringify({meetingId:'new',generatedAt:2000})};
  const s=loadBlock(mutated,cliCtx(mockLS(seed)));
  const list=s.__v18FamilyMeeting.listMeetings();
  let caught=false;try{assert.strictEqual(list[0].data.meetingId,'new')}catch(e){caught=true}
  assert.ok(caught,'变异未被捕获（假绿）');
});
// 变异3：ADV 正则放宽收 fid_report → 应被断言捕获
ok('变异3 ADV 正则放宽被捕获',()=>{
  const mutated=advCode.replace('/^wb_fhes_fid_(.+?)_meeting_(\\d+)$/','/^wb_fhes_fid_(.+?)_/');
  assert.ok(mutated!==advCode);
  const fd={'wb_fhes_fid_F1_report':JSON.stringify({meetingId:'fake',generatedAt:1000})};
  const s=loadBlock(mutated,advCtx(clientWith(fd)));
  const list=s.__v18FamilyArchiveApi.meetingsOf(clientWith(fd));
  let caught=false;try{assert.strictEqual(list.length,0)}catch(e){caught=true}
  assert.ok(caught,'变异未被捕获（假绿）');
});

console.log('\nRESULT pass='+pass+' fail='+fail);
process.exit(fail?1:0);
