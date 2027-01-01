// Kho video ẩn: chuyển file vào Videos\LightPlayer, thêm dấu . và bật thuộc tính Hidden
const { app, ipcMain } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs'), path = require('path');

module.exports = (isMedia) => {
  const dir = () => path.join(app.getPath('videos'), 'LightPlayer');
  const db = () => path.join(app.getPath('userData'), 'vault-origins.json');
  const origins = () => { try { return JSON.parse(fs.readFileSync(db(), 'utf8')); } catch { return {}; } };
  const attrib = (flag, p) => new Promise(r => process.platform === 'win32' ? execFile('attrib', [flag, p], () => r()) : r());

  // Không ghi đè; khác ổ đĩa thì chép rồi xoá
  function move(src, folder, name) {
    fs.mkdirSync(folder, { recursive: true });
    const { name: stem, ext } = path.parse(name);
    let to = path.join(folder, name);
    for (let n = 1; fs.existsSync(to); n++) to = path.join(folder, `${stem} (${n})${ext}`);
    try { fs.renameSync(src, to); }
    catch (e) {
      if (e.code !== 'EXDEV') throw e;
      fs.copyFileSync(src, to, fs.constants.COPYFILE_EXCL); fs.unlinkSync(src);
    }
    for (const s of ['.srt', '.vtt']) {
      const a = src.slice(0, -path.extname(src).length) + s;
      if (fs.existsSync(a)) try { fs.renameSync(a, to.slice(0, -ext.length) + s); } catch {}
    }
    return to;
  }

  ipcMain.handle('vault-list', async () => {
    const d = dir(); fs.mkdirSync(d, { recursive: true });
    const out = [];
    for (const it of fs.readdirSync(d, { withFileTypes: true })) {
      let p = path.join(d, it.name);
      if (!it.isFile() || !isMedia(p)) continue;
      // file chép tay vào kho cũng được tự ẩn
      if (!it.name.startsWith('.')) try { p = move(p, d, '.' + it.name); await attrib('+h', p); } catch {}
      out.push(p);
    }
    return out;
  });
  ipcMain.handle('vault-hide', async (_e, src) => {
    if (!isMedia(src) || path.dirname(src) === dir()) return null;
    try {
      const to = move(src, dir(), '.' + path.basename(src).replace(/^\.+/, ''));
      await attrib('+h', to);
      fs.writeFileSync(db(), JSON.stringify({ ...origins(), [to]: path.dirname(src) }));
      return to;
    } catch { return null; }
  });
  ipcMain.handle('vault-unhide', async (_e, src) => {
    if (path.dirname(src) !== dir()) return null;
    try {
      await attrib('-h', src);
      const o = origins(), to = move(src, o[src] || app.getPath('videos'), path.basename(src).replace(/^\.+/, ''));
      delete o[src]; fs.writeFileSync(db(), JSON.stringify(o));
      return to;
    } catch { await attrib('+h', src); return null; }
  });
};
