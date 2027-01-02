const { contextBridge, ipcRenderer, webUtils } = require('electron');
let initial = [];
try {
  const a = process.argv.find(x => x.startsWith('--lp-open='));
  if (a) initial = JSON.parse(decodeURIComponent(a.slice(10)));
} catch {}
contextBridge.exposeInMainWorld('api', {
  initial,
  pickFiles: () => ipcRenderer.invoke('pick-files'),
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  pickSub: () => ipcRenderer.invoke('pick-sub'),
  expand: (p, rec) => ipcRenderer.invoke('expand', p, rec),
  findSub: (f) => ipcRenderer.invoke('find-sub', f),
  thumbGet: (f) => ipcRenderer.invoke('thumb-get', f),
  thumbSave: (f, buf) => ipcRenderer.invoke('thumb-save', f, buf),
  pathOf: (file) => webUtils.getPathForFile(file),
  alwaysOnTop: (v) => ipcRenderer.send('always-on-top', v),
  setTitle: (t) => ipcRenderer.send('set-title', t),
  getSettings: () => ipcRenderer.sendSync('settings-get'),
  setSettings: (s) => ipcRenderer.send('settings-set', s),
  getSession: () => ipcRenderer.sendSync('session-get'),
  setSession: (s) => ipcRenderer.sendSync('session-set', s),
  plList: () => ipcRenderer.invoke('pl-list'),
  plSave: (p) => ipcRenderer.invoke('pl-save', p),
  plDelete: (id) => ipcRenderer.invoke('pl-delete', id),
  plMissing: (items) => ipcRenderer.invoke('pl-missing', items),
  pickDir: () => ipcRenderer.invoke('pick-dir'),
  shotSave: (buf) => ipcRenderer.invoke('shot-save', buf),
  openShots: () => ipcRenderer.invoke('open-shots'),
  hotkeyDefaults: () => ipcRenderer.sendSync('hotkeys-defaults'),
  hotkeysApply: () => ipcRenderer.invoke('hotkeys-apply'),
  hotkeysPause: () => ipcRenderer.send('hotkeys-pause'),
  mini: (on) => ipcRenderer.send('mini', on),
  m3uImport: () => ipcRenderer.invoke('m3u-import'),
  m3uExport: (name, items) => ipcRenderer.invoke('m3u-export', name, items),
  coverSet: (id, data) => ipcRenderer.invoke('cover-set', id, data),
  coverPick: () => ipcRenderer.invoke('cover-pick'),
  openData: () => ipcRenderer.invoke('open-data'),
  thumbClear: () => ipcRenderer.invoke('thumb-clear'),
  pip: (on) => ipcRenderer.send('pip', on),
  vaultList: () => ipcRenderer.invoke('vault-list'),
  vaultHide: (p) => ipcRenderer.invoke('vault-hide', p),
  vaultUnhide: (p) => ipcRenderer.invoke('vault-unhide', p),
  background: () => ipcRenderer.send('background'),
  quit: () => ipcRenderer.send('quit'),
  onCommand: (cb) => ipcRenderer.on('command', (_e, c) => cb(c)),
  onOpen: (cb) => ipcRenderer.on('open-paths', (_e, d) => cb(d))
});
