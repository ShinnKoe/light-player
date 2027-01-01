'use strict';
// Âm lượng, vị trí xem dở... (localStorage) được chép ra .data/state.json để cài lại vẫn còn
(() => {
  try { for (const [k, x] of Object.entries(JSON.parse(N.read('state.json')) || {})) localStorage.setItem(k, x); } catch {}
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, x) {
    set.call(this, k, x);
    try { N.write('state.json', JSON.stringify({ ...localStorage })); } catch {} // chưa cấp quyền thì bỏ qua
  };
})();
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

// Màn hình chính: danh sách video (kiêm trình chọn file cho playlist)
const VIDEO = /\.(mp4|mkv|webm|m4v|mov|avi|ogv|ts)$/i;
let home, grid, bar, all = [], vault = false, done = null;
const picked = new Set();
const player = () => home.classList.add('off');
const shown = () => { const q = home.querySelector('input').value.toLowerCase();
  return all.filter(x => (done || x.v === vault) && (done || vault || VIDEO.test(x.p)) && clean(x.p).toLowerCase().includes(q)); };
const thumbs = new IntersectionObserver(es => es.forEach(async e => {
  if (!e.isIntersecting) return;
  thumbs.unobserve(e.target);
  const p = await call('thumb', e.target.title);
  if (p) e.target.firstChild.style.backgroundImage = 'url("' + url(p) + '")';
}));
function draw() {
  thumbs.disconnect();
  grid.replaceChildren(...shown().map(x => {
    const card = el('div'), name = clean(x.p); card.title = x.p; card.className = picked.has(x.p) ? 'sel' : '';
    card.append(el('i'), el('span', name));
    const select = () => { picked.has(x.p) ? picked.delete(x.p) : picked.add(x.p); card.classList.toggle('sel'); tools(); };
    card.onclick = () => {
      if (done || picked.size) return select();
      const paths = shown().map(y => y.p), i = paths.indexOf(x.p);
      list = paths.map(p => ({ path: p, name: clean(p), au: !VIDEO.test(p) })); idx = -1; player(); play(i);
    };
    card.oncontextmenu = e => { e.preventDefault(); select(); };
    thumbs.observe(card); return card;
  }));
  if (!grid.children.length) grid.append(el('p', vault ? 'Kho đang trống' : 'Không có video'));
  tools();
}
let wasOff = false;
const finish = r => { const d = done; done = null; picked.clear(); home.classList.remove('pick'); home.classList.toggle('off', wasOff); draw(); d(r); };
const setVault = on => { vault = on; picked.clear(); draw(); };
async function move() {
  let fail = 0;
  for (const p of [...picked]) {
    const to = await call('hide', p, !vault);
    if (!to) { fail++; continue; }
    const row = all.find(x => x.p === p); row.p = to; row.v = !vault;
    list.forEach(it => { if (it.path === p) { it.path = to; } });
  }
  picked.clear(); draw(); render(); toast(fail ? 'Không chuyển được ' + fail + ' file' : 'Xong');
}
function tools() {
  const b = done ? [el('b', 'Chọn file'), el('button', 'Hủy', () => finish([])), el('button', 'Thêm (' + picked.size + ')', () => finish([...picked]))]
    : picked.size ? [el('b', picked.size + ' đã chọn'), el('button', 'Hủy', () => setVault(vault)), el('button', vault ? 'Bỏ khỏi kho' : 'Cất vào kho', move)]
    : vault ? [el('button', '←', () => setVault(false)), el('b', 'Kho video ẩn')]
    : [el('b', 'Video'), el('button', 'Kho video ẩn', () => setVault(true)), el('button', 'Playlist', () => document.querySelector('#bList').click()), el('button', '⚙', () => document.querySelector('#bSet').click())];
  bar.replaceChildren(...b);
}
const refresh = async () => { all = await call('scan') || []; draw(); };
const library = () => new Promise(r => { done?.([]); done = r; picked.clear(); wasOff = home.classList.contains('off'); home.classList.remove('off'); home.classList.add('pick'); draw(); refresh(); });
// phụ đề, ảnh, m3u lấy từ thư mục Download
async function choose(re) {
  const dir = '/storage/emulated/0/Download', names = (await call('list', dir) || []).filter(n => re.test(n));
  if (!names.length) { toast('Hãy chép file vào thư mục Download'); return null; }
  const m = document.querySelector('#mLib');
  return new Promise(res => {
    const end = r => { m.classList.remove('show'); res(r); };
    m.querySelector('header button').onclick = () => end(null);
    m.querySelector('.body').replaceChildren(...names.map(n => el('button', n, () => end(dir + '/' + n))));
    m.classList.add('show');
  });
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
  getSession: () => null, setSession: s => put('session.json', s),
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
  const v = document.querySelector('#v');
  if (done) finish([]);
  else if (document.querySelector('.modal.show')) { document.querySelector('#mLib').classList.remove('show'); closeModals(); }
  else if (document.body.classList.contains('full')) v.requestFullscreen();
  else if (home.classList.contains('off')) { v.pause(); document.querySelector('#stage').classList.remove('hide'); home.classList.remove('off'); refresh(); }
  else if (picked.size) setVault(vault);
  else if (vault) setVault(false);
  else S.closeToBg ? N.background() : (saveSession(), N.quit());
};
// quay lại app thì thoát kho ẩn
window.lpResume = () => { if (!home.classList.contains('off')) { if (!done) vault = false; picked.clear(); refresh(); } };

addEventListener('load', () => {
  const $ = s => document.querySelector(s);
  const m = el('div'); m.id = 'mLib'; m.className = 'modal';
  m.innerHTML = '<div class="box wide"><header><b>Chọn file</b><button>✕</button></header><div class="body"></div></div>';
  $('#stage').append(m);
  home = el('div'); home.id = 'home'; bar = el('header'); grid = el('main');
  const q = el('input'); q.placeholder = 'Tìm video...'; q.oninput = draw;
  home.append(bar, q, grid); document.body.append(home);
  $('#v').addEventListener('play', () => { if (!done) player(); });
  const back = el('button', '←', () => lpBack()); back.id = 'back'; $('#stage').append(back);
  $('#bPip').onclick = () => N.pip();
  // bỏ hẳn khỏi giao diện những thứ chỉ dùng trên máy tính
  for (const h of document.querySelectorAll('#mSet h3')) if (h.textContent.startsWith('Phím tắt'))
    for (let n = h; n && (n === h || n.tagName !== 'H3') && !n.querySelector('#bReset'); n = n.nextElementSibling) n.classList.add('pc');
  for (const s of ['[data-s="onTop"]', '[data-s="restore"]', '[data-s="pvSeek"]', '[data-s="pvList"]', '#bShotDir']) $(s).closest('label').classList.add('pc');
  for (const s of ['#bMini', '#bSide', '#bData', '#mini', '#drop']) $(s).classList.add('pc');
  $('[data-s="closeToBg"]').previousSibling.textContent = 'Nút Back đưa app xuống chạy nền';
  draw(); refresh();
  if (api.initial.length) player();
});
})();

// Cử chỉ trên video: chạm để ẩn/hiện điều khiển, chạm 2 lần hai bên để tua
addEventListener('load', () => {
  const stage = document.querySelector('#stage'), v = document.querySelector('#v');
  v.onclick = v.ondblclick = null;
  const make = (tag, id) => { const n = document.createElement(tag); n.id = id; stage.append(n); return n; };
  const mid = make('button', 'mid'), hint = make('div', 'hint');
  let hideT, tapT, hintT, last = 0, lastSide = 0, sum = 0;
  const arm = () => { clearTimeout(hideT); if (!v.paused) hideT = setTimeout(() => stage.classList.add('hide'), 3000); };
  const show = () => { stage.classList.remove('hide'); arm(); };
  const sync = () => { mid.textContent = v.paused ? '▶' : '❚❚'; mid.hidden = !v.currentSrc; };
  mid.onclick = () => { togglePlay(); arm(); };
  v.addEventListener('play', () => { sync(); arm(); });
  // tự chuyển bài cũng phát 'pause': chỉ hiện điều khiển khi người dùng tạm dừng
  v.addEventListener('pause', () => { sync(); if (!v.ended && v.readyState > 1) show(); });
  // hết video cuối, không còn bài để chuyển thì mới hiện
  v.addEventListener('ended', () => setTimeout(() => { if (v.ended) show(); }, 500));
  v.addEventListener('loadstart', sync); // giữ nguyên trạng thái ẩn/hiện khi sang video khác
  v.addEventListener('emptied', sync);
  document.querySelector('#bar').addEventListener('pointerdown', () => clearTimeout(hideT));
  document.querySelector('#bar').addEventListener('pointerup', arm);
  stage.addEventListener('click', e => {
    if (e.target.closest('button,input,select,a,#bar,#empty,.modal')) { arm(); return; } // bấm nút: không ẩn/hiện bảng, chỉ đếm lại giờ tự ẩn
    const box = stage.getBoundingClientRect(), x = (e.clientX - box.left) / box.width;
    const side = x < .4 ? -1 : x > .6 ? 1 : 0, now = Date.now();
    const again = side && side === lastSide && now - last < (sum ? 600 : 350);
    last = now; lastSide = side; clearTimeout(tapT);
    if (again && v.currentSrc) {
      sum += +S.step; seekBy(side * S.step);
      hint.textContent = (side < 0 ? '−' : '+') + sum + 's'; hint.className = side < 0 ? 'l' : 'r';
      clearTimeout(hintT); hintT = setTimeout(() => { hint.className = ''; sum = 0; }, 700);
      return;
    }
    sum = 0; hint.className = '';
    tapT = setTimeout(() => stage.classList.contains('hide') ? show() : stage.classList.add('hide'), 350);
  });
  // Android mặc định bước tua 10 giây
  if (!(api.getSettings() || {}).step) { S.step = 10; document.querySelector('[data-s="step"]').value = '10'; }
  sync();
});

// Kéo thanh tua: video chạy theo tới đúng đoạn, kèm khung xem trước
addEventListener('load', () => {
  const $ = s => document.querySelector(s), v = $('#v'), seek = $('#seek'), wrap = $('#seekwrap');
  let dragging = false, resume = false;
  const preview = () => {
    const r = seek.getBoundingClientRect();
    wrap.dispatchEvent(new MouseEvent('mousemove', { clientX: r.left + seek.value / 1000 * r.width, bubbles: true }));
  };
  const stop = () => {
    if (!dragging) return;
    dragging = false; wrap.dispatchEvent(new MouseEvent('mouseleave'));
    if (resume) v.play();
  };
  seek.addEventListener('pointerdown', () => { dragging = true; resume = !v.paused; v.pause(); });
  seek.addEventListener('input', preview);
  for (const t of ['pointerup', 'pointercancel', 'change']) seek.addEventListener(t, stop);
});

// Nút chụp khung hình nổi trên video, bật/tắt trong Cài đặt
addEventListener('load', () => {
  const $ = s => document.querySelector(s), v = $('#v');
  // Android không dùng clipboard của WebView, chỉ lưu file
  Object.defineProperty(navigator, 'clipboard', { value: { write: async () => { throw 0; } } });
  const btn = document.createElement('button'); btn.id = 'snap'; btn.setAttribute('aria-label', 'Chụp khung hình');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  btn.onclick = () => shot();
  $('#stage').append(btn);
  const label = document.createElement('label'), box = document.createElement('input');
  label.textContent = 'Hiện nút chụp trên video'; box.type = 'checkbox'; box.checked = S.shotBtn !== false; label.append(box);
  $('#bShot').parentElement.after(label);
  const sync = () => { btn.hidden = !box.checked || !v.videoWidth; };
  box.onchange = () => { S.shotBtn = box.checked; api.setSettings(S); sync(); };
  for (const t of ['loadedmetadata', 'loadstart', 'emptied']) v.addEventListener(t, sync);
  sync();
});
