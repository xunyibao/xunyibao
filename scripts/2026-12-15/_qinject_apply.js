// 动码：双端注入 FHES_QUANT 体系扩展（5 交叉主轴 + 3 组指数），独立后定义覆盖块
const fs = require('fs'), c = require('crypto');
const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const BASE = { CLI: '842bace90c01fbf20131a338930614d9', ADV: '12b3edf8537872348b21e1143db1a052' };
const ANCHOR = 'window.FHES_QUANT={quantOf:quantOf,tier:tier};\r\n})();';
const MARK = 'FHES_QUANT 体系扩展';

const BLOCK = `/* === FHES_QUANT 体系扩展：5 交叉主轴 + 3 组指数（2+2+2）· 2026-12-13 · 见规格 V1.0 === */
(function(){
var Q=window.FHES_QUANT;
if(!Q||typeof Q.quantOf!=="function")return;
var _baseQ=Q.quantOf;
function clamp(v){return Math.max(0,Math.min(100,Math.round(v)));}
function pick(raw,paths){
  if(!raw||typeof raw!=="object")return null;
  for(var i=0;i<paths.length;i++){
    var p=paths[i].split("."),o=raw,j;
    for(j=0;j<p.length;j++){o=(o==null)?null:o[p[j]];}
    var v=Number(o);
    if(o!=null&&isFinite(v))return clamp(v);
  }
  return null;
}
function liugenLayers(raw){
  if(!raw||!raw.liugen||typeof raw.liugen!=="object")return null;
  var sc=raw.liugen.scores||raw.liugen;
  var L2L={eye:"sense",ear:"body",nose:"social",tongue:"balance",body:"action",mind:"balance"};
  var acc={},cnt={},keys=Object.keys(sc),i,lk,v;
  for(i=0;i<keys.length;i++){
    lk=L2L[keys[i]];if(!lk)continue;
    v=Number(sc[keys[i]]);if(!isFinite(v))continue;
    acc[lk]=(acc[lk]||0)+v;cnt[lk]=(cnt[lk]||0)+1;
  }
  var out={},k;
  for(k in acc){out[k]=clamp(100-((acc[k]/cnt[k]-3)/12)*100);}
  return Object.keys(out).length?out:null;
}
function baseSignals(raw){
  var out=_baseQ(raw)||{items:[]},items=out.items||[],sev=null,lay=null,it,i;
  for(i=0;i<items.length;i++){
    it=items[i];
    if(it.key==="personalHarmony"&&it.value!==null&&it.source==="estimated")sev=100-it.value;
    if(it.key==="fiveLayer"&&it.value!==null&&it.source==="measured")lay=it.value;
  }
  return {out:out,sev:sev,lay:lay};
}
function mkx(key,name,value,source,basis,coverage){
  var j=Q.tier(value);
  return {key:key,name:name,value:value,tier:j.tier,tierName:j.name,color:j.color,source:source,basis:basis,coverage:coverage||"full"};
}
var CROSS=[
 {key:"crossBody",name:"交叉·肉身硬件层",x:["gateScore.dims.xing","fiveLayer.body"],y:["body","action"],z:["tenLifeState.body","sixRoot.body"],xn:"形",yn:"六根身·体层",zn:"七魄固件"},
 {key:"crossSignal",name:"交叉·内部信号流动",x:["gateScore.dims.qi","fiveLayer.balance"],y:["balance"],z:["tenLifeState.qi","sixRoot.qi"],xn:"气",yn:"五层 balance 流动",zn:"七魄运行"},
 {key:"crossMind",name:"交叉·觉知心智中枢",x:["gateScore.dims.shen","fiveLayer.aware"],y:["sense"],z:["tenLifeState.shen","sixRoot.shen"],xn:"神",yn:"觉层·六根-意",zn:"胎光·爽灵"},
 {key:"crossField",name:"交叉·人际交互边界",x:["gateScore.dims.chang","fiveLayer.social"],y:["social"],z:["tenLifeState.chang","sixRoot.chang"],xn:"场",yn:"社层·环层",zn:"幽精"},
 {key:"crossEnv",name:"交叉·客观环境条件",x:["gateScore.dims.shi","gateScore.dims.kong"],y:null,z:["tenLifeState.shi","sixRoot.shi"],xn:"时空",yn:"家道六维 Gate",zn:"内核受调制"}
];
var GROUPS=[
 {key:"groupPersonal",name:"个人指数",chains:["body","source"]},
 {key:"groupFamily",name:"家庭指数",chains:["family","clan"]},
 {key:"groupSocial",name:"社会指数",chains:["relation","career"]}
];
Q.quantOf=function(raw){
  var sg=baseSignals(raw),out=sg.out,items=out.items||[],sev=sg.sev,lay=sg.lay;
  var layers=liugenLayers(raw);
  var i,c,xv,yv,zv,ys,k,parts,cov,src,s,p,value,source,coverage,basis;
  for(i=0;i<CROSS.length;i++){
    c=CROSS[i];parts=[];cov=[];src=[];
    xv=pick(raw,c.x);
    if(xv!==null){parts.push(xv);cov.push("X");src.push("measured");}
    yv=null;
    if(c.y&&layers){ys=[];for(k=0;k<c.y.length;k++){if(typeof layers[c.y[k]]==="number")ys.push(layers[c.y[k]]);}
      if(ys.length){s=0;for(p=0;p<ys.length;p++)s+=ys[p];yv=clamp(s/ys.length);}}
    if(yv!==null){parts.push(yv);cov.push("Y");src.push("measured");}
    zv=pick(raw,c.z);
    if(zv!==null){parts.push(zv);cov.push("Z");src.push("measured");}
    value=null;source="estimated";coverage="none (0/3)";basis="";
    if(parts.length){
      s=0;for(p=0;p<parts.length;p++)s+=parts[p];value=clamp(s/parts.length);
      source=(src.indexOf("measured")>=0)?"measured":"estimated";
      coverage=cov.join("+")+" ("+parts.length+"/3)";
      basis="交叉主轴["+c.xn+"/"+c.yn+"/"+c.zn+"]，可得轴:"+cov.join("+")+" 等权平均"+(parts.length<3?"（缺轴以现有轴估算）":"");
    }else if(sev!==null){
      value=clamp(100-sev);source="estimated";coverage="observed (0/3)";
      basis="三轴分皆不可得，以 stress/duration 观察信号严重度反推（coverage=observed）";
    }else{
      value=null;source="estimated";coverage="none (0/3)";
      basis="缺三轴分与观察信号，暂无数据（不以0/满分代替）";
    }
    items.push(mkx(c.key,c.name,value,source,basis,coverage));
  }
  var common=(lay!==null)?clamp(lay):((sev!==null)?clamp(100-sev):null),gi,gg;
  for(gi=0;gi<GROUPS.length;gi++){
    gg=GROUPS[gi];value=common;source=(lay!==null?"measured":"estimated");
    coverage=(lay!==null?"chainIdx measured (2/2)":"chainIdx observed (0/2)");
    basis="六链["+gg.chains.join("+")+"]关注度等权平均；raw 暂无分链数据，以"+(lay!==null?"五层安和度实测":"观察信号严重度")+"统一代表，待接入分链评估后细化";
    if(value===null){source="estimated";coverage="none (0/2)";basis="缺分链关注度与观察信号，暂无数据";}
    items.push(mkx(gg.key,gg.name,value,source,basis,coverage));
  }
  var m=0,e=0,n=0,j;
  for(j=0;j<items.length;j++){
    if(items[j].value===null)n++;
    else if(items[j].source==="measured")m++;
    else e++;
  }
  out.summary={measured:m,estimated:e,missing:n};
  out.note="生活化状态量化，参考非诊断；判定档位：≥85满格/≥70充足/≥50预警/<50失衡/无数据=暂无数据；含5交叉主轴+3组指数（2+2+2）";
  return out;
};
})();
/* === END FHES_QUANT 体系扩展 === */`;

function apply(tag, path) {
  let h = fs.readFileSync(path, 'utf8');
  const buf = Buffer.from(h);
  const md5 = c.createHash('md5').update(buf).digest('hex');
  if (md5 !== BASE[tag]) throw new Error(tag + ' md5 baseline mismatch: ' + md5);
  if (h.indexOf(MARK) >= 0) throw new Error(tag + ' already injected');
  const lone = (h.match(/(?<!\r)\n/g) || []).length;
  if (lone !== 0) throw new Error(tag + ' lone LF detected: ' + lone);
  const ai = h.indexOf(ANCHOR);
  if (ai < 0 || h.indexOf(ANCHOR, ai + 1) >= 0) throw new Error(tag + ' anchor not unique');
  const insertAt = ai + ANCHOR.length;
  const blockCRLF = BLOCK.replace(/\r?\n/g, '\r\n');
  const out = h.slice(0, insertAt) + '\r\n' + blockCRLF + h.slice(insertAt);
  const nb = Buffer.from(out);
  const nLone = (out.match(/(?<!\r)\n/g) || []).length;
  if (nLone !== 0) throw new Error(tag + ' result lone LF: ' + nLone);
  fs.writeFileSync(path, nb);
  console.log(tag + ' injected: ' + md5.slice(0,8) + ' -> ' + c.createHash('md5').update(nb).digest('hex').slice(0,8) + ' bytes ' + buf.length + ' -> ' + nb.length + ' (+' + (nb.length-buf.length) + ')');
}
new (require('vm').Script)(fs.readFileSync(__filename, 'utf8')); // self syntax check
console.log('syntax OK');
const arg = process.argv[2];
if (!arg || arg === 'cli') apply('CLI', CLI);
if (!arg || arg === 'adv') apply('ADV', ADV);
