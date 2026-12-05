'use strict';
/**
 * D4b 路线A 本地实施器：Buffer 字节级定点替换 src/consultant/app.js。
 * 用法：
 *   node docs/QA_D4b_routeA/_impl_d4b_routeA.js            # dry-run，仅核验命中数
 *   node docs/QA_D4b_routeA/_impl_d4b_routeA.js --apply    # 实际写入（UTF-8 Buffer）
 * 铁律：每个 old 串必须命中恰好 1 次；中文 UTF-8 不用 string.length/len(str) 计字节数。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '../..');
const TARGET = path.join(ROOT, 'src/consultant/app.js');
const APPLY = process.argv.indexOf('--apply') >= 0;

/** LF 文本 → CRLF（目标文件为纯 CRLF） */
function crlf(s) {
  return s.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
}

const PARSER_BLOCK = `/* ===== D4b 路线A：客户旅程打卡进度（个人 uid 轨）→ 顾问端只读展示 =====
   合法键 wb_fhes_u_<uid>_journey_<mid>；值 {v,mid,updatedAt,stages:[{id,period,goal,done,doneTs,status,actions:[{id,text,done,doneTs}]}]}
   快照判新键 wb_fhes_journey_snapat_<mid> 无 u_ 前缀，正则天然不匹配。零新增采集、relay 零改。 */
var SELF_JOURNEY_RE=/^wb_fhes_u_.+?_journey_(.+)$/;
function pickSelfJourney(sd){
  var out={};
  if(!sd||!sd.data)return out;
  try{
    var d=sd.data,ks=Object.keys(d);
    for(var i=0;i<ks.length;i++){
      var mt=SELF_JOURNEY_RE.exec(ks[i]);if(!mt)continue;
      var rec=_parseObj(d[ks[i]]);if(!rec||typeof rec!=='object'||Array.isArray(rec))continue;
      var rawStages=Array.isArray(rec.stages)?rec.stages:[],norm=[];
      for(var j=0;j<rawStages.length;j++){
        var s=rawStages[j];if(!s||typeof s!=='object')continue;
        var rawActs=Array.isArray(s.actions)?s.actions:[],acts=[];
        for(var k=0;k<rawActs.length;k++){
          var a=rawActs[k];if(!a||typeof a!=='object')continue;
          acts.push({text:String(a.text||''),done:!!a.done,doneTs:Number(a.doneTs||0)||0});
        }
        norm.push({id:String(s.id||''),period:String(s.period||''),goal:String(s.goal||''),
          done:!!s.done,doneTs:Number(s.doneTs||0)||0,status:String(s.status||''),actions:acts});
      }
      if(!norm.length)continue;
      out[mt[1]||'me']={updatedAt:Number(rec.updatedAt||0)||0,stages:norm};
    }
  }catch(e){ return {}; }
  return out;
}
`;

const VIEW_BLOCK = `/* ===== D4b 路线A：客户旅程进度只读块（人的语言；绝不展示 raw 分值/工具名/内部键名） ===== */
var D4B_JOURNEY_TOOL_RE=/^(tanwei|wendao|weiyisheng|rootscan|wy)$/i;
function d4bJourneySafeText(v){
  var s=String(v||'').trim().replace(/[（(][^）)]*题[^）)]*[）)]/g,'').replace(/\\s+/g,' ');
  if(!s||D4B_JOURNEY_TOOL_RE.test(s)||/(score|raw|sev|分值|得分|题数|severity)/i.test(s))return '';
  return s.slice(0,40);
}
function d4bJourneyLabel(st){
  var id=String((st&&st.id)||'');
  var byId={c1:'第1周 · 降低执行难度',c2:'第2-4周 · 稳定节律',c3:'第30天后 · 复评与扩展'};
  if(byId[id])return byId[id];
  var p=d4bJourneySafeText((st&&st.period)||'');
  if(/^第[\\d\\-—~]+周/.test(p))return p;
  return '旅程阶段';
}
function d4bJourneyTime(ts){
  var t=Number(ts||0)||0;if(!t)return '';
  if(t>1e9&&t<1e12)t=t*1000;
  try{return new Date(t).toLocaleString('zh-CN')}catch(e){return ''}
}
function consJourneyProgressHtml(cid){
  try{
    if(!cid)return '';
    var c=consClientByKey(cid),j=(c&&c.cloudJourney)||null,mids=Object.keys(j||{});
    var h='<div style="margin-top:12px;padding:10px;border:1px solid #c7e8d8;background:#f3fbf7;border-radius:8px"><div style="font-size:13px;font-weight:700;color:#1F7A5C">客户旅程进度（履约回执 · 只读）</div>';
    if(!mids.length)return h+'<div style="font-size:12px;color:#64748B;margin-top:6px">客户尚未同步旅程进度。</div></div>';
    for(var mi=0;mi<mids.length;mi++){
      var rec=j[mids[mi]]||{},stages=Array.isArray(rec.stages)?rec.stages:[],items=[];
      for(var si=0;si<stages.length;si++){
        var st=stages[si]||{},doneActs=[],acts=Array.isArray(st.actions)?st.actions:[];
        for(var ai=0;ai<acts.length;ai++){
          var a=acts[ai]||{};
          if(!a.done)continue;
          var txt=d4bJourneySafeText(a.text);if(!txt)continue;
          var at=d4bJourneyTime(a.doneTs);
          doneActs.push(txt+(at?('（'+at+'）'):''));
        }
        if(st.done||doneActs.length){
          var when=d4bJourneyTime(st.doneTs);
          items.push(d4bJourneyLabel(st)+'：已完成'+(doneActs.length?doneActs.join('、'):'本阶段动作')+(when?('，完成于 '+when):''));
        }
      }
      h+='<div style="font-size:12px;color:#334155;margin-top:6px">';
      if(!items.length)h+='客户尚未同步旅程进度。';
      else for(var ii=0;ii<items.length;ii++)h+='<div style="margin-bottom:4px">· '+escHtml(items[ii])+'</div>';
      h+='</div>';
      var up=d4bJourneyTime(rec.updatedAt);
      if(up)h+='<div style="font-size:11px;color:#64748B;margin-top:4px">最近同步：'+escHtml(up)+'</div>';
    }
    return h+'</div>';
  }catch(e){ return ''; }
}
`;

const replacements = [
  {
    label: 'R1 新增 SELF_JOURNEY_RE + pickSelfJourney（紧跟 pickSelfDeliverables 之后）',
    old: `    out[mt[1]].push(rec);
  }
  return out;
}
var SELF_CONSENT_RE=/^wb_fhes_u_.+?_rptconsent$/;`,
    neu: `    out[mt[1]].push(rec);
  }
  return out;
}
${PARSER_BLOCK}var SELF_CONSENT_RE=/^wb_fhes_u_.+?_rptconsent$/;`
  },
  {
    label: 'R2 syncAll 已有客户分支挂载 cloudJourney',
    old: `      var _cDlv=pickSelfDeliverables(u.selfData);   // W3 履约成果解析（不改既有合并逻辑）
      if(_cDlv.weekly.length||_cDlv.brief.length||_cDlv.meeting.length)consDlvUpsert(u.id,_cDlv);`,
    neu: `      var _cDlv=pickSelfDeliverables(u.selfData);   // W3 履约成果解析（不改既有合并逻辑）
      if(_cDlv.weekly.length||_cDlv.brief.length||_cDlv.meeting.length)consDlvUpsert(u.id,_cDlv);
      try{
        var _cJny=pickSelfJourney(u.selfData);
        if(Object.keys(_cJny).length)up.cloudJourney=_cJny;   // D4b 路线A：客户旅程进度（个人 uid 轨）
      }catch(e){}`
  },
  {
    label: 'R3 syncAll 新建客户分支挂载 cloudJourney',
    old: `          cloudRptConsent:pickSelfRptConsent(u.selfData),     // V3.9.130 报告授权（成员 × 阶段）
          cloudAsmt:_newAsmt,                                // V3.9.28 成员自查记录（V3.9.117 含跨账号融合）`,
    neu: `          cloudRptConsent:pickSelfRptConsent(u.selfData),     // V3.9.130 报告授权（成员 × 阶段）
          cloudJourney:pickSelfJourney(u.selfData),           // D4b 路线A：客户旅程进度（个人 uid 轨）
          cloudAsmt:_newAsmt,                                // V3.9.28 成员自查记录（V3.9.117 含跨账号融合）`
  },
  {
    label: 'R4 新增只读展示 helper（置于 renderDeliverables 之前）',
    old: `function renderDeliverables(){`,
    neu: `${VIEW_BLOCK}function renderDeliverables(){`
  },
  {
    label: 'R5 renderDeliverables 挂载只读块（合规提示行之前）',
    old: `  h+='<div style="font-size:11px;color:var(--mut);margin-top:12px">合规：成果须客户授权后可见；个体结果不经单独授权不展示；非医学评估口径，医疗红线 400-161-9995。</div></div></div>';`,
    neu: `  try{h+=consJourneyProgressHtml(cid)}catch(e){}
  h+='<div style="font-size:11px;color:var(--mut);margin-top:12px">合规：成果须客户授权后可见；个体结果不经单独授权不展示；非医学评估口径，医疗红线 400-161-9995。</div></div></div>';`
  }
];

function main() {
  const buf = fs.readFileSync(TARGET);
  const text = buf.toString('utf8');
  const beforeMd5 = crypto.createHash('md5').update(buf).digest('hex');
  const beforeBytes = buf.length;
  console.log('TARGET=' + TARGET);
  console.log('BASE md5=' + beforeMd5 + ' bytes=' + beforeBytes);
  console.log('MODE=' + (APPLY ? 'APPLY' : 'DRYRUN'));

  let out = text;
  let bad = false;
  replacements.forEach(function (r, i) {
    const oldS = crlf(r.old), newS = crlf(r.neu);
    const n = out.split(oldS).length - 1;
    console.log('R' + (i + 1) + ' hits=' + n + '  ' + r.label);
    if (n !== 1) { bad = true; return; }
    out = out.split(oldS).join(newS);
  });
  if (bad) {
    console.log('DRYRUN RESULT=FAIL（命中数必须为 1，未写盘）');
    process.exit(2);
  }
  const outBuf = Buffer.from(out, 'utf8');
  const afterMd5 = crypto.createHash('md5').update(outBuf).digest('hex');
  console.log('AFTER md5=' + afterMd5 + ' bytes=' + outBuf.length + ' delta=' + (outBuf.length - beforeBytes));
  console.log('CRLF-only=' + (out.split('\r\n').join('').indexOf('\n') === -1));
  if (!APPLY) {
    console.log('DRYRUN RESULT=OK（未写盘）');
    return;
  }
  fs.writeFileSync(TARGET, outBuf);
  const check = fs.readFileSync(TARGET);
  console.log('WROTE md5=' + crypto.createHash('md5').update(check).digest('hex') + ' bytes=' + check.length);
}
main();
