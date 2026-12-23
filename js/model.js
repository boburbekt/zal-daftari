// Hisob-kitob: DOM va xotiraga tegmaydi, shuning uchun alohida test qilinadi.
const OY = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[\w-]{1,60}$/;
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export const empty = () => ({ v: 1, ex: [], sets: [], weight: [] });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Kun soat 4:00 da almashadi: yarim tundan keyingi patxot ham shu mashg'ulotga yoziladi.
export function dayOf(date = new Date()) {
  const d = new Date(date.getTime() - 4 * 3600e3);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
const utc = (day) => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const daysBetween = (day, today) => Math.round((utc(today) - utc(day)) / 864e5);
export function fmtDay(day, today) {
  const [y, m, d] = day.split('-');
  return `${+d}-${OY[m - 1]}${y === today.slice(0, 4) ? '' : ' ' + y}`;
}
export function ago(day, today) {
  const n = daysBetween(day, today);
  return n === 0 ? 'bugun' : n === 1 ? 'kecha' : n > 1 ? `${n} kun oldin` : fmtDay(day, today);
}

export const num = (n) => String(+n.toFixed(2));
export const sign = (n, unit) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))} ${unit}`;
export const one = (s) => (s.kg ? `${num(s.kg)} kg × ${s.reps}` : `${s.reps} marta`);
export const topKg = (sets) => Math.max(...sets.map((s) => s.kg));
export const topReps = (sets) => Math.max(...sets.map((s) => s.reps));

export function parseNum(text, min, max, digits = 2) {
  const t = String(text).trim().replace(',', '.');
  if (!/^\d*\.?\d*$/.test(t) || !/\d/.test(t)) return null;
  return Math.min(max, Math.max(min, +(+t).toFixed(digits)));
}

// Mashqning safarlari, eskisidan yangisiga: [{day, sets}]
export function sessions(db, ex) {
  const by = new Map();
  for (const s of db.sets) if (s.ex === ex) (by.get(s.day) ?? by.set(s.day, []).get(s.day)).push(s);
  return [...by].map(([day, sets]) => ({ day, sets })).sort((a, b) => (a.day < b.day ? -1 : 1));
}
export const before = (list, day) => list.filter((x) => x.day < day).at(-1);

// Bitta patxotning o'tgan safargi shu raqamli patxotdan farqi
export function diff(a, b) {
  if (a.kg !== b.kg) return sign(a.kg - b.kg, 'kg');
  return a.reps === b.reps ? 'teng' : sign(a.reps - b.reps, 'marta');
}
export const better = (a, b) => a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);
export const best = (sets) => sets.reduce((m, s) => (!m || better(s, m) ? s : m), null);

// Keyingi patxot uchun tayyor turadigan raqamlar
export function suggest(prev, now, fallback) {
  const s = prev?.sets[now.length] ?? now.at(-1) ?? prev?.sets.at(-1) ?? fallback;
  return { kg: s.kg, reps: s.reps };
}

const okNum = (n, min, max) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
const okDay = (d) => typeof d === 'string' && DAY.test(d) && !Number.isNaN(utc(d)) && new Date(utc(d)).toISOString().startsWith(d);
const okId = (i) => typeof i === 'string' && ID.test(i);
const uniq = (list, key) => { const seen = new Set(); return list.filter((x) => !seen.has(x[key]) && seen.add(x[key])); };

// Notanish fayldan faqat to'g'ri yozuvlar olinadi
export function clean(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.ex) || !Array.isArray(d.sets) || !Array.isArray(d.weight)) return null;
  const ex = uniq(d.ex.filter((e) => e && okId(e.id) && typeof e.name === 'string' && e.name.trim())
    .map((e) => ({ id: e.id, name: e.name.trim().slice(0, 40), cat: okId(e.cat) ? e.cat : '' })), 'id');
  const ids = new Set(ex.map((e) => e.id));
  const sets = uniq(d.sets.filter((s) => s && okId(s.id) && ids.has(s.ex) && okDay(s.day) && okNum(s.kg, 0, 999) && okNum(s.reps, 1, 999))
    .map((s) => ({ id: s.id, ex: s.ex, day: s.day, kg: s.kg, reps: Math.round(s.reps) })), 'id');
  const weight = uniq(d.weight.filter((w) => w && okDay(w.day) && okNum(w.kg, 20, 400)).map((w) => ({ day: w.day, kg: w.kg })), 'day')
    .sort((a, b) => (a.day < b.day ? -1 : 1));
  return { v: 1, ex, sets, weight };
}
export const cleanPhotos = (p) => Object.fromEntries(Object.entries(p && typeof p === 'object' ? p : {})
  .filter(([k, v]) => okId(k) && typeof v === 'string' && v.length < 2e6 && PHOTO.test(v)));

// Zaxirani qo'shish: telefondagi yozuv o'chmaydi, faqat yetishmagani qo'shiladi.
export function merge(local, file) {
  const out = structuredClone(local), map = new Map();
  for (const e of file.ex) {
    const hit = out.ex.find((x) => x.id === e.id)
      ?? out.ex.find((x) => (e.cat ? x.cat === e.cat : !x.cat && x.name.toLowerCase() === e.name.toLowerCase()));
    if (hit) map.set(e.id, hit.id); else { out.ex.push(e); map.set(e.id, e.id); }
  }
  const have = new Set(out.sets.map((s) => s.id)), days = new Set(out.weight.map((w) => w.day));
  for (const s of file.sets) if (!have.has(s.id)) out.sets.push({ ...s, ex: map.get(s.ex) });
  for (const w of file.weight) if (!days.has(w.day)) out.weight.push(w);
  out.weight.sort((a, b) => (a.day < b.day ? -1 : 1));
  return { db: out, map };
}
