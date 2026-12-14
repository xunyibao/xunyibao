// V19 ADV 端真源内联改动：客户登记表单加分层字段 + saveClient 保存字段
// 每处锚点精确断言命中 1 次，CRLF 保真
const fs = require('fs');
const FILE = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
let s = fs.readFileSync(FILE, 'utf8');
const before = Buffer.byteLength(s, 'utf8');
const md5 = x => require('crypto').createHash('md5').update(x, 'utf8').digest('hex').slice(0, 8);
if (md5(s) !== 'ac7bf069') { console.error('ABORT: baseline md5 mismatch', md5(s)); process.exit(1); }

function rep(tag, oldStr, newStr) {
  const n = s.split(oldStr).length - 1;
  if (n !== 1) { console.error('ABORT [' + tag + ']: anchor count=' + n); process.exit(1); }
  s = s.replace(oldStr, newStr);
  console.log('OK [' + tag + '] +' + (Buffer.byteLength(newStr) - Buffer.byteLength(oldStr)) + 'B');
}

// ── 1. 客户登记表单：cf-age 之后插入分层字段 ──
// 目标真源片段（用单引号包裹的 HTML 拼接语句）
const anchor = "html+='<div class=\"form-field\"><label>年龄</label><input type=\"number\" id=\"cf-age\" value=\"'+(c?c.age:'')+'\" placeholder=\"年龄\"></div>';";
// 追加内容：全部用外层双引号 JS 字符串，内部 HTML 用单引号，避免与真源风格冲突
let add = '';
add += "html+='<div class=\"form-field\"><label>人生期（可多选）</label>';";
const stages = [['study','求学'],['career','事业冲刺'],['transition','转型突破'],['family','育儿/家庭'],['care','赡养父母'],['retire','退休/空巢']];
stages.forEach(function(x){
  add += "html+='<label style=\"display:inline-flex;align-items:center;gap:3px;margin:0 10px 0 0;font-size:13px\"><input type=\"checkbox\" class=\"cfLS\" value=\"" + x[0] + "\"' + ((c&&c.lifeStage||[]).indexOf('" + x[0] + "')>=0?' checked':'') + '>" + x[1] + "</label>';";
});
add += "html+='</div>';";
add += "html+='<div class=\"form-field\" style=\"display:flex;align-items:center;gap:8px\"><input type=\"checkbox\" id=\"cfStillWorking\"' + ((c&&c.stillWorking)?' checked':'') + ' style=\"width:16px;height:16px\"><label for=\"cfStillWorking\" style=\"margin:0;cursor:pointer\">仍在职/创业（含 60 岁以上）</label></div>';";
add += "html+='<div class=\"form-field\"><label>家庭阶段</label><select id=\"cfFamilyPhase\">';";
const phases = [['','未指定'],['newly','新婚/组建3年内'],['childhood','0-6岁子女'],['school','学龄子女'],['empty','子女独立/空巢'],['eldercare','赡养双方父母']];
phases.forEach(function(x){
  add += "html+='<option value=\"" + x[0] + "\"' + ((c&&c.familyPhase||'')==='" + x[0] + "'?' selected':'') + '>" + x[1] + "</option>';";
});
add += "html+='</select></div>';";
rep('clientForm', anchor, anchor + add);

// ── 2. saveClient：data 对象加分层字段 ──
// data 对象的分层字段在第 3 处（notes 行）统一加入，避免重复键

// ── 3. saveClient：计算分层字段写回 data ──
rep('saveClientCompute',
  "notes:$('cf-notes').value.trim()\r\n};\r\nif(cid){",
  "notes:$('cf-notes').value.trim()," +
  "lifeBand:(Number(data.age)||0)>=60?'senior':(Number(data.age)||0)>=36?'adult':(Number(data.age)||0)>=18?'youth':(Number(data.age)||0)>0?'child':''," +
  "lifeStage:(function(){var _e=document.querySelectorAll('.cfLS'),_a=[];for(var _i=0;_i<_e.length;_i++)if(_e[_i].checked)_a.push(_e[_i].value);return _a})()," +
  "stillWorking:!!(document.getElementById('cfStillWorking')&&document.getElementById('cfStillWorking').checked)," +
  "familyPhase:(document.getElementById('cfFamilyPhase')&&document.getElementById('cfFamilyPhase').value)||''\r\n};\r\nif(cid){"
);

const after = Buffer.byteLength(s, 'utf8');
const crlf = (s.match(/\r\n/g) || []).length, lone = (s.match(/\n/g) || []).length - crlf;
if (lone !== 0) { console.error('ABORT: loneLF introduced=' + lone); process.exit(1); }
fs.writeFileSync(FILE, s, 'utf8');
console.log('ADV injected: ' + before + ' -> ' + after + 'B (+' + (after - before) + '), md5 ' + md5(s) + ', loneLF=0');
