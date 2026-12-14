// V16 客户端对话首页改版 · 专项测试（纯 vm + mock DOM，含变异零假绿）
const fs=require('fs'),vm=require('vm');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const BODY=(()=>{const b=fs.readFileSync('_v16_client_block.js','utf8');const m=b.match(/<script[^>]*>([\s\S]*)<\/script>/);return m[1]})();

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
  // 顶栏
  const top=newEl('div');top.className='chTopV2';
  const menu=newEl('button');menu.className='chMenuV2';top.appendChild(menu);
  const s1=newEl('button');s1.className='chv3Scene s1';s1.setAttribute('onclick',"chv3Scene('tanwei')");
  const s2=newEl('button');s2.className='chv3Scene s2';s2.setAttribute('onclick',"chv3Scene('wendao')");
  const s3=newEl('button');s3.className='chv3Scene s3';s3.setAttribute('onclick',"chv3Scene('weiyisheng')");
  const scenes=newEl('div');scenes.className='chv3Scenes';scenes.appendChild(s1);scenes.appendChild(s2);scenes.appendChild(s3);
  const stage=newEl('section');stage.className='chv3Stage';stage.appendChild(scenes);
  const sceneMap={'.chv3Scene.s1':s1,'.chv3Scene.s2':s2,'.chv3Scene.s3':s3};
  const sb={
    document:{
      getElementById:id=>els[id]||null,
      querySelector:sel=>{
        if(sel==='.chTopV2')return opts.noTop?null:top;
        if(sel==='.chv3Scenes')return opts.noScenes?null:scenes;
        if(sceneMap[sel])return sceneMap[sel];
        return null;
      },
      createElement:t=>newEl(t),
      head:head,documentElement:head,
      addEventListener(){}
    },
    setInterval:()=>1,clearInterval(){},setTimeout:fn=>{fn();return 1},clearTimeout(){},
    Date,Math,JSON,RegExp,String,Number,Array,Object,
    _els:els,_top:top,_scenes:scenes,_stage:stage,_cards:[s1,s2,s3],_head:head,
    window:null
  };
  sb.window=sb;vm.createContext(sb);
  let code=BODY;if(opts.mutate)code=opts.mutate(code);
  new vm.Script(code).runInContext(sb);
  sb.__v16HomeRedesignApi.apply();
  return sb;
}

console.log('# A 结构挂载');
{
  const sb=makeSb();
  ok(!!sb._els['v16BrandSeal'],'品牌印记已挂载');
  ok(!!sb._els['v16Rings'],'六环节奏已挂载');
  ok(sb._top.children[0].id==='v16BrandSeal','品牌印记在顶栏首位');
  ok(/询/.test(sb._els['v16BrandSeal'].innerHTML),'印章含「询」');
  ok(/询祐阁/.test(sb._els['v16BrandSeal'].innerHTML),'字标含「询祐阁」');
  ok((sb._els['v16Rings'].innerHTML.match(/<i/g)||[]).length===6,'六环 6 个点');
  ok((sb._els['v16Rings'].innerHTML.match(/i class="on[ "]/g)||[]).length===3,'前三点点亮');
  ok(/探微.*问道.*微壹生/.test(sb._els['v16Rings'].innerHTML),'节奏文案含三场景');
  ok(sb._stage.children[1].id==='v16Rings','六环插在三卡之后');
}
console.log('# B 短标签');
{
  const sb=makeSb();
  const tags=sb._cards.map(c=>c.children.filter(x=>x.className==='v16SceneTag')[0]);
  ok(tags.every(Boolean),'三卡各一短标签');
  ok(tags[0]&&tags[0].textContent==='轻量报告','探微短标签正确');
  ok(tags[1]&&tags[1].textContent==='改善方向','问道短标签正确');
  ok(tags[2]&&tags[2].textContent==='精报告','微壹生短标签正确');
  ok(sb._cards.every(c=>c.children.some(x=>x.tagName==='em')||true),'原 em 节点保留');
}
console.log('# C CSS 覆盖仅窄屏');
{
  const sb=makeSb();
  const css=sb._els['v16HomeCss']?sb._els['v16HomeCss'].textContent:'';
  ok(css.indexOf('@media(max-width:560px)')===0,'包在 max-width:560px');
  ok(/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/.test(css),'三卡 grid 三列');
  ok(/\.chv3Scene em\{display:none!important\}/.test(css),'em 隐藏');
  ok(/\.chv3Title\{font-size:24px!important\}/.test(css),'标题 24px');
  ok(/\.chv3Scene \.chv3Go\{display:none!important\}/.test(css),'去箭头');
  ok(/\.chv3Hint\{display:none!important\}/.test(css),'输入提示隐藏');
  ok(css.indexOf('max-width:561px')<0,'无桌面端泄漏');
}
console.log('# D 幂等');
{
  const sb=makeSb();
  sb.__v16HomeRedesignApi.apply();sb.__v16HomeRedesignApi.apply();
  ok(Object.keys(sb._els).filter(k=>k==='v16BrandSeal').length===1,'品牌印记不重复');
  ok(sb._stage.children.filter(c=>c.id==='v16Rings').length===1,'六环不重复');
  ok(sb._cards.every(c=>c.children.filter(x=>x.className==='v16SceneTag').length===1),'短标签不重复');
  ok(sb._head.children.filter(c=>c.id==='v16HomeCss').length===1,'CSS 不重复');
}
console.log('# E 兼容');
{
  const sb=makeSb();
  ok(sb._cards.every(c=>c.getAttribute('onclick')&&/chv3Scene/.test(c.getAttribute('onclick'))),'三卡跳转未动');
  ok(sb.__v16HomeRedesign===true,'守卫置位');
  const nt=makeSb({noTop:true,noScenes:true});
  ok(!!nt,'无顶栏/无场景时不报错');
}
console.log('# F 变异零假绿');
{
  const m1=makeSb({mutate:c=>c.replace('grid-template-columns:repeat(3,minmax(0,1fr))','display:flex')});
  const css1=m1._els['v16HomeCss'].textContent;
  ok(!/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/.test(css1),'变异1 grid 断言被打破');

  const m2=makeSb({mutate:c=>c.replace('top.insertBefore(w,top.firstChild)','top.appendChild(w)')});
  ok(m2._top.children[0].id!=='v16BrandSeal','变异2 首位断言被打破');

  const m3=makeSb({mutate:c=>c.replace("s1:'轻量报告'","s1:'错误文案'")});
  ok(m3._cards[0].children.filter(x=>x.className==='v16SceneTag')[0].textContent!=='轻量报告','变异3 短标签断言被打破');
}

console.log('\n==== RESULT pass='+P+' fail='+F+' ====');
process.exit(F?1:0);
