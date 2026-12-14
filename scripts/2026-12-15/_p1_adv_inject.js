// P1 顾问端按 SKU 推荐：独立追加块，CRLF 保真、幂等、可剥离
// 真源：_publish_relay_newcloud/public/index.html（P0 线上态 f880afd1）
// 不改产品数据/发码/鉴权/后端；不重定义 P0 advSvcGuide；不绕过红线闸
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const LF=String.fromCharCode(10),NL=String.fromCharCode(13)+LF;
const s=fs.readFileSync(FILE,'utf8');
if(s.indexOf('p1SkuAdviceBlock')>=0){console.log('ALREADY_P1_ADV');process.exit(0)}
const i=s.lastIndexOf('</body>');
if(i<0)throw new Error('NO_BODY_END');

const cssText=`<style id="p1SkuAdviceCss">
.p1AdvBar{margin:0 0 14px;border:1px solid #D8E8E3;border-radius:12px;background:#F8FBF9;padding:10px 12px}
.p1AdvH{font-size:14px;font-weight:600;color:#0F766E;margin-bottom:6px}
.p1AdvRow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}
.p1AdvSel{min-height:40px;border:1px solid #CDE7DB;border-radius:9px;padding:0 8px;font-size:13px;color:#16332C;background:#fff;max-width:100%}
.p1AdvBtn{display:inline-block;min-height:44px;line-height:44px;padding:0 14px;border:0;border-radius:9px;background:#0E7C71;color:#fff;font-size:13px;font-weight:600;cursor:pointer;margin:4px 5px 0 0}
.p1AdvBtn.sec{background:#fff;color:#0E7C71;border:1px solid #CDE7DB}
@media(max-width:560px){.p1AdvBtn{width:100%;text-align:center;margin:4px 0 0}}
</style>`;

// 10 项 SKU 真源 name（取自 PRODUCT_LIB，用于按 id 定位 name）
const SKU_NAME={
 body_signal:'身体信号解读',adult_consult:'顾问精读 · 一对一解读',emotion_body:'身心觉察 · 情绪身体翻译',
 dwelling_sync:'人宅同构 · 居住环境气场评估',adult_recharge:'精力回充 · 安睡计划',adult_meridian:'经络疏通 · 十次服务',
 child_focus:'专注力成长计划',child_mood:'青少年情绪守护',elder_care:'长辈安康陪伴',family_advisor:'家族年度顾问'
};
var optHtml='<option value="">选择服务专项…</option>';
Object.keys(SKU_NAME).forEach(function(k){optHtml+='<option value="'+k+'">'+SKU_NAME[k].replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')+'</option>'});

const jsBody=`(function(){
  if(window.__p1SkuAdviceDone)return;window.__p1SkuAdviceDone=true;
  var D=document,NAMES=${JSON.stringify(SKU_NAME)};
  function call(fn,args){try{if(typeof window[fn]==='function')return window[fn].apply(window,args||[])}catch(e){}return null}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
  function toast(m){try{if(typeof window.showToast==='function')window.showToast(m)}catch(e){}}
  window.advSkuGo=function(action,cid,id){
    cid=cid||'';
    if(action==='push'){
      if(!id){toast('请先选择服务专项');return false}
      var name=NAMES[id]||'';
      if(!name){toast('产品库未找到该专项');return false}
      // 沿用 pushProduct 既有红线闸：其依赖 state.pracCid 取客户做危机/红旗判断。
      // 客户主档上下文只有 detailId，故临时注入 pracCid，调用后恢复，绝不绕过闸。
      var prev=null,had=false;
      try{had=('pracCid' in state);prev=state.pracCid;state.pracCid=cid}catch(e){}
      try{call('pushProduct',[name])}catch(e){}
      try{had?state.pracCid=prev:(delete state.pracCid)}catch(e){}
      return true;
    }
    if(action==='task'){call('mgGo',['workqueue','taskmgmt']);return true}
    if(action==='delivery'){call('mgGo',['paidsvc','delivery']);return true}
    return false;
  };
  function bar(){
    var body=D.getElementById('detailBody');if(!body||D.getElementById('p1AdvSkuBar'))return;
    var bg=D.getElementById('modalBg');if(bg&&bg.classList&&!bg.classList.contains('on'))return;
    var cid='';try{cid=(typeof state!=='undefined'&&state.detailId)||''}catch(e){}
    var id=/^[A-Za-z0-9_-]+$/.test(String(cid))?String(cid):'';
    var label='';try{if(typeof getClient==='function'){var c=getClient(cid);label=c&&(c.name||c.nick)||''}}catch(e){}
    var h='<div id="p1AdvSkuBar" class="p1AdvBar" data-p1="advsku">'
      +'<div class="p1AdvH">按服务推荐 · '+esc(label||cid||'当前客户')+'</div>'
      +'<div class="p1AdvRow">'
      +'<select id="p1AdvSkuSel" class="p1AdvSel" aria-label="选择服务专项">'+${JSON.stringify(optHtml)}+'</select>'
      +'<button type="button" class="p1AdvBtn" onclick="advSkuGo(\\'push\\',\\''+id+'\\',document.getElementById(\\'p1AdvSkuSel\\').value)" data-p1="adv-push">推荐该专项</button>'
      +'<button type="button" class="p1AdvBtn sec" onclick="advSkuGo(\\'task\\',\\''+id+'\\')" data-p1="adv-task">建打卡任务</button>'
      +'<button type="button" class="p1AdvBtn sec" onclick="advSkuGo(\\'delivery\\',\\''+id+'\\')" data-p1="adv-delivery">服务交付</button>'
      +'</div></div>';
    body.insertAdjacentHTML('afterbegin',h);
  }
  function wrap(){
    if(window.__p1DetailWrapped)return;
    if(typeof window.renderDetailTab!=='function')return;
    window.__p1DetailWrapped=true;
    var orig=window.renderDetailTab;
    window.renderDetailTab=function(){
      var r=orig.apply(this,arguments);
      setTimeout(bar,0);
      return r;
    };
  }
  wrap();
  try{setTimeout(bar,60)}catch(e){}
  window.__p1SkuAdviceApi={go:window.advSkuGo,bar:bar};
})();`;

const js=['<script id="p1SkuAdviceBlock">'].concat(jsBody.split(LF)).concat(['</script>']);
const block=NL+cssText.split(LF).join(NL)+NL+js.join(NL)+NL;
fs.writeFileSync(FILE,s.slice(0,i)+block+s.slice(i),'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('P1_ADV_INJECTED',crypto.createHash('md5').update(Buffer.from(out)).digest('hex'),Buffer.byteLength(out,'utf8'),'loneLF=',(out.match(/(?<!\r)\n/g)||[]).length);
