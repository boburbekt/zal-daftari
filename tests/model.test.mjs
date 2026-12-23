import test from 'node:test'; import eq from 'node:assert/strict';
import * as M from '../js/model.js';
const S = (id, day, kg, reps, ex = 'a') => ({ id, ex, day, kg, reps });
const DB = (over = {}) => ({ v: 1, ex: [{ id: 'a', name: 'Jim', cat: 'jim' }], sets: [], weight: [], ...over });

test('kun soat 4 da almashadi', () => {
  eq.equal(M.dayOf(new Date(2026, 11, 24, 1, 30)), '2026-12-23');
  eq.equal(M.dayOf(new Date(2026, 11, 24, 4, 0)), '2026-12-24');
  eq.equal(M.dayOf(new Date(2027, 0, 1, 0, 5)), '2026-12-31');
});
test('sanalar', () => {
  eq.equal(M.ago('2026-12-23', '2026-12-23'), 'bugun');
  eq.equal(M.ago('2026-12-31', '2027-01-01'), 'kecha');
  eq.equal(M.ago('2026-12-17', '2026-12-23'), '6 kun oldin');
  eq.equal(M.fmtDay('2025-12-17', '2026-01-02'), '17-dek 2025');
});
test('raqam yozish: vergul, chegaralar, xato matn', () => {
  eq.equal(M.parseNum('62,5', 0, 999), 62.5);
  eq.equal(M.parseNum('5000', 0, 999), 999);
  for (const x of ['', '.', 'abc', '1.2.3', '-5']) eq.equal(M.parseNum(x, 0, 999), null);
});
test('farq: avval kilo, keyin marta', () => {
  eq.equal(M.diff({ kg: 62.5, reps: 8 }, { kg: 60, reps: 10 }), '+2.5 kg');
  eq.equal(M.diff({ kg: 60, reps: 8 }, { kg: 60, reps: 10 }), '−2 marta');
  eq.equal(M.diff({ kg: 0, reps: 8 }, { kg: 0, reps: 8 }), 'teng');
});
test('safarlar, oldingisi va tavsiya', () => {
  const db = DB({ sets: [S('3', '2026-12-20', 60, 8), S('1', '2026-12-10', 50, 10), S('2', '2026-12-20', 60, 10)] });
  const all = M.sessions(db, 'a');
  eq.deepEqual(all.map((s) => s.day), ['2026-12-10', '2026-12-20']);
  eq.equal(M.before(all, '2026-12-20').day, '2026-12-10');
  eq.deepEqual(M.suggest(all[1], [], null), { kg: 60, reps: 8 });
  eq.deepEqual(M.suggest(undefined, [], { kg: 20, reps: 10 }), { kg: 20, reps: 10 });
  eq.equal(M.best(db.sets).id, '2');
});
test('begona yoki buzuq fayl', () => {
  for (const x of [null, [], {}, { ex: 1, sets: [], weight: [] }]) eq.equal(M.clean(x), null);
  const c = M.clean(DB({ ex: [{ id: 'a', name: ' Jim ' }, { id: '"><img>', name: 'x' }], sets: [S('1', '2026-12-10', 50, 10), S('2', '2026-02-31', 5, 1), S('3', '2026-12-10', NaN, 1), S('4', '2026-12-10', 5, 1, 'yoq')], weight: [{ day: '2026-12-10', kg: 7000 }] }));
  eq.deepEqual([c.ex.length, c.ex[0].name, c.sets.map((s) => s.id), c.weight.length], [1, 'Jim', ['1'], 0]);
  eq.deepEqual(Object.keys(M.cleanPhotos({ a: 'data:image/jpeg;base64,AAAA', b: 'data:image/svg+xml,<svg>', c: 'https://x' })), ['a']);
});
test('zaxira qo\'shish: takrorlanmaydi, mahalliy yozuv qoladi', () => {
  const local = DB({ sets: [S('1', '2026-12-10', 50, 10)], weight: [{ day: '2026-12-10', kg: 77 }] });
  const file = DB({ ex: [{ id: 'z', name: 'Boshqa nom', cat: 'jim' }, { id: 'q', name: 'Ko\'k', cat: '' }], sets: [S('1', '2026-12-10', 50, 10, 'z'), S('9', '2026-12-01', 40, 10, 'z')], weight: [{ day: '2026-12-10', kg: 99 }, { day: '2026-12-01', kg: 78 }] });
  const { db } = M.merge(local, file);
  eq.deepEqual(db.ex.map((e) => e.id), ['a', 'q']);
  eq.deepEqual(db.sets.map((s) => s.ex), ['a', 'a']);
  eq.deepEqual(db.weight.map((w) => w.kg), [78, 77]);
  eq.deepEqual(M.merge(db, file).db, db);
  eq.equal(local.sets.length, 1);
});
