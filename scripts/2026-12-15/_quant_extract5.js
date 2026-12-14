const fs = require('fs');
const ADV = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const h = fs.readFileSync(ADV, 'utf8');
function grabFn(sig) {
  const i = h.indexOf(sig); if (i < 0) return 'NOT FOUND: ' + sig;
  let d = 0, s = false;
  for (let k = i; k < h.length; k++) { const c = h[k]; if (c === '{') { d++; s = true; } else if (c === '}') { d--; if (s && d === 0) return h.slice(i, k + 1); } }
  return 'boundary fail @' + i;
}
// 1. 找「详情与解释预览」所属函数：从 indexOf 往前找最近的 function 定义
const di = h.indexOf('② 详情与解释预览');
console.log('详情面板 @' + di);
const before = h.slice(Math.max(0, di - 12000), di);
const fns = [...before.matchAll(/function\s+(\w+)\s*\(/g)];
console.log('前方最近函数: ' + (fns.length ? fns[fns.length - 1][1] + ' @' + (Math.max(0, di - 12000) + fns[fns.length - 1].index) : 'none'));
// 打印该函数体（取最近函数名）
if (fns.length) {
  const last = fns[fns.length - 1];
  const abs = Math.max(0, di - 12000) + last.index;
  const fn = grabFn(h.slice(abs, abs + 4).length ? h.slice(abs, abs + 4) : '');
  // 直接用绝对位置抓
  let d = 0, s = false, end = -1;
  for (let k = abs; k < h.length; k++) { const c = h[k]; if (c === '{') { d++; s = true; } else if (c === '}') { d--; if (s && d === 0) { end = k + 1; break; } } }
  const body = h.slice(abs, end);
  console.log('函数 ' + last[1] + ' len=' + body.length);
  // 找 rv 定义
  const ri = body.indexOf('rv');
  console.log('rv 首次 @函数内' + ri + ': ' + body.slice(Math.max(0, ri - 200), ri + 200).replace(/\r?\n/g, ' '));
}
// 2. 六指数计算：ALGO.w 使用处
console.log('\n===== ALGO.w / v36IndexTier 使用 =====');
let i = -1, n = 0; const re = /ALGO\.w|v36IndexTier\(/g;
while ((i = re.exec(h).index) >= 0 && n < 10) { n++; console.log('@' + i + ': ' + h.slice(i - 120, i + 200).replace(/\r?\n/g, ' ')); re.lastIndex = i + 1; }
// 3. consModelExplain 返回 ex 的字段
console.log('\n===== consModelExplain base 对象 =====');
const ci = h.indexOf('function consModelExplain(sid,ctx){');
console.log(h.slice(ci, ci + 700).replace(/\r?\n/g, ' '));
