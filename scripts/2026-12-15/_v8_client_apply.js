// V8 客户端前置作答上行追加块：包裹全局 apiPost，提交时补 specAns。原字节逐字保留。
const fs=require('fs');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v8_client_20261214/index.html';
const ID='fhesSpecUpScript';
let html=fs.readFileSync(FILE,'utf8');
const bak=fs.readFileSync(BAK,'utf8');

if(html.indexOf('<script id="'+ID+'">')>=0){console.log('ALREADY_APPLIED');process.exit(0)}
if(html!==bak){console.log('SOURCE_MISMATCH_ABORT');process.exit(3)}

const lines=[
'<script id="'+ID+'">',
'(function(){',
'  if(window.__fhesSpecUpWrapped)return;',
'  if(typeof apiPost!=="function")return;',
'  window.__fhesSpecUpWrapped=true;',
'  var _orig=apiPost;',
'  window.__fhesApiPostOrig=_orig;',
'  function clip(v,n){v=(v==null?"":String(v)).replace(/\\s+/g," ").trim();return v.length>n?v.slice(0,n):v}',
'  function buildSpecAns(mid){',
'    try{',
'      var sm=(typeof memberSpec==="function")?memberSpec(mid):null;',
'      var sheets=(sm&&sm.sheets)||{};',
'      var ids=Object.keys(sheets).slice(0,3),out=[];',
'      for(var i=0;i<ids.length;i++){',
'        var sid=ids[i],rec=sheets[sid];',
'        if(!rec||!rec.ts)continue;',
'        var ans=rec.ans||{},items=[],keys=Object.keys(ans).slice(0,12);',
'        var sh=(typeof specSheetById==="function")?specSheetById(sid):null;',
'        var qs=(sh&&sh.qs)||[];',
'        for(var j=0;j<keys.length;j++){',
'          var qid=keys[j],a=ans[qid],v=(a&&typeof a==="object")?a.v:a;',
'          var q=null;',
'          for(var k=0;k<qs.length;k++){if(qs[k]&&qs[k].id===qid){q=qs[k];break}}',
'          var qt=(q&&(q.q||q.text||q.title||q.n))||qid;',
'          items.push({q:qid,qt:clip(qt,40),v:clip(v,60)});',
'        }',
'        out.push({sid:sid,n:items.length,ts:rec.ts||0,core:!!rec.core,items:items});',
'      }',
'      return out.length?out:null;',
'    }catch(e){return null}',
'  }',
'  apiPost=function(path,obj,ctx){',
'    try{',
'      if(typeof path==="string"&&path.indexOf("/api/submit/")===0&&obj&&obj.specItems&&obj.memberId){',
'        var sa=buildSpecAns(obj.memberId);',
'        if(sa)obj.specAns=JSON.stringify(sa);',
'      }',
'    }catch(e){}',
'    return _orig.apply(window,arguments);',
'  };',
'  window.apiPost=apiPost;',
'  window.fhesSpecUpBuild=buildSpecAns;',
'})();',
'</script>'
];
const block=lines.join('\r\n');

const idx=html.lastIndexOf('</body>');
if(idx<0){console.log('NO_BODY');process.exit(4)}
// 插入 block + \r\n
const next=html.slice(0,idx)+block+'\r\n'+html.slice(idx);

// 精确验证：剥离 block+\r\n 后必须等于备份
const a=next.indexOf('<script id="'+ID+'">');
const b=next.indexOf('</script>',a)+9; // </script> 结束
const stripped=next.slice(0,a)+next.slice(b+2); // 去掉插入的 \r\n
if(stripped!==bak){console.log('STRIPPED_NOT_EQUAL_ABORT');process.exit(5)}

fs.writeFileSync(FILE,next,'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('STRIPPED_EQUALS_BAK=true');
console.log('WROTE bytes='+Buffer.byteLength(out,'utf8'));
console.log('loneLF='+(out.match(/(^|[^\r])\n/g)||[]).length);
console.log('blockUnique='+((out.match(new RegExp('<script id="'+ID+'">','g'))||[]).length));
