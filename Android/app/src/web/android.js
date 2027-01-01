'use strict';
// window.api cho Android: cùng giao diện với preload.js của Windows
(() => {
const wait = {}; let seq = 0;
window.lpDone = (id, r) => { wait[id](r); delete wait[id]; };
const call = (m, ...a) => new Promise(r => { wait[++seq] = r; N.call(seq, m, JSON.stringify(a)); });
const get = n => JSON.parse(N.read(n)), put = (n, x) => N.write(n, JSON.stringify(x));
const root = '/storage/emulated/0/LightPlayer', data = root + '/.data';
const url = p => 'file://' + encodeURI(p).replace(/#/g, '%23').replace(/\?/g, '%3F');
const b64 = buf => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(new Blob([buf])); });
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const clean = p => p.split('/').pop().replace(/^\./, '');
const el = (tag, text, fn) => { const n = document.createElement(tag); n.textContent = text || ''; n.onclick = fn || null; return n; };

// Thư viện: vừa là trình chọn file, vừa là nơi cất / bỏ khỏi kho
let done = null;
const close = r => { document.querySelector('#mLib').classList.remove('show'); done && done(r); done = null; };
async function library(filter = () => true, vault = false, multi = true) {
  close([]);
  const box = document.querySelector('#mLib .body'), head = el('div'), ul = el('ul'), picked = new Set();
  head.className = 'row'; box.replaceChildren(head, el('small', 'Đang quét…'));
  document.querySelector('#mLib').classList.add('show');
  const result = new Promise(r => done = r);
  call('scan').then(all => {
    const rows = (all || []).filter(x => filter(x.p));
    const draw = () => {
      ul.replaceChildren(...rows.filter(x => x.v === vault).map(x => {
        const li = el('li'), c = el('input'), label = el('label'); c.type = 'checkbox'; c.checked = picked.has(x.p);
        c.onchange = () => { c.checked ? (multi || picked.clear(), picked.add(x.p)) : picked.delete(x.p); multi || draw(); };
        label.append(c, el('span', clean(x.p))); li.append(label); li.title = x.p; return li; }));
      head.replaceChildren(
        el('button', vault ? '← Thư viện' : 'Kho riêng', () => { vault = !vault; picked.clear(); draw(); }),
        el('button', 'Chọn hết', () => { rows.filter(x => x.v === vault).forEach(x => picked.add(x.p)); draw(); }),
        el('button', 'Mở / thêm', () => close([...picked])),
        el('button', vault ? 'Bỏ khỏi kho' : 'Cất vào kho', async () => {
          let fail = 0;
          for (const p of [...picked]) {
            const to = await call('hide', p, !vault), row = rows.find(x => x.p === p);
            if (!to) { fail++; continue; }
            row.p = to; row.v = !vault;
            list.forEach(it => { if (it.path === p) it.path = to; });
          }
          picked.clear(); draw(); render(); toast(fail ? 'Không chuyển được ' + fail + ' file' : 'Xong');
        }));
    };
    draw(); box.replaceChildren(head, ul);
  });
  return result;
}

// phụ đề, ảnh, m3u không nằm trong kết quả quét nên nhập đường dẫn từ danh sách thư mục Download
async function choose(re) {
  const dir = '/storage/emulated/0/Download', names = (await call('list', dir) || []).filter(n => re.test(n));
  if (!names.length) { toast('Hãy chép file vào thư mục Download'); return null; }
  const box = document.querySelector('#mLib .body'); close(null);
  document.querySelector('#mLib').classList.add('show');
  const r = new Promise(res => done = res);
  box.replaceChildren(...names.map(n => el('button', n, () => close(dir + '/' + n))));
  return r.then(x => typeof x === 'string' ? x : null);
}
const plFile = id => data + '/playlists/' + id + '.json', cover = id => data + '/covers/' + id + '.jpg';

window.api = {
  initial: JSON.parse(N.initial()),
  pickFiles: () => library(), pickFolder: () => library(),
  pickSub: async () => { const p = await choose(/\.(srt|vtt)$/i); return p ? { name: clean(p), text: await call('text', p) } : null; },
  expand: p => call('expand', p),
  findSub: async f => { for (const e of ['.vtt', '.srt']) { const t = await call('text', f.replace(/\.[^./]+$/, '') + e); if (t) return { name: clean(f) + e, text: t }; } return null; },
  thumbGet: async f => { const p = await call('thumb', f); return p ? { url: url(p) } : null; },
  thumbSave: async (f, buf) => url(await call('save', await call('thumbPath', f), await b64(buf))),
  thumbClear: () => call('delete', data + '/thumbs'),
  pathOf: () => '', alwaysOnTop() {}, setTitle() {},
  getSettings: () => get('settings.json') || {}, setSettings: s => put('settings.json', s),
  getSession: () => get('session.json'), setSession: s => put('session.json', s),
  plList: async () => {
    const out = [];
    for (const n of await call('list', data + '/playlists') || []) {
      if (!/^pl-[a-z0-9]+\.json$/.test(n)) continue;
      const id = n.slice(0, -5), p = get('playlists/' + n);
      out.push({ description: '', ...p, id, cover: await call('exists', cover(id)) ? url(cover(id)) + '?t=' + Date.now() : null });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  },
  plSave: async p => { const id = p.id || 'pl-' + Date.now().toString(36); put('playlists/' + id + '.json', { name: p.name, description: p.description, items: p.items }); return id; },
  plDelete: async id => { await call('delete', plFile(id)); await call('delete', cover(id)); },
  plMissing: items => Promise.all(items.map(async f => !await call('exists', f))),
  coverSet: async (id, d) => d ? call('save', cover(id), await b64(d)) : call('delete', cover(id)),
  coverPick: async () => { const p = await choose(/\.(jpe?g|png|webp)$/i); return p ? bytes(await call('load', p)) : null; },
  pickDir: async () => null,
  shotSave: async buf => call('save', root + '/Screenshots/LightPlayer-' + Date.now() + '.png', await b64(buf)),
  openShots: () => toast('Ảnh nằm ở LightPlayer/Screenshots'), openData: () => toast('Dữ liệu nằm ở LightPlayer/.data'),
  m3uImport: async () => {
    const f = await choose(/\.m3u8?$/i); if (!f) return null;
    const dir = f.slice(0, f.lastIndexOf('/') + 1);
    const lines = (await call('text', f) || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.includes('://'));
    return { name: clean(f).replace(/\.m3u8?$/i, ''), items: await call('expand', lines.map(l => l.startsWith('/') ? l : dir + l)) };
  },
  m3uExport: async (name, items) => {
    const text = '#EXTM3U\n' + items.join('\n') + '\n';
    await call('save', '/storage/emulated/0/Download/' + name.replace(/[<>:"/\\|?*]/g, '_') + '.m3u8', await b64(new TextEncoder().encode(text)));
    return true;
  },
  hotkeyDefaults: () => ({}), hotkeysApply: async () => [], hotkeysPause() {}, mini: () => N.pip(),
  background: () => N.background(), quit: () => N.quit(),
  onCommand: cb => window.lpCommand = cb, onOpen() {}
};

// WebView không có Media Session, toàn màn hình và PiP của trình duyệt
if (!navigator.mediaSession) Object.defineProperty(navigator, 'mediaSession', { value: { setActionHandler() {} } });
window.MediaMetadata ||= class {};
Element.prototype.requestFullscreen = async () => { N.fullscreen(); document.body.classList.toggle('full'); };

window.lpBack = () => {
  if (done || document.querySelector('.modal.show')) { close(done ? [] : null); closeModals(); }
  else if (document.body.classList.contains('full')) document.querySelector('#v').requestFullscreen();
  else S.closeToBg ? N.background() : (saveSession(), N.quit());
};
window.lpResume = () => call('scan');

addEventListener('load', () => {
  const $ = s => document.querySelector(s);
  const m = el('div'); m.id = 'mLib'; m.className = 'modal';
  m.innerHTML = '<div class="box wide"><header><b>Thư viện</b><button>✕</button></header><div class="body"></div></div>';
  m.querySelector('header button').onclick = () => close(done ? [] : null);
  $('#stage').append(m);
  const b = el('button', 'Thư viện / Kho riêng', async () => { const p = await library(); if (p.length) openPaths(p); });
  b.style.gridColumn = '1/3'; $('#tools').prepend(b);
  $('#bPip').onclick = $('#bMini').onclick = () => N.pip();
  $('#empty span').textContent = 'Mở Thư viện để chọn video';
  // ẩn các mục chỉ có trên máy tính
  for (const s of ['[data-s="onTop"]', '[data-s="globalKeys"]', '#bShotDir']) $(s).closest('label').style.display = 'none';
  $('#hkList').previousElementSibling.style.display = 'none';
  $('[data-s="closeToBg"]').previousSibling.textContent = 'Nút Back đưa app xuống chạy nền';
  call('scan');
});
})();
