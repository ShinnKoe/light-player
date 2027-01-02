'use strict';
// 1.5.0: kho video ẩn, đang xem dở, chỉnh hình
(() => {
const el = (tag, text, fn) => { const n = document.createElement(tag); n.textContent = text || ''; if (fn) n.onclick = fn; return n; };
const hidden = p => base(p) !== p.split(/[\\/]/).pop();
const modal = el('div'); modal.className = 'modal'; modal.id = 'mX';
modal.innerHTML = '<div class="box wide"><header><b></b><button>✕</button></header><div class="body"></div></div>';
modal.querySelector('button').onclick = () => modal.classList.remove('show');
$('#stage').append(modal);
const body = modal.querySelector('.body');

function card(p, action, progress) {
  const c = el('div'), pic = el('i'); c.className = 'card'; c.title = base(p);
  c.append(pic, el('span', base(p)));
  api.thumbGet(p).then(r => { if (r) pic.style.backgroundImage = 'url("' + r.url + '")'; });
  if (progress) { const bar = el('u'); bar.style.width = progress * 100 + '%'; pic.append(bar); }
  c.onclick = () => { modal.classList.remove('show'); openPaths([p]); };
  if (action) c.append(el('button', action[0], e => { e.stopPropagation(); action[1](); }));
  return c;
}
function show(title, ...nodes) {
  openModal('#mX'); modal.querySelector('b').textContent = title; body.replaceChildren(...nodes);
}

/* ---------- đang xem dở ---------- */
const recents = () => store.get('recent') || [];
let last = 0;
function remember() {
  const it = list[idx];
  if (!S.resume || !it || hidden(it.path) || !(v.duration > 30) || v.currentTime < 10) return;
  const rest = recents().filter(r => r.p !== it.path);
  const done = v.currentTime / v.duration > .95;
  store.set('recent', (done ? rest : [{ p: it.path, f: v.currentTime / v.duration }, ...rest]).slice(0, 12));
}
v.addEventListener('timeupdate', () => { if (Date.now() - last > 5000) { last = Date.now(); remember(); } });
v.addEventListener('pause', remember);

async function continueCards() {
  const all = recents(), gone = await api.plMissing(all.map(r => r.p));
  return all.filter((r, i) => !gone[i]).map(r => card(r.p, ['Bỏ', () => {
    store.set('recent', recents().filter(x => x.p !== r.p)); drawHome(); if (modal.classList.contains('show')) showContinue();
  }], r.f));
}
const row = nodes => { const d = el('div'); d.className = 'cards'; d.append(...nodes); return d; };
async function showContinue() {
  const c = await continueCards();
  show('Đang xem dở', c.length ? row(c) : el('p', 'Chưa có video nào đang xem dở'));
}
const homeRow = row([]); homeRow.id = 'homeRow'; $('#empty').append(homeRow);
async function drawHome() { homeRow.replaceChildren(...(await continueCards()).slice(0, 4)); }

/* ---------- kho video ẩn ---------- */
// Đổi đường dẫn trong danh sách đang phát và playlist
async function remap(from, to) {
  list.forEach(x => { if (x.path === from) { x.path = to; x.name = base(to); x.th = null; } });
  for (const p of await api.plList())
    if (p.items.includes(from)) await api.plSave({ ...p, items: p.items.map(x => x === from ? to : x) });
  store.set('pos:' + to, store.get('pos:' + from) || 0);
  store.set('recent', recents().filter(r => r.p !== from));
  render();
}
async function hide() {
  let fail = 0;
  for (const p of await api.pickFiles()) {
    const i = list.findIndex(x => x.path === p);
    // Windows không cho đổi tên file đang mở: gỡ khỏi trình phát trước
    if (i >= 0) { const playing = i === idx; remove(i); if (playing) { v.pause(); await new Promise(r => setTimeout(r, 400)); } }
    const to = await api.vaultHide(p);
    if (to) await remap(p, to); else fail++;
  }
  if (fail) toast('Không cất được ' + fail + ' file (có thể đang được mở)');
  await showVault(); drawHome();
}
async function unhide(p) {
  const i = list.findIndex(x => x.path === p);
  if (i >= 0) { remove(i); await new Promise(r => setTimeout(r, 400)); }
  const to = await api.vaultUnhide(p);
  if (to) await remap(p, to); else toast('Không bỏ khỏi kho được');
  showVault();
}
async function showVault() {
  const files = await api.vaultList();
  show('Kho video ẩn', el('button', 'Cất video vào kho…', hide),
    files.length ? row(files.map(p => card(p, ['Bỏ khỏi kho', () => unhide(p)]))) : el('p', 'Kho đang trống'));
}
$('#tools').append(el('button', 'Đang xem dở', showContinue), el('button', 'Kho video ẩn', showVault));

/* ---------- chỉnh hình ---------- */
const DEF_VIEW = { rot: 0, flip: 1, zoom: 100, bright: 100, contrast: 100 };
// phóng to, sáng, tương phản, lật: lưu trong settings.json; góc xoay: nhớ riêng từng video
let view = { ...DEF_VIEW, ...S.view };
const keep = () => {
  S.view = { ...view, rot: 0 }; api.setSettings(S);
  if (list[idx]) store.set('rot:' + list[idx].path, view.rot);
};
const box = el('div'); box.className = 'viewbox';
const inputs = {};
function apply() {
  const w = stage.clientWidth, h = stage.clientHeight, fit = view.rot % 180 ? Math.min(w / h, h / w) : 1;
  const s = fit * view.zoom / 100;
  v.style.transform = `rotate(${view.rot}deg) scale(${s * view.flip},${s})`;
  v.style.filter = `brightness(${view.bright}%) contrast(${view.contrast}%)`;
  for (const k in inputs) inputs[k].value = view[k];
}
const rotate = () => { view.rot = (view.rot + 90) % 360; apply(); keep(); toast('Xoay ' + view.rot + '°'); };
const reset = () => { view = { ...DEF_VIEW }; apply(); keep(); };
const buttons = el('div'); buttons.className = 'row';
buttons.append(el('button', 'Xoay 90° (R)', rotate), el('button', 'Lật ngang', () => { view.flip *= -1; apply(); keep(); }), el('button', 'Đặt lại hình', reset));
box.append(el('h3', 'Chỉnh hình'), buttons);
for (const [k, text, min, max] of [['zoom', 'Phóng to', 100, 200], ['bright', 'Độ sáng', 50, 150], ['contrast', 'Tương phản', 50, 150]]) {
  const label = el('label', text), i = el('input'); i.type = 'range'; i.min = min; i.max = max;
  i.oninput = () => { view[k] = +i.value; apply(); };
  i.onchange = keep;
  inputs[k] = i; label.append(i); box.append(label);
}
$('#mSet .body').prepend(box);
v.addEventListener('loadstart', () => { view.rot = (list[idx] && store.get('rot:' + list[idx].path)) || 0; apply(); });
addEventListener('resize', apply);
document.addEventListener('keydown', e => {
  if (!modalOpen() && !e.ctrlKey && !e.altKey && e.target.id !== 'q' && e.key.toLowerCase() === 'r') rotate();
});
apply(); drawHome();

/* ---------- PiP ---------- */
// Nút X của PiP vừa đóng vừa tạm dừng, nút "quay lại" thì không: dựa vào đó để phân biệt
let pausedAt = 0;
v.addEventListener('pause', () => { pausedAt = Date.now(); });
v.addEventListener('enterpictureinpicture', () => api.pip(true));
v.addEventListener('leavepictureinpicture', () => setTimeout(() => {
  if (v.paused && !v.ended && Date.now() - pausedAt < 1000) {
    if (S.closeToBg) api.background(); // giống nút X của app
    else { saveSession(); api.quit(); }
  } else api.pip(false);
}, 300));
})();
