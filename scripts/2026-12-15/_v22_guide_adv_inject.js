// V22 顾问端服务引导 P0：独立追加块，CRLF 保真、幂等、可剥离
// 真源：_publish_relay_newcloud/public/index.html；不改鉴权/后端/发码/产品主数据
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const CR=String.fromCharCode(13),LF=String.fromCharCode(10),NL=CR+LF;
const s=fs.readFileSync(FILE,'utf8');
if(s.indexOf('v22AdvGuideBlock')>=0){console.log('ALREADY_V22_ADV');process.exit(0)}
const i=s.lastIndexOf('</body>');
if(i<0)throw new Error('NO_BODY_END');

const cssText=`<style id="v22AdvGuideCss">
.v22AdvNext{margin:0 0 14px;border:1px solid #D8E8E3;border-radius:12px;background:#F8FBF9;padding:10px 12px}
.v22AdvH{font-size:14px;font-weight:600;color:#0F766E;margin-bottom:6px}
.v22AdvRow{display:flex;flex-wrap:wrap;gap:6px}
.v22AdvBtn{display:inline-block;min-height:44px;line-height:44px;padding:0 14px;border:0;border-radius:9px;background:#0E7C71;color:#fff;font-size:13px;font-weight:600;cursor:pointer;margin:4px 5px 0 0}
.v22AdvBtn.sec{background:#fff;color:#0E7C71;border:1px solid #CDE7DB}
@media(max-width:560px){.v22AdvBtn{width:100%;text-align:center;margin:5px 0 0}}
</style>`;

const jsBody=`(function(){
  if(window.__v22AdvGuideDone)return;window.__v22AdvGuideDone=true;
  var D=document;
  function call(fn,args){try{if(typeof window[fn]==='function')return window[fn].apply(window,args||[])}catch(e){}return null}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
  window.advSvcGuide=function(action,cid){
    try{cid=cid||(typeof state!=='undefined'&&state.detailId)||''}catch(e){cid=cid||''}
    switch(action){
      case 'recommend': call('v17SvcCardOpen',[]); break;
      case 'task': call('mgGo',['workqueue','taskmgmt']); break;
      case 'reeval': call('csMarkReeval',[cid,14]);call('renderReports',[]); break;
      case 'anomaly': call('mgGo',['acts','anomaly']); break;
      case 'delivery': call('mgGo',['paidsvc','delivery']); break;
      default: break;
    }
    return true;
  };
  function wrapDetail(){
    if(window.__v22DetailWrapped)return;
    if(typeof window.renderDetailTab!=='function')return;
    window.__v22DetailWrapped=true;
    var orig=window.renderDetailTab;
    window.renderDetailTab=function(){
      var r=orig.apply(this,arguments);
      setTimeout(nextBar,0);
      return r;
    };
  }
  function nextBar(){
    var body=D.getElementById('detailBody');if(!body||D.getElementById('v22AdvNext'))return;
    var bg=D.getElementById('modalBg');
    if(bg&&bg.classList&&!bg.classList.contains('on'))return;
    var cid='';try{cid=(typeof state!=='undefined'&&state.detailId)||''}catch(e){}
    var id=/^[A-Za-z0-9_-]+$/.test(String(cid))?String(cid):'';
    var h='<div id="v22AdvNext" class="v22AdvNext" data-v22="advnext">'
      +'<div class="v22AdvH">下一步服务 · '+esc(cid)+'</div>'
      +'<div class="v22AdvRow">'
      +'<button type="button" class="v22AdvBtn" onclick="advSvcGuide(\\'recommend\\',\\''+id+'\\')" data-v22="adv-recommend">推荐服务</button>'
      +'<button type="button" class="v22AdvBtn sec" onclick="advSvcGuide(\\'task\\',\\''+id+'\\')" data-v22="adv-task">建打卡任务</button>'
      +'<button type="button" class="v22AdvBtn sec" onclick="advSvcGuide(\\'reeval\\',\\''+id+'\\')" data-v22="adv-reeval">标记已复评</button>'
      +'<button type="button" class="v22AdvBtn sec" onclick="advSvcGuide(\\'anomaly\\',\\''+id+'\\')" data-v22="adv-anomaly">异常池</button>'
      +'</div></div>';
    body.insertAdjacentHTML('afterbegin',h);
  }
  wrapDetail();
  window.__v22AdvGuideApi={go:window.advSvcGuide,nextBar:nextBar};
})();`;

const js=['<script id="v22AdvGuideBlock">'].concat(jsBody.split(LF)).concat(['</script>']);
const block=NL+cssText.split(LF).join(NL)+NL+js.join(NL)+NL;
fs.writeFileSync(FILE,s.slice(0,i)+block+s.slice(i),'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('V22_ADV_INJECTED',crypto.createHash('md5').update(Buffer.from(out)).digest('hex'),Buffer.byteLength(out,'utf8'),'loneLF=',(out.match(/(?<!\r)\n/g)||[]).length);
