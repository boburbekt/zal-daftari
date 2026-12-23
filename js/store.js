// Yozuvlar localStorage'da (darrov yoziladi), suratlar IndexedDB'da.
import { clean, empty } from './model.js';
const KEY = 'zal-daftari-v1', BACKUP = 'zal-daftari-zaxira-kuni', DB = 'zal-daftari';

export function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return empty();
  let data = null;
  try { data = clean(JSON.parse(raw)); } catch { /* pastda saqlab qolinadi */ }
  if (data) return data;
  localStorage.setItem(`${KEY}-buzuq-${Date.now()}`, raw); // buzilgan yozuv ustidan yozilmaydi
  return empty();
}
export function save(db) { localStorage.setItem(KEY, JSON.stringify(db)); }
export const onOtherTab = (fn) => addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
export const backupDay = () => localStorage.getItem(BACKUP);
export const setBackupDay = (day) => localStorage.setItem(BACKUP, day);

let opened;
const open = () => (opened ??= new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { opened = undefined; no(r.error); };
}));
async function write(fn) {
  const db = await open();
  return new Promise((ok, no) => {
    const tx = db.transaction('photos', 'readwrite');
    fn(tx.objectStore('photos'));
    tx.oncomplete = () => ok();
    tx.onerror = tx.onabort = () => no(tx.error);
  });
}
export const putPhoto = (id, url) => write((s) => s.put(url, id));
export const delPhoto = (id) => write((s) => s.delete(id));
export async function photos() {
  const db = await open();
  return new Promise((ok, no) => {
    const out = new Map(), r = db.transaction('photos').objectStore('photos').openCursor();
    r.onsuccess = () => { const c = r.result; if (c) { out.set(c.key, c.value); c.continue(); } else ok(out); };
    r.onerror = () => no(r.error);
  });
}
