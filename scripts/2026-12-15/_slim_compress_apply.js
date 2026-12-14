// 逐 script 块 terser compress（mangle:false），仅替换更短且成功的块；CRLF 保真。
// 输出到临时候选区，不直接改真源。
const fs = require('fs');
const path = require('path');
const terser = require('terser');

const DIR = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export';
const SRC = path.join(DIR, 'index.html');
const OUT = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_slim_compressed_candidate.html';

const raw = fs.readFileSync(SRC, 'utf8');
const re = /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g;

(async () => {
  const parts = [];
  let last = 0, m, ok = 0, keep = 0, fail = 0, skipped = 0, savedChars = 0;
  let idx = 0;
  while ((m = re.exec(raw))) {
    parts.push(raw.slice(last, m.index));
    const attr = m[1], body = m[2], close = m[3];
    const id = idx++;
    if (/\bsrc\s*=/.test(attr)) {
      parts.push(attr + body + close);
      skipped++;
      last = re.lastIndex;
      continue;
    }
    let newBody = body;
    try {
      // 迭代压缩到收敛（terser compress 单轮不完全幂等，多轮可再省少量字节）
      let cur = body, rounds = 0;
      while (rounds < 8) {
        const r = await terser.minify(cur, { compress: {}, mangle: false });
        if (r.code && r.code.length < cur.length) { cur = r.code; rounds++; }
        else break;
      }
      if (cur.length < body.length) {
        newBody = cur;
        ok++;
        savedChars += body.length - cur.length;
      } else {
        keep++;
      }
    } catch (e) {
      fail++;
      console.log('  block#' + id + ' ERROR ' + String(e.message).slice(0, 120));
    }
    parts.push(attr + newBody + close);
    last = re.lastIndex;
  }
  parts.push(raw.slice(last));

  let out = parts.join('');
  // CRLF 归一：所有裸 LF 补 \r（与历史清理器一致的约定）
  out = out.replace(/(?<!\r)\n/g, '\r\n');
  fs.writeFileSync(OUT, out, 'utf8');

  console.log('blocks total=' + idx + ' compressed=' + ok + ' kept=' + keep + ' skipped(src)=' + skipped + ' fail=' + fail);
  console.log('saved chars=' + savedChars);
  console.log('before bytes=' + Buffer.byteLength(raw, 'utf8'));
  console.log('after  bytes=' + Buffer.byteLength(out, 'utf8'));
  console.log('OUT=' + OUT);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
