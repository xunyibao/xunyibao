// V16 顾问端工作台视觉改版 · 专项测试（纯 vm + mock DOM，含变异零假绿）
const fs=require('fs'),vm=require('vm');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const BODY=(()=>{const b=fs.readFileSync('_v16_adv_block.js','utf8');const m=b.match(/<script[^>]*>([\s\S]*)<\/script>/);return m[1]})();

function matches(e,sel){
  if(!e||!e.className)return false;
  return sel.split('.').filter(Boolean).every(c=>e.className.split(/\s+/).indexOf(c)>=0);
}
function makeSb(opts){
  opts=opts||{};
  const els={};
  function newEl(tag){
    const e={tagName:tag||'div',_id:'',className:'',textContent:'',innerHTML:'',value:'',
      style:{cssText:''},children:[],attributes:{},parentNode:null,nextSibling:null,
      setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]},
      appendChild(c){this.children.push(c);c.parentNode=this;return c},
      insertBefore(c,ref){const i=ref?this.children.indexOf(ref):-1;if(i>=0)this.children.splice(i,0,c);else this.children.push(c);c.parentNode=this;return c},
      querySelector(sel){return this.children.filter(c=>matches(c,sel))[0]||null},
      remove(){if(this.parentNode){const i=this.parentNode.children.indexOf(this);if(i>=0)this.parentNode.children.splice(i,1)}}};
    Object.defineProperty(e,'id',{get(){return this._id||''},set(v){this._id=v;if(v)els[v]=e}});
    Object.defineProperty(e,'firstChild',{get(){return this.children[0]||null}});
    return e;
  }
  const head={children:[],appendChild(c){this.children.push(c)}};
  // 顶栏：汉堡 + 页标题 + 右侧功能区
  const top=newEl('div');top.className='topbar';
  const menu=newEl('button');top.appendChild(menu);
  const title=newEl('h2');title.id='pageTitle';top.appendChild(title);
  const right=newEl('div');right.className='topbar-r';top.appendChild(right);
  // 工作台（V15 群发条挂点）
  const work=newEl('div');work.id='advHubWork';work.className='advhub-work';
  const bar=newEl('div');bar.id='advNotifyBatchBar';work.appendChild(bar);
  const root=newEl('div');root.id='advHubRoot';root.className='advhub-root';root.appendChild(work);
  const sb={
    document:{
      getElementById:id=>els[id]||null,
      querySelector:sel=>{
        if(sel==='.topbar')return opts.noTop?null:top;
        return null;
      },
      createElement:t=>newEl(t),
      head:head,documentElement:head,
      addEventListener(){}
    },
    setInterval:()=>1,clearInterval(){},setTimeout:fn=>{fn();return 1},clearTimeout(){},
    Date,Math,JSON,RegExp,String,Number,Array,Object,
    _els:els,_top:top,_title:title,_work:work,_root:root,_head:head,
    window:null
  };
  sb.window=sb;vm.createContext(sb);
  let code=BODY;if(opts.mutate)code=opts.mutate(code);
  new vm.Script(code).runInContext(sb);
  sb.__v16AdvVisualApi.apply();
  return sb;
}

console.log('# A 品牌印记挂载');
{
  const sb=makeSb();
  ok(!!sb._els['v16AdvBrand'],'品牌印记已挂载');
  const b=sb._els['v16AdvBrand'];
  ok(sb._top.children[1]===b,'印记在汉堡之后');
  ok(sb._top.children.indexOf(b)<sb._top.children.indexOf(sb._title),'印记在页标题之前');
  ok(/询/.test(b.innerHTML)&&/询祐阁/.test(b.innerHTML),'含「询」印章与「询祐阁」字标');
  ok(b.getAttribute('aria-hidden')==='true','纯装饰 aria-hidden');
  ok(sb._title.parentNode===sb._top,'页标题仍在顶栏（功能未动）');
  ok(sb._work.children[0].id==='advNotifyBatchBar','V15 群发条挂点未动');
}
console.log('# B CSS 仅窄屏 + 工作台紧凑');
{
  const sb=makeSb();
  const css=sb._els['v16AdvCss']?sb._els['v16AdvCss'].textContent:'';
  ok(css.indexOf('@media(max-width:560px)')===0,'包在 max-width:560px');
  ok(/#advHubRoot\{padding:8px 9px!important\}/.test(css),'工作台内边距收紧');
  ok(/\.advhub-card\{padding:8px!important/.test(css),'客户卡片收紧');
  ok(/\.advhub-work button\{padding:5px 7px!important/.test(css),'工作按钮收紧（含群发/定点）');
  ok(/\.topbar\{padding:8px 12px!important/.test(css),'顶栏收紧');
  ok(css.indexOf('@media(min-width')<0,'无桌面端覆盖块');
}
console.log('# C 幂等 + 无顶栏容错');
{
  const sb=makeSb();
  const before=sb._top.children.length;
  sb.__v16AdvVisualApi.apply();sb.__v16AdvVisualApi.apply();
  ok(sb._top.children.length===before,'重复 apply 不叠加印记');
  ok(Object.keys(sb._els).filter(k=>k==='v16AdvBrand').length===1,'印记 DOM 唯一');
  const nb=makeSb({noTop:true});
  ok(nb.__v16AdvVisualApi.apply()!==false,'无顶栏不抛错');
  ok(!!nb._els['v16AdvCss'],'无顶栏仍注入 CSS');
}
console.log('# D 变异零假绿');
{
  // 变异1：印记插入位置改为 appendChild（末尾）→「在页标题之前」应失败
  const m1=makeSb({mutate:c=>c.replace('top.insertBefore(w,title);else top.insertBefore(w,top.firstChild);','top.appendChild(w);')});
  ok(m1._top.children.indexOf(m1._els['v16AdvBrand'])>m1._top.children.indexOf(m1._title),'变异1捕获：印记被放到末尾');
  // 变异2：CSS 不带 !important → 紧凑断言应失败
  const m2=makeSb({mutate:c=>c.replace(/#advHubRoot\{padding:8px 9px!important\}/,'#advHubRoot{padding:8px 9px}')});
  const c2=m2._els['v16AdvCss'].textContent;
  ok(c2.indexOf('#advHubRoot{padding:8px 9px!important}')<0,'变异2捕获：!important 被移除');
  // 变异3：品牌文案改成别的 → 字标断言应失败
  const m3=makeSb({mutate:c=>c.replace('询祐阁','别的品牌')});
  ok(!/询祐阁/.test(m3._els['v16AdvBrand'].innerHTML),'变异3捕获：字标被改');
}

console.log('TOTAL PASS='+P+' FAIL='+F);
process.exit(F?1:0);
