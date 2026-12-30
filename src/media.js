// Nhan dien file media va doc/ghi .m3u
const fs = require('fs');
const path = require('path');
const { fileURLToPath, pathToFileURL } = require('url');

// Duoi .ts trung voi file TypeScript: MPEG-TS luon co byte 0x47 dau moi goi 188 byte
function isMpegTs(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const b = Buffer.alloc(377);
    const n = fs.readSync(fd, b, 0, b.length, 0);
    return n === b.length && b[0] === 0x47 && b[188] === 0x47 && b[376] === 0x47;
  } catch { return false; } finally { if (fd !== undefined) fs.closeSync(fd); }
}

// Chi lay duong dan file tren may; bo qua link mang va file khong phai media
function parseM3u(text, baseDir, exts) {
  const out = [];
  for (let line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    line = line.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^file:/i.test(line)) { try { line = fileURLToPath(line); } catch { continue; } }
    else if (/^[a-z][a-z0-9+.-]+:\/\//i.test(line)) continue;
    const full = path.resolve(baseDir, line);
    if (exts.has(path.extname(full).toLowerCase())) out.push(full);
  }
  return [...new Set(out)].slice(0, 5000);
}

const toM3u = (items) => '#EXTM3U\n' + items.map(f => '#EXTINF:-1,' + path.parse(f).name + '\n' + f).join('\n') + '\n';

module.exports = { isMpegTs, parseM3u, toM3u };
