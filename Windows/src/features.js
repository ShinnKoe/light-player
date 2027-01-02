'use strict';
/* ---------- chay nen ---------- */
I.bg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.5"/><rect x="16.5" y="14" width="4" height="6" rx="1.5"/></svg>';
I.gear='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>';
$('#bBg').innerHTML=I.bg;$('#bSet').innerHTML=I.gear;
$('#bBg').onclick=()=>api.background();
function setBg(on){
  inBg=on;
  if(on){closeModals();hoverStop();resetPv();if(document.pictureInPictureElement)document.exitPictureInPicture();if(document.fullscreenElement)document.exitFullscreen()}
  else thPump();
}
api.onCommand(c=>({toggle:togglePlay,prev,next:()=>next(false),volUp:()=>setVol(level+.05),volDown:()=>setVol(level-.05),mute:()=>{v.muted=!v.muted},seekBack:()=>seekBy(-S.step),seekFwd:()=>seekBy(+S.step),bg:()=>setBg(true),fg:()=>setBg(false)})[c]?.());

/* ---------- phim media ---------- */
function mediaInfo(it){navigator.mediaSession.metadata=new MediaMetadata({title:it.name,artist:'LightPlayer'})}
for(const [a,f] of Object.entries({play:()=>v.play(),pause:()=>v.pause(),previoustrack:prev,nexttrack:()=>next(false),seekbackward:()=>seekBy(-S.step),seekforward:()=>seekBy(S.step)}))
  navigator.mediaSession.setActionHandler(a,f);

/* ---------- hop thoai ---------- */
function closeModals(){document.querySelectorAll('.modal').forEach(m=>m.classList.remove('show'))}
function openModal(id){closeModals();stage.classList.remove('idle');$(id).classList.add('show')}
document.querySelectorAll('.modal').forEach(m=>{
  for(const t of ['click','dblclick','wheel','keydown'])m.addEventListener(t,e=>{
    if(t==='keydown'){if(e.key==='Escape')closeModals();else if(e.ctrlKey)return}
    e.stopPropagation()});
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))closeModals()});
});
$('#bSet').onclick=()=>openModal('#mSet');
$('#bSide').onclick=toggleList;

/* ---------- cai dat ---------- */
function applySettings(){
  document.documentElement.style.setProperty('--acc',S.accent);
  $('#cue').textContent=`video::cue{font-size:${+S.subSize}%;color:${S.subColor};background:${S.subBg?'rgba(0,0,0,.75)':'transparent'};text-shadow:0 0 4px #000}`;
  api.alwaysOnTop(S.onTop);
  if(!S.pvSeek)resetPv(); if(!S.pvList)hoverStop();
  $('#shotDir').textContent=S.shotDir||'Thư mục screenshots trong dữ liệu app';
}
function saveSettings(){api.setSettings(S);applySettings();applyHotkeys()}
function fillSettings(){document.querySelectorAll('[data-s]').forEach(el=>{
  if(el.type==='checkbox')el.checked=S[el.dataset.s];else el.value=S[el.dataset.s]})}
document.querySelectorAll('[data-s]').forEach(el=>{
  const k=el.dataset.s,box=el.type==='checkbox';
  el.onchange=()=>{S[k]=box?el.checked:(k==='step'||k==='speed'?+el.value:el.value);
    if(k==='speed')setSpeed(S.speed);saveSettings()};
});
document.addEventListener('keydown',e=>{
  if(modalOpen()||e.ctrlKey||e.altKey||e.target.tagName==='INPUT')return;
  const k=e.key.toLowerCase();
  if(k==='b')api.background();
  if(k==='t'){const el=$('[data-s="onTop"]');el.checked=!el.checked;el.onchange();toast('Luôn trên cùng: '+(S.onTop?'bật':'tắt'))}
});
$('#bShotDir').onclick=async()=>{const d=await api.pickDir();if(d){S.shotDir=d;saveSettings()}};
$('#bShotOff').onclick=()=>{S.shotDir='';saveSettings()};
$('#bShotOpen').onclick=()=>api.openShots();
$('#bThumb').onclick=async()=>{await api.thumbClear();thumbCache.clear();list.forEach(it=>{it.th=null;it.fail=false});render();toast('Đã xóa cache thumbnail')};
$('#bData').onclick=()=>api.openData();

/* ---------- phim tat toan he thong ---------- */
const HK={toggle:'Phát / tạm dừng',seekBack:'Tua lùi',seekFwd:'Tua tới',next:'Bài sau',prev:'Bài trước',volUp:'Tăng âm lượng',volDown:'Giảm âm lượng',mute:'Tắt / bật tiếng',bg:'Ẩn xuống nền / mở lại'};
let capturing=null,hkFailed=[];
const keyText=k=>k?k.replace('Control','Ctrl').replace(/\+/g,' + '):'Chưa đặt';
function drawHotkeys(){
  $('#hkList').replaceChildren(...Object.entries(HK).map(([a,name])=>{
    const row=document.createElement('label'),txt=document.createElement('span'),b=document.createElement('button');
    txt.textContent=name;
    if(hkFailed.includes(a)){const s=document.createElement('small');s.textContent='Tổ hợp này đang bị phần mềm khác chiếm';s.style.color='#ff8b8b';txt.append(s)}
    b.textContent=capturing===a?'Nhấn tổ hợp phím…':keyText(S.hotkeys[a]);b.className=capturing===a?'on':'';
    b.onclick=e=>{e.preventDefault();capturing=a;api.hotkeysPause();drawHotkeys()};
    row.append(txt,b);return row}));
}
async function applyHotkeys(){capturing=null;hkFailed=await api.hotkeysApply();drawHotkeys()}
function accel(e){
  const c=e.code,named=['Space','PageUp','PageDown','Home','End','Insert','Delete','Tab','Enter'];
  const sym={Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Comma:',',Period:'.',Slash:'/',Backslash:'\\',Semicolon:';',Quote:"'",Backquote:'`'};
  const key=/^Key[A-Z]$/.test(c)?c[3]:/^Digit\d$/.test(c)?c[5]:/^Numpad\d$/.test(c)?'num'+c[6]:/^F\d+$/.test(c)||named.includes(c)?c:/^Arrow/.test(c)?c.slice(5):sym[c];
  if(!key||!(e.ctrlKey||e.altKey))return null;
  return [e.ctrlKey&&'Control',e.altKey&&'Alt',e.shiftKey&&'Shift',key].filter(Boolean).join('+');
}
window.addEventListener('keydown',e=>{
  if(!capturing)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(['Control','Alt','Shift','Meta','AltGraph'].includes(e.key))return;
  if(e.key==='Escape')return applyHotkeys();
  if(e.key==='Backspace'&&!e.ctrlKey&&!e.altKey){S.hotkeys[capturing]='';return saveSettings()}
  const k=accel(e);
  if(!k){toast('Cần tổ hợp có Ctrl hoặc Alt');return}
  if(k==='Control+W'||k==='Control+O'){toast(keyText(k)+' đã dùng trong app');return}
  const used=Object.keys(HK).find(a=>a!==capturing&&S.hotkeys[a]===k);
  if(used){toast('Đang dùng cho: '+HK[used]);return}
  S.hotkeys[capturing]=k;saveSettings();
},true);
const stopCapture=()=>{if(capturing)applyHotkeys()};
window.addEventListener('blur',stopCapture);
$('#mSet').addEventListener('click',e=>{if(e.target===$('#mSet')||e.target.closest('[data-close]'))stopCapture()});

/* ---------- dat lai cai dat ---------- */
let resetArm=0;
$('#bReset').onclick=()=>{
  const b=$('#bReset');
  if(!resetArm){b.textContent='Bấm lần nữa để đặt lại';resetArm=setTimeout(()=>{resetArm=0;b.textContent='Đặt lại toàn bộ cài đặt'},4000);return}
  clearTimeout(resetArm);resetArm=0;b.textContent='Đặt lại toàn bộ cài đặt';
  Object.assign(S,DEF,{hotkeys:{...api.hotkeyDefaults()}});fillSettings();
  shuffle=false;repeat=0;store.set('shuffle',false);store.set('repeat',0);$('#bShuf').textContent='Ngẫu nhiên: tắt';$('#bRep').textContent='Lặp: tắt';
  applyVol(.8);v.muted=false;store.set('vol',.8);$('#side').classList.remove('hide');store.set('list',true);
  setSpeed(1);setSleep('0');subDelay=0;$('#subDelay').value=0;if(subRaw)addSub(subRaw);
  saveSettings();toast('Đã đặt lại cài đặt');
};
fillSettings();applyHotkeys();

/* ---------- hen gio tat ---------- */
let sleepTimer=0;
function setSleep(x){clearTimeout(sleepTimer);sleepEnd=x==='end';$('#sleep').value=x;
  if(+x)sleepTimer=setTimeout(()=>{v.pause();setSleep('0')},x*60000)}
$('#sleep').onchange=e=>setSleep(e.target.value);

/* ---------- tre phu de ---------- */
$('#subDelay').onchange=e=>{subDelay=+e.target.value||0;if(subRaw)addSub(subRaw)};

/* ---------- bia playlist: thu muc kieu Explorer ---------- */
const thumbCache=new Map();
async function thumbOf(file){
  if(thumbCache.has(file))return thumbCache.get(file);
  let url=null;
  try{const r=await api.thumbGet(file);url=r&&r.url;
    if(!url&&!AUDIO.test(file)){const buf=await frameThumb(file);if(buf)url=await api.thumbSave(file,buf)}}catch{}
  if(url)thumbCache.set(file,url);
  return url;
}
// Anh tu chon neu co, khong thi 2 video dau tien lay duoc anh (thu toi da 8 muc)
async function coverImages(p){
  if(p.cover)return [p.cover];
  const out=[];
  for(const f of p.items.slice(0,8)){const u=await thumbOf(f);if(u)out.push(u);if(out.length===2)break}
  return out;
}
function folderIcon(p){
  const NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('class','folder');
  const add=(tag,attrs)=>{const n=document.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);svg.append(n);return n};
  add('path',{d:'M14 12Q14 8 18 8H40L47 15H80Q84 15 84 19V86Q84 90 80 90H14Z',class:'f-back'});
  const flap=()=>add('path',{d:'M14 8L38 23Q40 24 40 27V93Q40 97 36 95L16 86Q14 85 14 82Z',class:'f-flap'});
  coverImages(p).then(urls=>{
    // tam sau ve truoc, tam dau tien nam tren cung
    const spots=urls.length>1?[[46,22],[28,27]]:[[34,24]];
    [...urls].reverse().forEach((u,i)=>{const [x,y]=spots[i];
      add('image',{href:u,x,y,width:46,height:62,preserveAspectRatio:'xMidYMid slice'});
      add('rect',{x,y,width:46,height:62,class:'f-edge'})});
    flap();
  });
  return svg;
}
// Thu nho anh (toi da 512px) truoc khi luu
async function toCover(source,w,h){
  const k=Math.min(1,512/Math.max(w,h)),c=document.createElement('canvas');
  c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(source,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));
  return blob.arrayBuffer();
}
async function saveCover(data){await api.coverSet(cur.id,data);await plLoad(cur.id)}
let playingCover=null;

/* ---------- playlist da luu ---------- */
let pls=[],cur=null,delArm=0;
const el=(tag,text,fn)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(fn)n.onclick=fn;return n};
async function plLoad(id){pls=await api.plList();cur=pls.find(p=>p.id===id)||null;await plDraw()}
async function plDraw(){
  $('#plNames').replaceChildren(...pls.map(p=>{const li=el('li','',()=>{cur=p;plDraw()});li.append(folderIcon(p),el('span',p.name+' ('+p.items.length+')'));if(cur&&p.id===cur.id)li.className='cur';return li}));
  $('#plHint').hidden=!!cur;$('#plEdit').hidden=!cur;if(!cur)return;
  const p=cur,isNew=!p.id;
  $('#plHead').style.display=isNew?'none':'';
  $('#plCover').replaceChildren(folderIcon(p));$('#coverNone').style.display=p.cover?'':'none';
  $('#plName').value=p.name;$('#plDesc').value=p.description;$('#plDel').textContent='Xóa playlist';delArm=0;
  $('#plSave').textContent=isNew?'Tạo':'Lưu tên và mô tả';
  for(const s of ['#plPlay','#plDel','#plAdd','#plItems'])$(s).style.display=isNew?'none':'';
  const miss=await api.plMissing(p.items);if(cur!==p)return;
  $('#plItems').replaceChildren(...p.items.map((f,i)=>{
    const li=el('li');li.title=miss[i]?'Không tìm thấy file: '+f:f;if(miss[i])li.className='miss';
    const move=d=>{const j=i+d;if(j<0||j>=p.items.length)return;[p.items[i],p.items[j]]=[p.items[j],p.items[i]];plWrite()};
    const th=el('div');th.className=AUDIO.test(f)?'th au':'th';if(!miss[i]){li._th={th,f};plSeen.observe(li)}
    li.append(th,el('span',base(f)),el('button','↑',()=>move(-1)),el('button','↓',()=>move(1)),el('button','✕',()=>{p.items.splice(i,1);plWrite()}));
    return li}));
}
// thumbnail cho từng mục playlist: chỉ nạp khi cuộn tới, lần lượt từng cái
let plChain=Promise.resolve();
const plSeen=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;plSeen.unobserve(e.target);const {th,f}=e.target._th;
  plChain=plChain.then(async()=>{
    let url=(await api.thumbGet(f))?.url;
    if(!url&&!AUDIO.test(f)){const buf=await frameThumb(f);if(buf)url=await api.thumbSave(f,buf)}
    if(url){const im=new Image();im.alt='';im.src=url;th.append(im);th.classList.add('ok')}
  }).catch(()=>{})}));
async function plWrite(){try{const id=await api.plSave(cur);await plLoad(id)}catch{toast('Không lưu được playlist')}}
function plAddPaths(paths){const n=cur.items.length;cur.items=[...new Set([...cur.items,...paths])];toast('Đã thêm '+(cur.items.length-n)+' video');plWrite()}
$('#bList').onclick=()=>{openModal('#mPl');plLoad(cur&&cur.id)};
$('#plNew').onclick=()=>{cur={name:'',description:'',items:[]};plDraw();$('#plName').focus()};
$('#plSave').onclick=()=>{const name=$('#plName').value.trim();if(!name){toast('Nhập tên playlist');$('#plName').focus();return}
  cur.name=name;cur.description=$('#plDesc').value.trim();plWrite()};
$('#plDel').onclick=async()=>{if(!delArm){delArm=1;$('#plDel').textContent='Bấm lần nữa để xóa';return}await api.plDelete(cur.id);plLoad()};
$('#plCur').onclick=()=>idx>=0?plAddPaths([list[idx].path]):toast('Chưa có video đang xem');
$('#plAll').onclick=()=>list.length?plAddPaths(list.map(x=>x.path)):toast('Danh sách đang trống');
$('#plFiles').onclick=async()=>{const f=await api.pickFiles();if(f.length)plAddPaths(await api.expand(f,true))};
$('#plPlay').onclick=()=>{if(cur.items.length){const p=cur;closeModals();openPaths(p.items,false);
  coverImages(p).then(u=>playingCover={url:u[0],items:new Set(p.items)})}};
$('#coverFile').onclick=async()=>{const data=await api.coverPick();if(data===null)return;
  try{const img=await createImageBitmap(new Blob([data]));await saveCover(await toCover(img,img.width,img.height))}
  catch{toast('Không đọc được ảnh (tối đa 20 MB)')}};
$('#coverFrame').onclick=async()=>{if(!v.videoWidth)return toast('Chưa có video đang xem');
  await saveCover(await toCover(v,v.videoWidth,v.videoHeight))};
$('#coverNone').onclick=()=>saveCover(null);

/* ---------- bang mini ---------- */
let mini=false;
function setMini(on){mini=on;closeModals();hoverStop();resetPv();
  if(on){if(document.fullscreenElement)document.exitFullscreen();if(document.pictureInPictureElement)document.exitPictureInPicture()}
  document.body.classList.toggle('mini',on);api.mini(on);drawMini()}
function drawMini(){
  if(!mini)return;
  const it=list[idx];
  $('#mName').textContent=it?it.name:'Chưa có bài';$('#mName').title=it?it.name:'';
  if(it&&!it.th&&!it.fail&&!it.q){it.vis=it.q=true;thQ.push(it);thPump()}
  const art=it?.th||(it&&playingCover?.items.has(it.path)?playingCover.url:'');
  $('#mArt').style.backgroundImage=art?`url("${art}")`:'';$('#mArt').textContent=art?'':'♪';
  $('#mPlay').textContent=v.paused?'▶':'⏸';$('#mVol').value=level*100;
  $('#mSeek').value=v.duration?v.currentTime/v.duration*1000:0;
}
setInterval(drawMini,500);
for(const t of ['play','pause','loadedmetadata'])v.addEventListener(t,drawMini);
$('#bMini').onclick=()=>setMini(true);$('#mFull').onclick=()=>setMini(false);
$('#mPrev').onclick=prev;$('#mNext').onclick=()=>next(false);$('#mPlay').onclick=togglePlay;
$('#mVol').oninput=e=>setVol(e.target.value/100);
$('#mSeek').oninput=e=>{if(v.duration)v.currentTime=e.target.value/1000*v.duration};
for(const t of ['click','dblclick','wheel'])$('#mini').addEventListener(t,e=>e.stopPropagation());
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='u'&&!e.ctrlKey&&!e.altKey&&!modalOpen()&&e.target.type!=='text'&&e.target.type!=='search')setMini(!mini)});

/* ---------- .m3u ---------- */
$('#plImport').onclick=async()=>{
  try{const r=await api.m3uImport();if(!r)return;
    if(!r.items.length)return toast('File .m3u không có video/nhạc trên máy');
    cur={name:r.name,description:'',items:r.items};await plWrite();toast('Đã nhập '+r.items.length+' mục')}
  catch{toast('Không đọc được file .m3u')}};
$('#plExport').onclick=async()=>{try{if(await api.m3uExport(cur.name,cur.items))toast('Đã xuất .m3u')}catch{toast('Không ghi được file .m3u')}};

/* ---------- phien truoc + khoi dong ---------- */
let ready=false;
function saveSession(){if(ready)api.setSession({paths:list.map(x=>x.path).filter(p=>!/[\\/]\.[^\\/]*$/.test(p)),current:list[idx]?.path||null,time:v.currentTime||0})}
setInterval(()=>{savePos();if(!v.paused)saveSession()},10000);
window.addEventListener('beforeunload',saveSession);
async function start(){
  applySettings();setSpeed(S.speed);$('#toast').style.opacity=0;
  const last=S.restore&&!api.initial.length&&api.getSession();
  if(api.initial.length)await openPaths(api.initial,false);
  else if(last?.paths?.length){
    const files=await api.expand(last.paths,true);
    if(files.length&&!list.length){
      list=files.map(f=>({path:f,name:base(f),au:AUDIO.test(f)}));
      const i=files.indexOf(last.current);startAt=i>=0&&S.resume?last.time:0;
      render();await play(Math.max(0,i),false);
    }
  }
  ready=true;
}
start();
