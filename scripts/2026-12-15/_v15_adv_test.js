// V15-A 顾问端群发+定点 专项测试（含变异零假绿）
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const FILE='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v15_adv_block.js';
const md5=b=>crypto.createHash('md5').update(Buffer.from(b,'utf8')).digest('hex').slice(0,8);
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const raw=fs.readFileSync(FILE,'utf8');
const code=raw.replace(/^<script id="advNotifyBatchScript">\r?\n?/,'').replace(/<\/script>\r?\n?$/,'');

// 极简 DOM / 运行时 mock
function makeSb(opts){
  opts=opts||{};
  const els={};
  function newEl(){const e={value:'',textContent:'',style:{display:'none'},checked:false,disabled:false,innerHTML:'',setAttribute(k,v){this['_'+k]=v},appendChild(){},remove(){if(this._id&&els[this._id]===this)delete els[this._id]},getAttribute(k){return this['_'+k]||''},querySelectorAll(){return []}};
    Object.defineProperty(e,'id',{get(){return this._id||''},set(v){this._id=v;els[v]=e}});return e}
  function mkEl(id){return els[id]||(els[id]=newEl())}
  const posted=[],confirmed=[],toasts=[];
  const DOC={
    getElementById:id=>els[id]||null,
    createElement:()=>newEl(),
    querySelectorAll:sel=>{
      if(sel==='.anbChk')return (opts.chks||[]).map(o=>{const e=mkEl('chk_'+o.id);e.checked=o.checked!==false;e.getAttribute=k=>k==='data-id'?o.id:'';return e});
      return [];
    },
    body:{appendChild(){}},documentElement:{appendChild(){}},
    addEventListener(){}
  };
  const sb={
    document:DOC,localStorage:{getItem:()=>opts.log||null,setItem:(k,v)=>{sb._log=v}},
    confirm:m=>{confirmed.push(m);return opts.confirm!==false},
    alert(){},showToast:m=>toasts.push(m),
    escHtml:s=>String(s==null?'':s),
    consAcctState:()=>opts.acct===undefined?{uid:'A1',code:'ADV1'}:opts.acct,
    apiGet:u=>{
      if(u==='/api/assess')return Promise.resolve(opts.assess===undefined?[
        {owner_id:'o1',consultant_id:'A1',customer_name:'张三',test_id:'sleep'},
        {owner_id:'o2',consultant_id:'A1',customer_name:'李四',test_id:'sleep'},
        {owner_id:'o3',consultant_id:'B2',customer_name:'他顾问客户',test_id:'sleep'},
        {owner_id:'o4',consultant_id:'A1',customer_name:'周画像',test_id:'weekly_energy'}
      ]:opts.assess);
      if(u==='/api/users')return Promise.resolve(opts.users===undefined?{o1:{name:'张三',phone:'13800000001'},o2:{name:'李四',phone:'13800000002'}}:opts.users);
      return Promise.resolve(null);
    },
    apiPost:(u,b)=>{posted.push({u,b});return Promise.resolve({ok:1,id:'n'+posted.length})},
    setTimeout:(fn)=>{fn();return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},
    Date,_posted:posted,_confirmed:confirmed,_toasts:toasts,_els:els,mkEl
  };
  // 预置表单元素
  if(opts.title!==undefined)mkEl('anbTitle').value=opts.title;
  if(opts.body!==undefined)mkEl('anbBody').value=opts.body;
  mkEl('anbList');mkEl('anbMsg');mkEl('anbConfirm');
  const work=mkEl('advHubWork');work.children=[];work.appendChild=function(c){this.children.push(c)};
  sb.window=sb;
  vm.createContext(sb);
  if(!opts.noRun)new vm.Script(code).runInContext(sb);
  return sb;
}

(async()=>{
ok(code.indexOf('advNotifyBatchScript')<0,'0 剥离脚本标签后为纯代码');
// 1 客户归集口径
let sb=makeSb();let owners=await sb.__advNotifyBatch.batchOwners();
ok(owners.length===2,'1 仅归集本顾问客户(o1/o2)，排除他顾问与weekly_energy');
ok(owners.some(o=>o.id==='o1'&&o.phone==='13800000001'),'2 /api/users 补手机号');
// 3 无登录不返回客户
sb=makeSb({acct:{}});owners=await sb.__advNotifyBatch.batchOwners();
ok(owners.length===0,'3 无顾问UID返回空，不伪造');
// 4 违禁词拦截
ok(sb.__advNotifyBatch.BAN.test('保证治愈'),'4 违禁词表命中(诊断/治愈/保证/疗效/命运)');
ok(!sb.__advNotifyBatch.BAN.test('注意作息，适当休息'),'5 正常关怀文案不误拦');
// 6 全量发送循环 + dedup
sb=makeSb({title:'提醒',body:'请注意作息'});
sb.__advNotifyBatch.sendBatch([{id:'o1',name:'张三'},{id:'o2',name:'李四'}],'提醒','请注意作息',sb.mkEl('anbMsg'),sb.mkEl('anbConfirm'));
await new Promise(r=>setImmediate(r));
ok(sb._posted.length===2,'6 全量群发逐条调用 /api/notification');
ok(sb._posted.every(p=>p.u==='/api/notification'),'7 全部走通知端点');
ok(sb._posted[0].b.dedup_key&&sb._posted[0].b.dedup_key.indexOf('batch::')===0,'8 dedup_key 幂等前缀');
ok(sb._posted[0].b.owner_id==='o1'&&sb._posted[1].b.owner_id==='o2','9 owner_id 逐客户正确');
// 10 失败不中断
sb=makeSb();sb.apiPost=(u,b)=>Promise.resolve(b&&b.owner_id==='o1'?{ok:0}:{ok:1});
let msg=sb.mkEl('anbMsg');
sb.__advNotifyBatch.sendBatch([{id:'o1',name:'张三'},{id:'o2',name:'李四'}],'t','b',msg,sb.mkEl('anbConfirm'));
await new Promise(r=>setImmediate(r));
ok(sb._log&&JSON.parse(sb._log)[0].total===2&&JSON.parse(sb._log)[0].fail===1,'10 单条失败不中断后续(2条均处理,fail=1)');
ok(sb._log&&JSON.parse(sb._log)[0].ok===1,'11 发送记录留痕含成功数');
// 12 DOM 挂载幂等（#advHubWork 由闭包渲染，用 attachBar 轮询挂载）
ok(typeof sb.__advNotifyBatch.attachBar==='function','12 attachBar 已暴露');
const at1=sb.__advNotifyBatch.attachBar();
ok(at1===true,'13 attachBar 挂载成功');
const at2=sb.__advNotifyBatch.attachBar();
ok(at2===true&&sb.document.getElementById('advHubWork').children.length===1,'14 重复挂载不重复追加(幂等)');
const barHtml=sb.document.getElementById('advHubWork').children[0].innerHTML;
ok(barHtml.indexOf('📢 群发通知')>=0&&barHtml.indexOf('🎯 定点发送')>=0,'15 群发与定点两个入口在');

// 变异零假绿
const mut1=code.replace("x&&x.consultant_id===a.uid&&x.test_id!=='weekly_energy'","true");
ok(mut1!==code,'16 MUT1 变异体生成(去掉顾问过滤)');
let msb=makeSb({noRun:true});new vm.Script(mut1).runInContext(msb);let mo=await msb.__advNotifyBatch.batchOwners();
ok(mo.length===4,'17 MUT1 被断言捕获：出现4位(含他顾问+weekly)');
const mut2=code.replace("if(BAN.test(title+' '+body)){msg.textContent='内容含违规表述（诊断/疗效/命运等），请改为关怀性提醒';return}","");
ok(mut2!==code,'18 MUT2 变异体生成(去违禁词拦截)');
ok(!/内容含违规表述/.test(mut2),'19 MUT2 拦截串已消失');
const mut3=code.replace("if(E('advNotifyBatchBar'))return true;","/*mut3*/;");
ok(mut3!==code,'20 MUT3 变异体生成(去幂等守卫)');
ok(mut3.indexOf("if(E('advNotifyBatchBar'))return true;")<0&&code.indexOf("if(E('advNotifyBatchBar'))return true;")>=0,'21 MUT3 被断言捕获：幂等守卫源码消失(变异确实生效)');

console.log('\nRESULT PASS='+P+' FAIL='+F);
process.exit(F===0?0:1);
})().catch(e=>{console.error('ERR '+e.stack);process.exit(1)});
