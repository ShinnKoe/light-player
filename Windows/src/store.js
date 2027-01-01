// Du lieu nguoi dung (setting, phien, playlist) trong %APPDATA%\LightPlayer
const { app, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const fs = require('fs');

const root = () => app.getPath('userData');
const plDir = () => path.join(root(), 'playlists');
const shotDir = () => settings().shotDir || path.join(root(), 'screenshots');
const ID = /^pl-[a-z0-9]+$/;

const coverDir = () => path.join(root(), 'covers');
const coverFile = (id) => path.join(coverDir(), id + '.jpg');
const read = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
// Ghi ra file tam roi doi ten: tat may ngang khong lam hong file cu
function write(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(data, null, 2));
  fs.renameSync(file + '.tmp', file);
}

const settings = () => read(path.join(root(), 'settings.json')) || {};

function register(getWin) {
  ipcMain.on('settings-get', (e) => { e.returnValue = settings(); });
  ipcMain.on('settings-set', (_e, s) => write(path.join(root(), 'settings.json'), s));
  ipcMain.on('session-get', (e) => { e.returnValue = read(path.join(root(), 'session.json')); });
  // sync de kip ghi khi dang dong cua so
  ipcMain.on('session-set', (e, s) => { try { write(path.join(root(), 'session.json'), s); } catch {} e.returnValue = true; });

  ipcMain.handle('pl-list', () => {
    let names = []; try { names = fs.readdirSync(plDir()); } catch {}
    return names.filter(n => n.endsWith('.json')).map(n => {
      const id = n.slice(0, -5), p = ID.test(id) && read(path.join(plDir(), n));
      if (!p || !Array.isArray(p.items)) return null;
      let cover = null; try { cover = pathToFileURL(coverFile(id)).href + '?t=' + fs.statSync(coverFile(id)).mtimeMs; } catch {}
      return { id, cover, name: String(p.name || id), description: String(p.description || ''), items: p.items.filter(x => typeof x === 'string') };
    }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  });
  ipcMain.handle('pl-save', (_e, p) => {
    const id = ID.test(p.id || '') ? p.id : 'pl-' + Date.now().toString(36);
    write(path.join(plDir(), id + '.json'), { name: p.name, description: p.description, items: p.items });
    return id;
  });
  ipcMain.handle('pl-delete', (_e, id) => { if (ID.test(id)) { fs.rmSync(path.join(plDir(), id + '.json'), { force: true }); fs.rmSync(coverFile(id), { force: true }); } });

  // Anh bia tu chon: renderer thu nho thanh jpg roi gui xuong; data = null la bo bia
  ipcMain.handle('cover-set', (_e, id, data) => {
    if (!ID.test(id)) return;
    if (!data) return fs.rmSync(coverFile(id), { force: true });
    fs.mkdirSync(coverDir(), { recursive: true });
    fs.writeFileSync(coverFile(id), Buffer.from(data));
  });
  ipcMain.handle('cover-pick', async () => {
    const r = await dialog.showOpenDialog(getWin(), { properties: ['openFile'], filters: [{ name: 'Ảnh', extensions: ['jpg', 'jpeg', 'png', 'webp'] }] });
    if (r.canceled || fs.statSync(r.filePaths[0]).size > 20 * 1024 * 1024) return r.canceled ? null : false;
    return fs.readFileSync(r.filePaths[0]);
  });
  ipcMain.handle('pl-missing', (_e, items) => items.map(f => !fs.existsSync(f)));

  ipcMain.handle('pick-dir', async () => {
    const r = await dialog.showOpenDialog(getWin(), { properties: ['openDirectory', 'createDirectory'] });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('shot-save', (_e, buf) => {
    const dir = shotDir();
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'LightPlayer-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png'), Buffer.from(buf));
    return true;
  });
  ipcMain.handle('open-shots', () => { fs.mkdirSync(shotDir(), { recursive: true }); return shell.openPath(shotDir()); });
  ipcMain.handle('open-data', () => shell.openPath(root()));
}

module.exports = { register, settings };
