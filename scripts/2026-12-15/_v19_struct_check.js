// V19 结构校验：当前真源整页编译/loneLF/标记/字节增量（V18 基线 → V19）
const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
const base='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/';
const md5=x=>crypto.createHash('md5').update(x).digest('hex').slice(0,8);
let ok=true;
function check(side){
  const live=side==='CLI'?base+'_publish_relay_oldcloud_export/index.html':base+'_publish_relay_newcloud/public/index.html';
  const bak=side==='CLI'?base+'_bak_v19_client_20261214/index.html':base+'_bak_v19_adv_20261214/index.html';
  let full=fs.readFileSync(live,'utf8');
  // V20/V21 追加块属于后续版本，历史 V19 基线校验须先剥离（语义与 V8/V18 补剥一致）
  const V21S='\r\n<style id="v21RoleHubCss">',V21E='</script>\r\n';
  const a21=full.indexOf(V21S),b21=a21>=0?full.indexOf(V21E,a21):-1;
  if(a21>=0&&b21>a21)full=full.slice(0,a21)+full.slice(b21+V21E.length);
  const a20=full.indexOf('\r\n<style id="v20BellCss">'),b20=a20>=0?full.indexOf('</script>\r\n',a20):-1;
  const V20_END='</script>\r\n';
  const html=a20>=0&&b20>a20?full.slice(0,a20)+full.slice(b20+V20_END.length):full;
  const raw=fs.readFileSync(live);
  const bakHtml=fs.readFileSync(bak,'utf8');
  const lf=(raw.toString('binary').match(/\n/g)||[]).length,crlf=(raw.toString('binary').match(/\r\n/g)||[]).length;
  const blocks=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(b=>b.trim());
  let bad=0;blocks.forEach(b=>{try{new vm.Script(b)}catch(e){bad++}});
  const marks=side==='CLI'
    ?['pickV19Layer','v19NormStages','mfLS','mfStillWorking','mfFamilyPhase'].map(k=>[k,(html.split(k).length-1)])
    :['v19LayerCardBlock','cfLS','cfStillWorking','cfFamilyPhase'].map(k=>[k,(html.split(k).length-1)]);
  const marksOk=marks.every(([k,n])=>n>0);
  const delta=Buffer.byteLength(html)-Buffer.byteLength(bakHtml);
  const r={side,liveMd5:md5(html),bytes:Buffer.byteLength(html),loneLF:lf-crlf,scripts:blocks.length,bad,marks,marksOk,delta,expectDelta:side==='CLI'?4919:9503};
  const pass=loneOK(r)&&bad===0&&marksOk&&r.delta===r.expectDelta;
  r.result=pass?'PASS':'FAIL';if(!pass)ok=false;
  console.log(JSON.stringify(r,null,2));return pass;
}
function loneOK(r){return r.loneLF===0}
const all=[check('CLI'),check('ADV')].every(Boolean);
console.log(all?'V19_STRUCT_OK':'V19_STRUCT_FAIL');
process.exit(all?0:1);
