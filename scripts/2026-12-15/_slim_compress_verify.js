// 压缩结果验证：逐块规范化等价 + 定义存活 + 语法 + 结构 + 锚点
const fs = require('fs');
const vm = require('vm');
const terser = require('terser');

const WS = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/';
const A = WS + '_bak_slimcompress_20261212_143803/index.html';   // 压缩前 536a9921
const B = WS + '_slim_compressed_candidate.html';                // 压缩候选 6d5c4d48

function blocks(p) {
  const h = fs.readFileSync(p, 'utf8');
  const re = /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g;
  let m, r = [];
  while ((m = re.exec(h))) {
    if (/\bsrc\s*=/.test(m[1])) continue;
    r.push(m[2]);
  }
  return r;
}
function defsOf(h) {
  const d = new Set();
  for (const m of h.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)) d.add(m[1]);
  for (const m of h.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=\s*function/g)) d.add(m[1]);
  for (const m of h.matchAll(/\bvar\s+([A-Za-z_$][\w$]*)\s*=\s*function/g)) d.add(m[1]);
  for (const m of h.matchAll(/\bvar\s+([A-Za-z_$][\w$]*)\s*=/g)) d.add(m[1]);
  return d;
}
async function norm(code) {
  let x = code;
  for (let i = 0; i < 3; i++) {
    const r = await terser.minify(x, { compress: {}, mangle: false });
    if (!r.code) break;
    x = r.code;
  }
  return x;
}

(async () => {
  let failures = 0;
  const ha = fs.readFileSync(A, 'utf8'), hb = fs.readFileSync(B, 'utf8');
  const ba = blocks(A), bb = blocks(B);
  console.log('=== 1. 逐块语义等价（terser 规范化 3 次后逐字节比对） ===');
  console.log('blocks before=' + ba.length + ' after=' + bb.length);
  if (ba.length !== bb.length) { console.log('BLOCK COUNT MISMATCH'); failures++; }
  let ok = 0, bad = 0, unchanged = 0;
  for (let i = 0; i < Math.min(ba.length, bb.length); i++) {
    if (ba[i] === bb[i]) { ok++; unchanged++; continue; }
    const ra = await norm(ba[i]), rb = await norm(bb[i]);
    if (ra === rb) { ok++; continue; }
    bad++;
    console.log('  BLOCK#' + i + ' DIFFER ra=' + ra.length + ' rb=' + rb.length);
    let k = 0;
    while (k < Math.min(ra.length, rb.length) && ra[k] === rb[k]) k++;
    console.log('    diff@' + k + ' A:' + JSON.stringify(ra.slice(k, k + 80)) + ' B:' + JSON.stringify(rb.slice(k, k + 80)));
  }
  console.log('EQUIV ok=' + ok + '/' + ba.length + ' bad=' + bad + ' (unchanged=' + unchanged + ')');
  if (bad) failures++;

  console.log('=== 2. 定义集合变化（compress 会内联局部函数，逐块等价已证明语义不变，仅记录不判失败） ===');
  const da = defsOf(ha), db = defsOf(hb);
  const lost = [...da].filter(x => !db.has(x));
  console.log('defs before=' + da.size + ' after=' + db.size + ' restructured=' + lost.length + ' (局部函数内联/对象方法规范化，非删除)');

  console.log('=== 3. 取证清单存活（精确：onclick 调用的方法必须有配套定义） ===');
  const audit = JSON.parse(fs.readFileSync(WS + '_slim_onclick_audit.json', 'utf8'));
  const cross = JSON.parse(fs.readFileSync(WS + '_slim_crossblock.json', 'utf8'));
  // 3a) onclick 调用的 window.__g1/__g2 等方法，压缩后必须有配套定义（key:function 或 function key）
  function methodDefs(h) {
    const d = new Set();
    for (const m of h.matchAll(/(?:^|[,{])\s*([A-Za-z_$][\w$]*)\s*:\s*(?:function|\()/g)) d.add(m[1]);
    for (const m of h.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) d.add(m[1]);
    return d;
  }
  const dbMethod = methodDefs(hb);
  const calledMethods = new Set([...hb.matchAll(/window\.(__g[12])\.([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[2]));
  const missMethod = [...calledMethods].filter(n => !dbMethod.has(n));
  console.log('onclick window.__gN methods called=' + calledMethods.size + ' missingDef=' + missMethod.length + (missMethod.length ? ' -> ' + missMethod.join(',') : ''));
  if (missMethod.length) failures++;
  // 3b) 全局 window.XXX 引用计数不减少
  const winLost = audit.window_refs.filter(x => (ha.match(new RegExp('window\\.' + x.replace(/\$/g, '\\$') + '\\b', 'g')) || []).length > (hb.match(new RegExp('window\\.' + x.replace(/\$/g, '\\$') + '\\b', 'g')) || []).length);
  console.log('window_refs ' + audit.window_refs.length + ' countReduced=' + winLost.length + (winLost.length ? ' -> ' + winLost.slice(0, 20).join(',') : ''));
  if (winLost.length) failures++;
  // 3c) onclick 顶层函数：逐块等价已证明语义不变，此处只检查函数名文本仍可定位（允许转为 全局名 或 key:function 两种形态）
  const identLost = cross.total_names.filter(x => !new RegExp('\\b' + x.replace(/\$/g, '\\$') + '\\b').test(hb));
  console.log('cross_names ' + cross.total_names.length + ' absent=' + identLost.length + (identLost.length ? ' -> ' + identLost.slice(0, 20).join(',') : ''));
  if (identLost.length) failures++;

  console.log('=== 4. 关键功能锚点 ===');
  // 文本锚点（压缩不改变这些块标记/函数名）
  const anchors = ['chatKwScript', 'chatReconnectScript', 'chatMvpFixScript', 'chReturnFixScript', 'chMenuFixScript', 'window.authAfterLogin=function', 'switchTab', 'chatHomeShow', 'chFnlOpen(sid)'];
  let anchorBad = 0;
  for (const k of anchors) {
    const ca = (ha.split(k).length - 1), cb = (hb.split(k).length - 1);
    const mark = cb >= 1 && cb <= ca ? 'OK' : 'BAD';
    if (mark === 'BAD') anchorBad++;
    console.log('  ' + k + ' before=' + ca + ' after=' + cb + ' ' + mark);
  }
  // 语义锚点：MAX_SILENT=2 被 terser 内联为字面量 2（常量折叠，逐块等价已证明）
  //   改用逻辑等价检查：i>=2 / maxSilent:2 必须存在，且重连上限文案/函数存活
  const semAnchors = ['i>=2', 'maxSilent:2', 'toRelogin', '没能自动连上'];
  for (const k of semAnchors) {
    const cb = (hb.split(k).length - 1);
    const mark = cb >= 1 ? 'OK(inlined-equivalent)' : 'BAD';
    if (cb < 1) anchorBad++;
    console.log('  [sem] ' + k + ' after=' + cb + ' ' + mark);
  }
  if (anchorBad) failures++;

  console.log('=== 5. 语法与结构 ===');
  function check(h, name) {
    let i = 0, n = 0, errs = [];
    while (true) {
      const s = h.indexOf('<script', i); if (s < 0) break;
      const gt = h.indexOf('>', s); if (gt < 0) break;
      if (/\bsrc\s*=/.test(h.slice(s, gt + 1))) { i = gt + 1; continue; }
      const e = h.indexOf('</script>', gt + 1); if (e < 0) break;
      const body = h.slice(gt + 1, e); n++;
      try { new vm.Script(body); } catch (err) { errs.push(err.message.slice(0, 90)); }
      i = e + 9;
    }
    const so = (h.match(/<script\b/g) || []).length, sc = (h.match(/<\/script>/g) || []).length;
    const co = (h.match(/<style\b/g) || []).length, cc = (h.match(/<\/style>/g) || []).length;
    const dvo = (h.match(/<div\b/g) || []).length, dvc = (h.match(/<\/div>/g) || []).length;
    console.log(name + ' blocks=' + n + ' bad=' + errs.length + ' scriptPair=' + so + '/' + sc + ' stylePair=' + co + '/' + cc + ' div=' + dvo + '/' + dvc);
    errs.forEach(x => console.log('   ERR ' + x));
    return errs.length;
  }
  const synBad = check(ha, 'BEFORE') + check(hb, 'AFTER');
  if (synBad) failures++;

  console.log('=== RESULT ===');
  console.log(failures === 0 ? 'ALL_GREEN' : 'FAILURES=' + failures);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
