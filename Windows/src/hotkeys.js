// Phim tat toan he thong: dung duoc ca khi dang o ngoai app
const { ipcMain, globalShortcut } = require('electron');
const DEFAULTS = {
  toggle: 'Control+Alt+Space', next: 'Control+Alt+N', prev: 'Control+Alt+P',
  seekBack: 'Control+Alt+Left', seekFwd: 'Control+Alt+Right',
  volUp: 'Control+Alt+PageUp', volDown: 'Control+Alt+PageDown', mute: 'Control+Alt+M', bg: 'Control+Alt+B'
};

function init(settings, run) {
  const state = { capturing: false };
  function apply() {
    globalShortcut.unregisterAll();
    const s = settings(), failed = [];
    if (s.globalKeys === false) return failed;
    for (const [action, key] of Object.entries({ ...DEFAULTS, ...s.hotkeys })) {
      if (!key || !(action in DEFAULTS)) continue;
      let ok = false; try { ok = globalShortcut.register(key, () => run(action)); } catch {}
      if (!ok) failed.push(action);
    }
    return failed;
  }
  ipcMain.on('hotkeys-defaults', (e) => { e.returnValue = DEFAULTS; });
  ipcMain.handle('hotkeys-apply', () => { state.capturing = false; return apply(); });
  // Tam go khi dang gan phim, de to hop dang dung van toi duoc cua so
  ipcMain.on('hotkeys-pause', () => { state.capturing = true; globalShortcut.unregisterAll(); });
  return { apply, state };
}

module.exports = { init };
