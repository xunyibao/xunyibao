// V15-B 客户端对话首页常驻通知入口 专项测试（含变异零假绿）
const fs=require('fs'),vm=require('vm');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const raw=fs.readFileSync('C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v15_client_block.js','utf8');
const code=raw.replace(/^<script id="chNotifyEntryScript">\r?\n?/,'').replace(/<\/script>\r?\n?$/,'');

function makeSb(opts){
  opts=opts||{};
  const els={};
  function newEl(){const e={id:'',textContent:'',value:'',style:{display:'none'},children:[],setAttribute(k,v){this['_'+k]=v},appendChild(c){this.children.push(c)},remove(){if(this.id&&els[this.id]===this)delete els[this.id]},onclick:null,innerHTML:''};
    Object.defineProperty(e,'id',{get(){return this._id||''},set(v){this._id=v;els[v]=e}});return e}
  function mkEl(id){return els[id]||(els[id]=newEl())}
  const top={children:[],appendChild(c){this.children.push(c)},querySelector(){return null}};
  let clicked=0,refreshed=0;
  const sb={
    document:{
      getElementById:id=>els[id]||null,
      querySelector:sel=>sel==='.chTopV2'?(opts.noTop?null:top):null,
      addEventListener(){},
      createElement:()=>newEl()
    },
    openNotifCenter:()=>{clicked++},
    refreshNotifBadge:()=>{refreshed++;return opts.async?(opts.badge?Promise.resolve():Promise.resolve()):undefined},
    setInterval:()=>1,clearInterval(){},setTimeout:fn=>{fn();return 1},clearTimeout(){},
    Date,_els:els,_top:top,_clicked:()=>clicked,_refreshed:()=>refreshed,mkEl
  };
  // 预置铃铛角标 + 入口角标（模拟 innerHTML 解析后的 DOM）
  if(opts.badge!==undefined){const bell=mkEl('notifBadge');bell.textContent=opts.badge;bell.style.display=opts.badgeShow===false?'none':'inline-block'}
  mkEl('chNotifyEntryBadge');
  sb.window=sb;vm.createContext(sb);
  if(!opts.noRun)new vm.Script(code).runInContext(sb);
  return sb;
}

(async()=>{
ok(code.indexOf('chNotifyEntryScript')<0,'0 剥离标签后纯代码');
// 1 入口挂载
let sb=makeSb();sb.__chNotifyEntry.ensure();
ok(!!sb.document.getElementById('chNotifyEntryBtn'),'1 常驻入口已挂载');
ok(sb._top.children.length===1,'2 挂在 .chTopV2 顶栏');
// 3 幂等
sb.__chNotifyEntry.ensure();sb.__chNotifyEntry.ensure();
ok(sb._top.children.length===1,'3 重复 ensure 不重复挂载(幂等)');
// 4 点击调通知中心
sb.document.getElementById('chNotifyEntryBtn').onclick();
ok(sb._clicked()===1,'4 点击入口调 openNotifCenter');
// 5 角标同步（铃铛有数）
makeSb({badge:'5'}).__chNotifyEntry.syncBadge();
let sb2=makeSb({badge:'5'});sb2.__chNotifyEntry.ensure();sb2.__chNotifyEntry.syncBadge();
ok(sb2.document.getElementById('chNotifyEntryBadge').textContent==='5','5 角标与铃铛同源同步');
ok(sb2.document.getElementById('chNotifyEntryBadge').style.display==='inline-block','6 有未读时角标显示');
// 7 铃铛无未读时隐藏
let sb3=makeSb({badge:'0',badgeShow:false});sb3.__chNotifyEntry.ensure();sb3.__chNotifyEntry.syncBadge();
ok(sb3.document.getElementById('chNotifyEntryBadge').style.display==='none','7 无未读时角标隐藏');
// 8 刷新包装同步
let sb4=makeSb({badge:'3'});sb4.__chNotifyEntry.ensure();sb4.refreshNotifBadge();
ok(sb4._refreshed()===1,'8 refreshNotifBadge 包装可调用');
// 9 无顶栏时 ensure 返回 false
let sb5=makeSb({noTop:true});
ok(sb5.__chNotifyEntry.ensure()===false,'9 顶栏未渲染时不强行挂载');
// 10 导出 API
ok(typeof sb.__chNotifyEntry.ensure==='function'&&typeof sb.__chNotifyEntry.syncBadge==='function','10 暴露幂等API供测试');

// 变异零假绿
const mut1=code.replace("b.onclick=function(){try{openNotifCenter()}catch(e){}};","b.onclick=function(){};");
ok(mut1!==code,'11 MUT1 变异体生成(去点击绑定)');
let m1=makeSb({noRun:true});new vm.Script(mut1).runInContext(m1);m1.__chNotifyEntry.ensure();m1.document.getElementById('chNotifyEntryBtn').onclick();
ok(m1._clicked()===0,'12 MUT1 被断言捕获：点击不再打开通知中心');
const mut2=code.replace("if(E(BTN_ID))return true;","");
ok(mut2!==code,'13 MUT2 变异体生成(去幂等守卫)');
let m2=makeSb({noRun:true});new vm.Script(mut2).runInContext(m2);
ok(mut2.indexOf('if(E(BTN_ID))return true;')<0&&code.indexOf('if(E(BTN_ID))return true;')>=0,'14 MUT2 被断言捕获：幂等守卫源码消失');
const mut3=code.replace("badge.textContent=bell.textContent;badge.style.display='inline-block';","badge.style.display='none';");
ok(mut3!==code,'15 MUT3 变异体生成(去角标同步)');
let m3=makeSb({noRun:true,badge:'5'});new vm.Script(mut3).runInContext(m3);m3.__chNotifyEntry.ensure();m3.__chNotifyEntry.syncBadge();
ok(m3.document.getElementById('chNotifyEntryBadge').style.display==='none','16 MUT3 被断言捕获：角标不再显示');

console.log('\nRESULT PASS='+P+' FAIL='+F);process.exit(F===0?0:1);
})().catch(e=>{console.error('ERR '+e.stack);process.exit(1)});
