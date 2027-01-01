// Chong file doi lot va siet Electron
const fs = require('fs');
const path = require('path');
const { app, dialog, session } = require('electron');

// Chu ky o dau file cua nhung thu khong bao gio la video/nhac
const BAD = [
  ['chương trình Windows', '4d5a'], ['chương trình Linux', '7f454c46'], ['file nén ZIP', '504b0304'],
  ['file nén RAR', '52617221'], ['file nén 7z', '377abcaf'], ['bộ cài / tài liệu Office cũ', 'd0cf11e0'],
  ['shortcut Windows', '4c00000001140200']
];
const SCRIPT = /^(\xEF\xBB\xBF)?\s*(#!|@echo|<!doctype|<html|<script|<\?php)/i;

function disguised(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const b = Buffer.alloc(64);
    const head = b.subarray(0, fs.readSync(fd, b, 0, 64, 0));
    const hex = head.toString('hex');
    const hit = BAD.find(([, sig]) => hex.startsWith(sig));
    return hit ? hit[0] : SCRIPT.test(head.toString('latin1')) ? 'đoạn mã script' : null;
  } catch { return null; } finally { if (fd !== undefined) fs.closeSync(fd); }
}

// Gom cac file bi chan roi canh bao mot lan
let found = [], timer = null;
function warn(file, kind) {
  found.push('• ' + path.basename(file) + ' (thật ra là ' + kind + ')');
  clearTimeout(timer);
  timer = setTimeout(() => app.whenReady().then(() => {
    const list = found.splice(0);
    dialog.showMessageBox({
      type: 'warning', title: 'LightPlayer', message: 'Đã chặn ' + list.length + ' file đội lốt video/nhạc',
      detail: list.slice(0, 10).join('\n') + (list.length > 10 ? '\n…' : '') + '\n\nĐừng mở hay chạy các file này. Nên quét bằng phần mềm diệt virus.'
    });
  }), 300);
}

function harden() {
  app.on('web-contents-created', (_e, wc) => {
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    for (const ev of ['will-navigate', 'will-redirect', 'will-attach-webview']) wc.on(ev, (e) => e.preventDefault());
  });
  app.whenReady().then(() => {
    const allow = new Set(['fullscreen', 'clipboard-sanitized-write']);
    session.defaultSession.setPermissionRequestHandler((_w, p, done) => done(allow.has(p)));
    session.defaultSession.setPermissionCheckHandler((_w, p) => allow.has(p));
  });
}

// File phu/playlist lon bat thuong thi bo qua
const tooBig = (file, mb) => { try { return fs.statSync(file).size > mb * 1024 * 1024; } catch { return true; } };

module.exports = { disguised, warn, harden, tooBig };
