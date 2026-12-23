import * as M from './model.js';
import * as Store from './store.js';
import { CAT, PARTS, byId, draw as figure, blank } from './catalog.js';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const app = $('app');
let db = Store.load(), photos = new Map(), installer = null, ready = false;
// Ekran holati. nav: tarixga (telefonning "orqaga" tugmasi) yoziladi, qolgani vaqtinchalik.
let nav = { tab: 'list', id: null, day: null };
const ui = { view: 'day', kg: 0, reps: 10, set: null, edit: false, part: PARTS[0], find: '', draft: '', photo: '', body: null, wday: null };

const today = () => M.dayOf();
const exOf = (id) => db.ex.find((e) => e.id === id);
const day = () => nav.day ?? today();
const fmt = (d) => M.fmtDay(d, today());

let toastTimer;
function toast(text) { clearTimeout(toastTimer); $('toast').textContent = text; toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 3500); }
function commit(next) {
  try { Store.save(next); } catch { toast("Saqlanmadi: telefonda joy qolmagan bo'lishi mumkin."); return false; }
  db = next; return true;
}
const change = (fn) => { const next = structuredClone(db); fn(next); return commit(next); };
function ask(text, yes) {
  $('ask-text').textContent = text; $('ask-yes').textContent = yes;
  const d = $('ask'); d.returnValue = ''; d.showModal();
  return new Promise((ok) => { d.onclose = () => ok(d.returnValue === 'yes'); });
}
$('ask-no').onclick = () => $('ask').close('');
$('ask-yes').onclick = () => $('ask').close('yes');

/* ---------- ko'rinish bo'laklari ---------- */
const picture = (e) => (photos.has(e.id) ? `<img class="pic" src="${esc(photos.get(e.id))}" alt="">` : byId.has(e.cat) ? figure(byId.get(e.cat)) : blank);
const file = (id, text, accept) => `<label class="file">${text}<input type="file" id="${id}" accept="${accept}"></label>`;
const stepper = (id, label, value, by) => `<div class="step"><button id="${id}-" data-step="${id}" data-by="-${by}" aria-label="${label}: kamaytirish">−</button><label>${label}<input id="${id}" type="text" inputmode="${id === 'reps' ? 'numeric' : 'decimal'}" autocomplete="off" value="${value}"></label><button id="${id}+" data-step="${id}" data-by="${by}" aria-label="${label}: oshirish">+</button></div>`;

function barbell(kg) {
  let left = (kg - 20) / 2, x = 112, out = '';
  for (const [w, h, t, c] of [[25, 100, 15, '#d3222f'], [20, 100, 14, '#2f63e0'], [15, 86, 13, '#f0b400'], [10, 70, 12, '#2c9a4b'], [5, 52, 10, '#e8e8e4'], [2.5, 42, 8, '#d3222f'], [1.25, 34, 6, '#8b8e96']])
    while (left >= w - 0.001 && x > 20) { left -= w; x -= t + 2; for (const a of [x, 360 - x - t]) out += `<rect x="${a}" y="${56 - h / 2}" width="${t}" height="${h}" rx="3" fill="${c}" stroke="#0003"/>`; }
  return `<svg class="bar" viewBox="0 0 360 112" aria-hidden="true"><rect x="4" y="51" width="352" height="10" rx="3" fill="var(--steel)"/><rect x="112" y="53" width="136" height="6" fill="var(--mute)"/>${out}<rect x="112" y="44" width="7" height="24" rx="2" fill="var(--steel)"/><rect x="241" y="44" width="7" height="24" rx="2" fill="var(--steel)"/></svg>`;
}

/* ---------- ekranlar ---------- */
function installNote() {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return '';
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return `<div class="note"><b>Avval telefonga o'rnating</b>${installer ? `<button class="main wide" id="install">O'rnatish</button>`
    : `<p>${ios ? "Safari'da pastdagi ulashish tugmasi → “Add to Home Screen”. Yozuvlarni o'rnatilgan ilovada boshlang: Safari'dagi yozuvlar unga o'tmaydi." : "Chrome menyusi (⋮) → “Ilovani o'rnatish” yoki “Bosh ekranga qo'shish”."}</p>`}<p><small>O'rnatgach, internet bor joyda bir marta oching. Keyin internet kerak emas.</small></p></div>`;
}
function backupNote() {
  if (db.sets.length < 20) return '';
  const last = Store.backupDay(), n = last ? M.daysBetween(last, today()) : null;
  return n !== null && n < 30 ? '' : `<div class="note"><small>${n === null ? 'Hali zaxira olinmagan.' : `Zaxira olinganiga ${n} kun bo'ldi.`}</small><br><button class="link" data-tab="zaxira">Zaxira olish</button></div>`;
}
function listView() {
  const t = today();
  const rows = db.ex.map((e) => [e, M.sessions(db, e.id).at(-1)]).sort((a, b) => (b[1]?.day ?? '').localeCompare(a[1]?.day ?? ''));
  return `<h1>Mashqlar</h1>${installNote()}${backupNote()}${rows.length ? '' : `<p>Bugun qiladigan birinchi mashqni qo'shing. Nomini bilmasangiz, rasmidan topasiz.</p>`}` +
    rows.map(([e, l]) => `<button class="ex" data-open="${e.id}">${picture(e)}<b>${esc(e.name)}</b><span class="num">${l ? (M.topKg(l.sets) ? `${M.num(M.topKg(l.sets))} kg` : `${M.topReps(l.sets)} marta`) : 'yangi'}</span><small>${l ? M.ago(l.day, t) : 'hali qilinmagan'}</small><small>${l ? `${l.sets.length} patxot` : ''}</small></button>`).join('') +
    `<button class="main wide" data-tab="add">+ Mashq qo'shish</button>`;
}
const plain = (s) => s.toLowerCase().replace(/['’‘ʻʼ`]/g, '');
const catalog = () => { const q = plain(ui.find.trim()); const hit = CAT.filter((c) => (q ? plain(c.name).includes(q) : c.part === ui.part)); return hit.length ? hit.map((c) => `<button data-cat="${c.id}">${figure(c)}${esc(c.name)}</button>`).join('') : '<p>Bunday mashq topilmadi.</p>'; };
function addView() {
  return `<button class="back" id="back">← Mashqlar</button><h1>Mashq qo'shish</h1><h2 style="margin-top:12px">Qayeringiz ishlayapti?</h2>
  <div class="chips">${PARTS.map((p, i) => `<button id="part${i}" data-part="${i}" aria-pressed="${!ui.find && p === ui.part}">${esc(p)}</button>`).join('')}</div>
  <input type="search" id="find" aria-label="Mashqni nomidan qidirish" placeholder="Yoki nomidan qidiring" value="${esc(ui.find)}" style="margin-bottom:14px"><div class="cat" id="cat">${catalog()}</div>
  <h2>Topilmadimi?</h2><small>Trenajyorni suratga oling yoki o'zingizcha nomlang. Bittasi yetarli.</small>${ui.photo ? `<img class="pic shot" src="${esc(ui.photo)}" alt="Olingan surat">` : ''}${file('photo', ui.photo ? 'Boshqa surat olish' : 'Suratga olish', 'image/*')}
  <form id="new"><input type="text" id="name" maxlength="40" autocomplete="off" aria-label="Mashq nomi" placeholder="Masalan: ko'k trenajyor" value="${esc(ui.draft)}"><button class="main">Saqlash</button></form>`;
}
function dayView(e) {
  const all = M.sessions(db, e.id), prev = M.before(all, day()), now = all.find((x) => x.day === day())?.sets ?? [];
  const n = Math.max(prev?.sets.length ?? 0, now.length);
  let rows = '';
  for (let i = 0; i < n; i++) {
    const a = now[i], b = prev?.sets[i], cells = `<span>${i + 1}</span><span>${b ? M.one(b) : '—'}</span><span>${a ? M.one(a) : ''}</span><span class="up">${a && b ? M.diff(a, b) : ''}</span>`;
    rows += a ? `<button class="row" data-set="${a.id}" aria-pressed="${ui.set === a.id}" aria-label="${i + 1}-patxot, ${M.one(a)}. Tuzatish">${cells}</button>` : `<div class="row">${cells}</div>`;
  }
  const at = now.findIndex((s) => s.id === ui.set) + 1;
  return `${nav.day ? `<div class="note"><b>${fmt(nav.day)}dagi yozuvni tuzatyapsiz</b></div>` : ''}<div id="barbell">${byId.get(e.cat)?.kind === 'bar' ? barbell(ui.kg) : ''}</div>` +
    stepper('kg', ui.kg ? 'kg' : "kg (o'z vazningiz)", M.num(ui.kg), 2.5) + stepper('reps', 'necha marta', ui.reps, 1) +
    (at ? `<button class="main wide" id="fix">${at}-patxotni tuzatish</button><button class="ghost wide" id="drop">${at}-patxotni o'chirish</button><button class="ghost wide" id="cancel">Bekor qilish</button>`
      : `<button class="main wide" id="save">${now.length + 1}-patxotni yozish</button>`) +
    (n ? `<div class="row th"><span>№</span><span>${prev ? `Oldin, ${fmt(prev.day)}` : 'Oldin'}</span><span>${nav.day ? fmt(nav.day) : 'Bugun'}</span><span>Farq</span></div>${rows}${now.length && !at ? '<p><small>Tuzatish uchun yozilgan patxotni bosing.</small></p>' : ''}`
      : '<p><small>Birinchi marta qilyapsiz. Keyingi safar bugungi natija shu yerda turadi.</small></p>');
}
function growView(e) {
  const all = M.sessions(db, e.id), t = today();
  if (!all.length) return "<p>Birinchi patxotni yozsangiz, o'sish shu yerda ko'rinadi.</p>";
  const kg = all.some((s) => M.topKg(s.sets) > 0), val = (s) => (kg ? M.topKg(s.sets) : M.topReps(s.sets)), unit = kg ? 'kg' : 'marta';
  const shown = all.slice(-12), max = Math.max(...shown.map(val));
  return `<div class="facts"><div><small>Birinchi kundan</small><span class="num up">${M.sign(val(all.at(-1)) - val(all[0]), unit)}</span></div><div><small>Rekord</small><span class="num">${M.one(M.best(all.flatMap((s) => s.sets)))}</span></div></div>
  <h2>${kg ? 'Eng katta kilo' : "Bir patxotda eng ko'pi"}${all.length > 12 ? ', oxirgi 12 safar' : ''}</h2>` +
    shown.map((s, i) => `<div class="grow${i === shown.length - 1 ? ' last' : ''}"><span>${fmt(s.day)}</span><i style="width:${max ? (val(s) / max) * 100 : 0}%"></i><b>${M.num(val(s))}${kg ? ' kg' : ''}</b></div>`).join('') +
    `<h2>Hamma safar</h2>${all.reverse().map((s) => `<button class="hist" data-day="${s.day}"><span>${fmt(s.day)}<br><small>${M.ago(s.day, t)}</small></span><small>${s.sets.map(M.one).join(', ')}</small></button>`).join('')}<p><small>Eski yozuvni tuzatish uchun kunini bosing.</small></p>`;
}
function exView(e) {
  return `<button class="back" id="back">← Orqaga</button><div class="head"><h1>${esc(e.name)}</h1>${picture(e)}</div>
  ${ui.edit ? `<form id="rename"><input type="text" id="newname" maxlength="40" autocomplete="off" aria-label="Yangi nomi" value="${esc(e.name)}" required><button class="main">Saqlash</button></form>${file('rephoto', photos.has(e.id) ? 'Suratini almashtirish' : "Surat qo'yish", 'image/*')}<button class="ghost wide" id="remove">Mashqni o'chirish</button><button class="link" id="edit">Yopish</button>` : `<button class="link" id="edit">Nomi yoki suratini o'zgartirish</button>`}
  <div class="seg">${[['day', nav.day ? fmt(nav.day) : 'Bugun'], ['grow', "O'sish"]].map(([k, t]) => `<button id="v-${k}" data-view="${k}" aria-pressed="${ui.view === k}">${t}</button>`).join('')}</div>${ui.view === 'day' ? dayView(e) : growView(e)}`;
}
function historyView() {
  const days = new Map(), t = today();
  for (const e of db.ex) for (const s of M.sessions(db, e.id)) (days.get(s.day) ?? days.set(s.day, []).get(s.day)).push([e, s.sets]);
  const list = [...days].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return `<h1>Tarix</h1>${list.length ? '' : "<p>Patxot yozganingizdan keyin mashg'ulotlar shu yerda kunma-kun turadi.</p>"}` + list.map(([d, items]) => `<h2>${fmt(d)}, ${M.ago(d, t)}</h2>${items.map(([e, sets]) => `<button class="hist" data-open="${e.id}"><span>${esc(e.name)}</span><small>${sets.map(M.one).join(', ')}</small></button>`).join('')}`).join('');
}
const wDay = () => ui.wday ?? today();
const wNow = () => ui.body ?? db.weight.find((w) => w.day === wDay())?.kg ?? db.weight.at(-1)?.kg ?? 70;
function weightView() {
  const w = db.weight, t = today(), has = w.some((x) => x.day === wDay()), label = ui.wday ? `${fmt(ui.wday)}dagi vaznim, kg` : 'bugungi vaznim, kg';
  let out = `<h1>Vaznim</h1>${stepper('body', label, M.num(wNow()), 0.1)}<button class="main wide" id="weigh">${has ? 'Vaznni yangilash' : 'Vaznni yozish'}</button>${ui.wday ? `<button class="ghost wide" id="unweigh">Bu kunni o'chirish</button><button class="ghost wide" id="cancel">Bekor qilish</button>` : ''}`;
  if (!w.length) return `${out}<p><small>Vazningizni yozib borsangiz, qanday o'zgarayotgani shu yerda ko'rinadi.</small></p>`;
  const last = w.at(-1), v = w.map((x) => x.kg), lo = Math.min(...v), hi = Math.max(...v), len = M.daysBetween(w[0].day, last.day) || 1;
  out += `<div class="facts"><div><small>Birinchi kundan</small><span class="num">${M.sign(last.kg - v[0], 'kg')}</span></div><div><small>Oxirgisi, ${M.ago(last.day, t)}</small><span class="num">${M.num(last.kg)} kg</span></div></div>`;
  if (w.length > 1) {
    const pt = w.map((x) => [14 + (M.daysBetween(w[0].day, x.day) / len) * 312, 104 - ((x.kg - lo) / (hi - lo || 1)) * 76]);
    out += `<svg class="line" viewBox="0 0 340 126" role="img" aria-label="Vazn grafigi: ${M.num(v[0])} kg dan ${M.num(last.kg)} kg gacha"><polyline points="${pt.map((p) => p.join()).join(' ')}" fill="none" stroke="var(--up)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${pt.at(-1)[0]}" cy="${pt.at(-1)[1]}" r="6" fill="var(--red)"/></svg>`;
  }
  return out + w.map((x, i) => `<button class="hist" data-wday="${x.day}"><span>${fmt(x.day)}</span><span>${M.num(x.kg)} kg <small>${i ? M.sign(x.kg - w[i - 1].kg, 'kg') : ''}</small></span></button>`).reverse().join('');
}
function backupView() {
  const last = Store.backupDay();
  return `<h1>Zaxira</h1><p>Yozuvlar faqat shu telefonda turadi. Telefon almashsa yoki yo'qolsa, zaxira fayldan tiklaysiz.</p>
  <button class="main wide" id="export">Zaxira faylni olish</button>${file('import', 'Fayldan tiklash', '.json,application/json')}
  <p><small>${last ? `Oxirgi zaxira: ${fmt(last)}, ${M.ago(last, today())}.` : 'Hali zaxira olinmagan.'} Faylni Telegram'dagi “Saqlangan xabarlar”ga tashlab qo'ysangiz, yo'qolmaydi. Tiklashda telefondagi yozuvlar o'chmaydi, yetishmagani qo'shiladi.</small></p>
  <h2>Internetsiz ishlash</h2><p id="offline">${ready ? 'Tayyor. Zalda internetsiz ochiladi.' : "Hali tayyor emas. Internet bor joyda ilovani bir marta oching va shu yozuv o'zgarishini kuting."}</p>${installNote()}`;
}

function render(keep = true) {
  const e = nav.id && exOf(nav.id), y = app.scrollTop, focus = document.activeElement?.id;
  if (nav.id && !e) nav = { tab: 'list', id: null, day: null };
  app.innerHTML = e ? exView(e) : { list: listView, add: addView, tarix: historyView, vazn: weightView, zaxira: backupView }[nav.tab]();
  $('nav').innerHTML = [['list', 'Mashqlar'], ['tarix', 'Tarix'], ['vazn', 'Vaznim'], ['zaxira', 'Zaxira']].map(([k, t]) => `<button id="t-${k}" data-tab="${k}"${nav.tab === k || (k === 'list' && nav.tab === 'add') ? ' aria-current="page"' : ''}>${t}</button>`).join('');
  app.scrollTop = keep ? y : 0;
  if (focus) $(focus)?.focus({ preventScroll: true });
}

/* ---------- harakatlar ---------- */
function prefill() {
  const e = exOf(nav.id); if (!e) return;
  const all = M.sessions(db, e.id), kind = byId.get(e.cat)?.kind;
  Object.assign(ui, { set: null }, M.suggest(M.before(all, day()), all.find((x) => x.day === day())?.sets ?? [], { kg: kind === 'bar' ? 20 : kind === 'own' ? 0 : 10, reps: 10 }));
}
function enter() { Object.assign(ui, { view: 'day', edit: false, set: null, body: null, wday: null, find: '', draft: '', photo: '' }); if (nav.id) prefill(); render(false); }
function go(to, replace) { nav = { tab: 'list', id: null, day: null, ...to }; history[replace ? 'replaceState' : 'pushState']({ zal: nav, deep: replace ? history.state?.deep : true }, ''); enter(); }
addEventListener('popstate', (ev) => { nav = ev.state?.zal ?? { tab: 'list', id: null, day: null }; enter(); });

function addExercise(name, cat = '') {
  const e = { id: M.newId(), name, cat };
  return change((d) => d.ex.push(e)) ? e : null;
}
async function keepPhoto(id, url) {
  try { await Store.putPhoto(id, url); photos.set(id, url); } catch { toast('Surat saqlanmadi.'); }
}
function shrink(f) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { const k = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.75)); };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('surat')); };
    im.src = url;
  });
}
const LIMIT = { kg: [0, 999, 2], reps: [1, 999, 0], body: [20, 400, 1] };
const read = (id) => (id === 'body' ? wNow() : ui[id]);
const saveSet = () => {
  const old = M.best(M.sessions(db, nav.id).flatMap((s) => s.sets)), s = { id: M.newId(), ex: nav.id, day: day(), kg: ui.kg, reps: ui.reps };
  if (!change((d) => d.sets.push(s))) return;
  navigator.storage?.persist?.().catch(() => {});
  toast(old && M.better(s, old) ? `Yangi rekord: ${M.one(s)}` : 'Yozildi');
  prefill(); render();
};
async function exportFile() {
  const data = JSON.stringify({ ...db, app: 'zal-daftari', photos: Object.fromEntries(photos) });
  const f = new File([data], `zal-daftari-${today()}.json`, { type: 'application/json' });
  try {
    if (navigator.maxTouchPoints && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else throw new Error('ulashib bo‘lmaydi');
  } catch (err) {
    if (err.name === 'AbortError') return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  }
  try { Store.setBackupDay(today()); } catch { /* faqat eslatma uchun */ }
  render();
}
async function importFile(f) {
  let raw = null; try { raw = JSON.parse(await f.text()); } catch { /* pastda aytiladi */ }
  const data = M.clean(raw);
  if (!data) return toast('Bu zal daftari zaxirasi emas.');
  if (!(await ask(`Faylda ${data.ex.length} ta mashq, ${data.sets.length} ta patxot bor. Telefondagi yozuvlarga qo'shilsinmi?`, "Qo'shish"))) return;
  const { db: next, map } = M.merge(db, data);
  if (!commit(next)) return;
  for (const [id, url] of Object.entries(M.cleanPhotos(raw.photos))) { const to = map.get(id); if (to && !photos.has(to)) await keepPhoto(to, url); }
  toast('Zaxira qo‘shildi'); render();
}

const actions = {
  back: () => (history.state?.deep ? history.back() : go({}, true)),
  save: saveSet,
  fix: () => { if (change((d) => Object.assign(d.sets.find((s) => s.id === ui.set), { kg: ui.kg, reps: ui.reps }))) { prefill(); render(); toast('Tuzatildi'); } },
  drop: () => { if (change((d) => { d.sets = d.sets.filter((s) => s.id !== ui.set); })) { prefill(); render(); toast("Patxot o'chirildi"); } },
  cancel: () => { if (nav.id) prefill(); ui.wday = ui.body = null; render(); },
  edit: () => { ui.edit = !ui.edit; render(); },
  remove: async () => {
    const e = exOf(nav.id), n = db.sets.filter((s) => s.ex === e.id).length;
    if (!(await ask(`“${e.name}” va uning ${n} ta patxoti butunlay o'chadi.`, "O'chirish"))) return;
    if (!change((d) => { d.ex = d.ex.filter((x) => x.id !== e.id); d.sets = d.sets.filter((s) => s.ex !== e.id); })) return;
    photos.delete(e.id); Store.delPhoto(e.id).catch(() => {}); go({}, true);
  },
  weigh: () => { const kg = wNow(), d0 = wDay(); if (change((d) => { d.weight = [...d.weight.filter((w) => w.day !== d0), { day: d0, kg }].sort((a, b) => (a.day < b.day ? -1 : 1)); })) { ui.body = ui.wday = null; render(); toast('Vazn yozildi'); } },
  unweigh: () => { if (change((d) => { d.weight = d.weight.filter((w) => w.day !== ui.wday); })) { ui.body = ui.wday = null; render(); } },
  export: exportFile,
  install: async () => { const p = installer; installer = null; await p.prompt(); render(); },
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b || b.closest('dialog') || b.form) return;
  const d = b.dataset;
  if (d.tab) go({ tab: d.tab });
  else if (d.open) go({ id: d.open });
  else if (d.day) go({ id: nav.id, day: d.day === today() ? null : d.day });
  else if (d.view) { ui.view = d.view; render(); }
  else if (d.part) { ui.part = PARTS[d.part]; ui.find = ''; render(); }
  else if (d.cat) { const c = byId.get(d.cat), e = db.ex.find((x) => x.cat === c.id) ?? addExercise(c.name, c.id); if (e) go({ id: e.id }, true); }
  else if (d.set) { const s = db.sets.find((x) => x.id === d.set); Object.assign(ui, { set: s.id, kg: s.kg, reps: s.reps }); render(); }
  else if (d.wday) { ui.wday = d.wday === today() ? null : d.wday; ui.body = null; render(false); }
  else if (d.step) { const [lo, hi, dig] = LIMIT[d.step]; ui[d.step] = (Math.min(hi, Math.max(lo, +(read(d.step) + +d.by).toFixed(dig)))); render(); }
  else if (Object.hasOwn(actions, b.id)) actions[b.id]();
});
document.addEventListener('input', (ev) => {
  const { id, value } = ev.target;
  if (id === 'name') ui.draft = value;
  else if (id === 'find') { ui.find = value; $('cat').innerHTML = catalog(); document.querySelectorAll('[data-part]').forEach((b) => b.setAttribute('aria-pressed', !value && PARTS[b.dataset.part] === ui.part)); }
  else if (LIMIT[id]) { const n = M.parseNum(value, ...LIMIT[id]); if (n !== null) { ui[id] = n; if (id === 'kg' && $('barbell').firstChild) $('barbell').innerHTML = barbell(n); } }
});
document.addEventListener('focusin', (ev) => { if (LIMIT[ev.target.id]) ev.target.select(); });
document.addEventListener('change', async (ev) => {
  const t = ev.target, f = t.files?.[0];
  if (LIMIT[t.id]) { t.value = M.num(read(t.id)); return; }
  if (!f) return;
  if (t.id === 'import') { await importFile(f); t.value = ''; return; }
  const id = nav.id;
  let url; try { url = await shrink(f); } catch { return toast("Bu suratni ochib bo'lmadi, boshqasini tanlang."); }
  if (t.id === 'rephoto') await keepPhoto(id, url); else ui.photo = url;
  render();
});
document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (ev.target.id === 'rename') {
    const name = $('newname').value.trim(); if (!name) return;
    if (change((d) => { d.ex.find((e) => e.id === nav.id).name = name; })) { ui.edit = false; render(); }
    return;
  }
  const name = $('name').value.trim(), photo = ui.photo;
  if (!name && !photo) return toast('Surat oling yoki biror nom yozing.');
  const e = addExercise(name || 'Nomsiz trenajyor'); if (!e) return;
  if (photo) await keepPhoto(e.id, photo);
  go({ id: e.id }, true);
});

/* ---------- ishga tushirish ---------- */
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installer = ev; if (nav.tab === 'list' && !nav.id) render(); });
addEventListener('appinstalled', () => { installer = null; render(); });
Store.onOtherTab(() => { db = Store.load(); render(); });
// Ilova ochiq qolib, ertasi kuni qaytilsa "Bugun" yangilanadi
let shownDay = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && shownDay !== today()) { shownDay = today(); if (nav.id) prefill(); render(); } });

nav = history.state?.zal ?? nav;
history.replaceState({ zal: nav, deep: history.state?.deep }, '');
enter();
Store.photos().then((p) => { photos = new Map([...p, ...photos]); render(); }).catch(() => toast('Suratlarni ochib bo‘lmadi.'));

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (ev) => { if (ev.data === 'tayyor' && !ready) { ready = true; if ($('offline')) render(); } });
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then((r) => r.active.postMessage('tekshir'));
}
