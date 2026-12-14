// P1 客户端 10 SKU 分类 CTA：独立追加块，CRLF 保真、幂等、可剥离
// 真源：_publish_relay_oldcloud_export/index.html（P0 线上态 46400960）
// 不改原函数体、不重定义 P0 fhSvcGo、不碰产品数据/筛选/支付/通知
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const LF=String.fromCharCode(10),NL=String.fromCharCode(13)+LF;
const s=fs.readFileSync(FILE,'utf8');
if(s.indexOf('p1SkuCtaBlock')>=0){console.log('ALREADY_P1_CLIENT');process.exit(0)}
const i=s.lastIndexOf('</body>');
if(i<0)throw new Error('NO_BODY_END');

const cssText=`<style id="p1SkuCtaCss">
.p1SkuGuide{margin:0 0 14px;border:1px solid #D8E8E3;border-radius:12px;background:#F8FBF9;padding:12px 14px}
.p1H{font-size:14px;font-weight:600;color:#0F766E;margin-bottom:6px}
.p1Note{font-size:11px;color:#7A8B82;line-height:1.5;margin-bottom:8px}
.p1Grp{font-size:12px;font-weight:600;color:#16332C;margin:10px 0 2px}
.p1Row{display:flex;flex-wrap:wrap;gap:6px}
.p1Btn{display:inline-block;min-height:44px;line-height:44px;padding:0 14px;border:0;border-radius:10px;background:#0E7C71;color:#fff;font-size:13px;font-weight:600;cursor:pointer;margin:4px 5px 0 0}
.p1Btn.sec{background:#fff;color:#0E7C71;border:1px solid #CDE7DB}
@media(max-width:560px){.p1Btn{width:100%;text-align:center;margin:4px 0 0}}
</style>`;

// [id, CTA文案, 类别标签, 视图/形态定位值]
const SKUS=[
 ['body_signal','了解身体信号解读','解读','感知'],
 ['adult_consult','请顾问精读','解读','解读'],
 ['emotion_body','开启身心觉察','解读 + 打卡','干预'],
 ['dwelling_sync','申请居住环境评估','解读·深度','干预'],
 ['adult_recharge','开启 21 天安睡计划','陪同改善','干预'],
 ['adult_meridian','申请经络疏通评估','陪同改善','干预'],
 ['child_focus','为 TA 开启专注力计划','陪同改善','child'],
 ['child_mood','了解青少年情绪守护','陪同改善','child'],
 ['elder_care','了解长辈年度陪伴','陪同 + 跟踪','elder'],
 ['family_advisor','申请家族年度顾问','长期跟踪','family']
];
function esc(x){return String(null==x?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
var groups=[['解读类',SKUS.slice(0,4)],['陪同改善类',SKUS.slice(4,9)],['长期跟踪类',[SKUS[9]]]];
var grpHtml='';
groups.forEach(function(g){
  grpHtml+='<div class="p1Grp">'+esc(g[0])+'</div><div class="p1Row">';
  // onclick 单引号用 HTML 实体 &#39;，避免多层转义把反斜杠带进浏览器
  g[1].forEach(function(x){grpHtml+='<button type="button" class="p1Btn sec" onclick="fhSkuGo(&#39;'+x[0]+'&#39;)" data-p1="'+x[0]+'" title="'+esc(x[2])+'">'+esc(x[1])+'</button>'});
  grpHtml+='</div>';
});
var mapObj='{'+SKUS.map(function(x){return x[0]+':'+JSON.stringify(x[3])}).join(',')+'}';

const jsBody=`(function(){
  if(window.__p1SkuCtaDone)return;window.__p1SkuCtaDone=true;
  var D=document,SKU_VIEW=${mapObj};
  function call(fn,args){try{if(typeof window[fn]==='function')return window[fn].apply(window,args||[])}catch(e){}return null}
  window.fhSkuGo=function(id){
    try{if(typeof window.fhSvcGo==='function')window.fhSvcGo('sku',id)}catch(e){}
    try{if(typeof window.chPanelOpen==='function')window.chPanelOpen('energy')}catch(e){}
    var v=SKU_VIEW[id];
    if(v){
      if(v==='child'||v==='elder'||v==='family')setTimeout(function(){call('selectProdView',[v])},80);
      else setTimeout(function(){call('selectProdFormFilter',[v])},80);
    }
    return true;
  };
  function card(){
    var body=D.getElementById('chPanelBody');if(!body||D.getElementById('p1SkuGuide'))return;
    if(typeof CH_PANEL_CUR!=='undefined'&&CH_PANEL_CUR!=='energy')return;
    var h='<div id="p1SkuGuide" class="p1SkuGuide" data-p1="guide">'
      +'<div class="p1H">从异常到服务 · 10 项方案</div>'
      +'<div class="p1Note">指标以报告为准；未测评不推断。价格与交付由顾问评估后告知。</div>'
      +${JSON.stringify(grpHtml)}
      +'</div>';
    body.insertAdjacentHTML('afterbegin',h);
  }
  function wrap(){
    if(window.__p1PanelWrapped)return;
    if(typeof window.chPanelOpen!=='function')return;
    window.__p1PanelWrapped=true;
    var orig=window.chPanelOpen;
    window.chPanelOpen=function(kind){
      var r=orig.apply(this,arguments);
      try{if(kind==='energy')setTimeout(card,0)}catch(e){}
      return r;
    };
  }
  wrap();
  try{setTimeout(card,60)}catch(e){}
  window.__p1SkuCtaApi={go:window.fhSkuGo,card:card};
})();`;

const js=['<script id="p1SkuCtaBlock">'].concat(jsBody.split(LF)).concat(['</script>']);
const block=NL+cssText.split(LF).join(NL)+NL+js.join(NL)+NL;
fs.writeFileSync(FILE,s.slice(0,i)+block+s.slice(i),'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('P1_CLIENT_INJECTED',crypto.createHash('md5').update(Buffer.from(out)).digest('hex'),Buffer.byteLength(out,'utf8'),'loneLF=',(out.match(/(?<!\r)\n/g)||[]).length);
