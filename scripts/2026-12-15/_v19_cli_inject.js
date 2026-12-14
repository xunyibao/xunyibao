// V19 CLI 端真源内联改动：3 处引擎接线 + 2 处字段登记 + 1 处报告口径注记
// 每处锚点精确断言命中 1 次，CRLF 保真，任一不吻合立即中止
const fs = require('fs');
const FILE = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
let s = fs.readFileSync(FILE, 'utf8');
const before = Buffer.byteLength(s, 'utf8');
const md5 = x => require('crypto').createHash('md5').update(x, 'utf8').digest('hex').slice(0, 8);
if (md5(s) !== 'fb6b7149') { console.error('ABORT: baseline md5 mismatch', md5(s)); process.exit(1); }

function rep(tag, oldStr, newStr) {
  const n = s.split(oldStr).length - 1;
  if (n !== 1) { console.error('ABORT [' + tag + ']: anchor count=' + n); process.exit(1); }
  s = s.replace(oldStr, newStr);
  console.log('OK [' + tag + '] +' + (Buffer.byteLength(newStr) - Buffer.byteLength(oldStr)) + 'B');
}

// ── 1. algoCurProfile：读出分层字段 ──
rep('curProfile',
  'p={age:void 0!==f[i].age?Number(f[i].age):null,gender:f[i].gender||"",relation:f[i].relation||"",hasDis:algoHasDis(f[i])};',
  'p={age:void 0!==f[i].age?Number(f[i].age):null,gender:f[i].gender||"",relation:f[i].relation||"",hasDis:algoHasDis(f[i]),lifeBand:f[i].lifeBand||"",lifeStage:f[i].lifeStage||[],stillWorking:!!f[i].stillWorking,familyPhase:f[i].familyPhase||""};'
);

// ── 2. 新增 pickV19Layer（人生期优先、年龄段修正）放在 algoCurProfile 之前 ──
const anchorFn = 'function algoCurProfile(mid){';
const pickFn = [
  'function v19NormStages(x){if(x==null||x==="")return[];return Array.isArray(x)?x.slice():[x]}',
  'function pickV19Layer(p){p=p||{};',
    'var a=Number(p.age),band=p.lifeBand||(a>=60?"senior":a>=36?"adult":a>=18?"youth":a>0?"child":"");',
    'var st=v19NormStages(p.lifeStage),work=!!p.stillWorking,has=function(x){return st.indexOf(x)>=0};',
    'if(band==="senior"){',
      'if(work||has("career"))return{model:"B",gate:"poju",reason:"年长仍在职/创业，按破局期口径，不按普通退休"};',
      'if(has("care"))return{model:"B",gate:"poju",reason:"年长承担赡养责任，按破局期口径"};',
      'if(has("transition"))return{model:"B",gate:"poju",reason:"年长转型突破，按破局期口径"};',
      'return{model:"C",gate:"rongtong",reason:"退休/空巢，按融通期口径"};',
    '}',
    'if(band==="child"||band==="youth"||has("study"))return{model:"A",gate:"chuji",reason:"求学/年轻筑基期"};',
    'if(has("transition"))return{model:"B",gate:"poju",reason:"转型期寻求突破，按破局期口径"};',
    'if(has("career")||has("family")||has("care")||p.familyPhase==="childhood"||p.familyPhase==="school")return{model:"B",gate:"poju",reason:"事业冲刺/育儿/赡养，按破局期口径"};',
    'if(has("retire"))return{model:"C",gate:"rongtong",reason:"退休/子女独立，按融通期口径"};',
    'return{model:"A",gate:"chuji",reason:"未登记人生期，默认筑基期"};',
  '}',
  ''
].join('\r\n');
rep('pickV19Layer', anchorFn, pickFn + anchorFn);

// ── 3. weightedTotal：按分层选 model（调用点不传参，一处覆盖全部）──
rep('weightedTotal',
  'function weightedTotal(scores,model){var _hasA=void 0!==ALGO,',
  'function weightedTotal(scores,model){try{if(!model&&"function"==typeof pickV19Layer){var _pv=pickV19Layer("function"==typeof algoCurProfile&&"function"==typeof algoCurMid?algoCurProfile(algoCurMid()):null);_pv&&_pv.model&&(model=_pv.model)}}catch(e){}var _hasA=void 0!==ALGO,'
);

// ── 4. saveMember：写入分层字段 ──
rep('saveMember',
  'age:parseInt(document.getElementById("mfAge").value)||"",role:"member",isMinor:minor,',
  'age:parseInt(document.getElementById("mfAge").value)||"",lifeBand:"",lifeStage:[],stillWorking:false,familyPhase:"",role:"member",isMinor:minor,'
);

// ── 5. 成员表单：加「人生期/事业状态/家庭阶段」登记控件 ──
rep('memberForm',
  '<div class="auth-field"><label>年龄</label><input type="number" id="mfAge" placeholder="岁" min="0" max="120"></div>',
  '<div class="auth-field"><label>年龄</label><input type="number" id="mfAge" placeholder="岁" min="0" max="120"></div>' +
  '<div class="auth-field"><label>人生期（可多选）</label><div id="mfLifeStage" style="display:flex;flex-wrap:wrap;gap:6px">' +
  [['study','求学'],['career','事业冲刺'],['transition','转型突破'],['family','育儿/家庭'],['care','赡养父母'],['retire','退休/空巢']]
    .map(function(x){return '<label style="display:inline-flex;align-items:center;gap:3px;font-size:13px;margin:0"><input type="checkbox" class="mfLS" value="'+x[0]+'">'+x[1]+'</label>'}).join('') +
  '</div></div>' +
  '<div class="auth-field" style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="mfStillWorking" style="width:16px;height:16px"><label for="mfStillWorking" style="margin:0;cursor:pointer">仍在职/创业（含 60 岁以上）</label></div>' +
  '<div class="auth-field"><label>家庭阶段</label><select id="mfFamilyPhase" style="width:100%;padding:11px 12px;border:1px solid var(--border);border-radius:10px;font-size:14px;background:#FAFBFC">' +
  [['','未指定'],['newly','新婚/组建3年内'],['childhood','0-6岁子女'],['school','学龄子女'],['empty','子女独立/空巢'],['eldercare','赡养双方父母']]
    .map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>'}).join('') + '</select></div>'
);

// ── 6. saveMember：读取表单分层控件写回 m（在 m 定义之后追加）──
rep('saveMemberFields',
  'fm.members.push(m),_famDedupeGroup(fm),',
  'm.lifeBand=(parseInt(m.age,10)||0)>=60?"senior":(parseInt(m.age,10)||0)>=36?"adult":(parseInt(m.age,10)||0)>=18?"youth":(parseInt(m.age,10)||0)>0?"child":"";' +
  'var _lsEls=document.querySelectorAll(".mfLS"),_ls=[];for(var _li=0;_li<_lsEls.length;_li++)if(_lsEls[_li].checked)_ls.push(_lsEls[_li].value);' +
  'm.lifeStage=_ls;m.stillWorking=!!(document.getElementById("mfStillWorking")&&document.getElementById("mfStillWorking").checked);' +
  'm.familyPhase=(document.getElementById("mfFamilyPhase")&&document.getElementById("mfFamilyPhase").value)||"";' +
  'fm.members.push(m),_famDedupeGroup(fm),'
);

// ── 7. 报告口径注记：随分层模型动态显示 ──
rep('rptNote',
  'rptNote("综合评分核算口径","综合分为六指数加权平均：身心和谐与活力各 0.25，自我成长 0.20，其余各 0.10；低于 50 分的维度权重保底 0.10。未作答维度记「未自查」，不按满分计入。")',
  'rptNote("综合评分核算口径",(function(){var _pv="function"==typeof pickV19Layer&&"function"==typeof algoCurProfile&&"function"==typeof algoCurMid?pickV19Layer(algoCurProfile(algoCurMid())):null,_mo=_pv&&_pv.model||"A",_nm={A:"筑基期",B:"破局期",C:"融通期"},_w={A:"身心和谐与活力各 0.25，自我成长 0.20，其余各 0.10",B:"洞察判断力与掌控感各 0.25，自我成长 0.20，丰盛感 0.15，身心和谐 0.05、身体电量 0.10",C:"身心和谐 0.20、丰盛感 0.20、掌控感 0.20，身体电量与自我成长各 0.15、洞察 0.10"};return "当前采用「"+(_nm[_mo]||"筑基期")+"」权重（按年龄段×人生期分层）："+_w[_mo]+"；低于 50 分的维度权重保底 0.10。未作答维度记「未自查」，不按满分计入。分层依据："+(_pv&&_pv.reason||"未登记")})())'
);

const after = Buffer.byteLength(s, 'utf8');
const crlf = (s.match(/\r\n/g) || []).length, lone = (s.match(/\n/g) || []).length - crlf;
if (lone !== 0) { console.error('ABORT: loneLF introduced=' + lone); process.exit(1); }
fs.writeFileSync(FILE, s, 'utf8');
console.log('CLI injected: ' + before + ' -> ' + after + 'B (+' + (after - before) + '), md5 ' + md5(s) + ', loneLF=0');
