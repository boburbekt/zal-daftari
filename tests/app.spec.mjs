import { test as base, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { serve } from './server.mjs';
const test = base.extend({
  site: async ({}, use) => { const s = await serve(); await use(s); await s.close().catch(() => {}); },
  app: async ({ page, site }, use) => {
    const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(site.url); await use(page);
    expect(errors.filter((e) => !/ERR_CONNECTION|Failed to fetch|script resource/.test(e))).toEqual([]);
  },
});
const KEY = 'zal-daftari-v1';
const dayAgo = (n) => { const d = new Date(Date.now() - 4 * 3600e3); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const seed = async (page) => {
  const sets = [[21, 50, 10], [21, 50, 8], [6, 60, 10], [6, 60, 8]].map(([n, kg, reps], i) => ({ id: `s${i}`, ex: 'a', day: dayAgo(n), kg, reps }));
  const db = { v: 1, ex: [{ id: 'a', name: 'Jim lyoja', cat: 'jim' }, { id: 'b', name: 'Turnik', cat: 'turnik' }], sets: [...sets, { id: 't', ex: 'b', day: dayAgo(2), kg: 0, reps: 12 }], weight: [{ day: dayAgo(9), kg: 78 }] };
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(db)]); await page.reload();
};
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const tab = (page, name) => page.locator('#nav').getByRole('button', { name }).click();
const png = (page) => page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; c.getContext('2d').fillRect(0, 0, 900, 700); return c.toDataURL('image/png').split(',')[1]; }).then((b) => ({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(b, 'base64') }));

test('patxot yozish, farq, rekord, qayta ochish', async ({ app }) => {
  await seed(app);
  await expect(app.locator('.ex b')).toHaveText(['Turnik', 'Jim lyoja']);
  await app.getByRole('button', { name: /Jim lyoja/ }).click();
  await expect(app.locator('#kg')).toHaveValue('60');
  await app.locator('#save').click();
  await expect(app.locator('.row .up').first()).toHaveText('teng');
  await app.locator('[data-step=kg][data-by="2.5"]').click();
  await app.locator('#reps').fill('9'); await app.locator('#save').click();
  await expect(app.locator('.row .up').nth(1)).toHaveText('+2.5 kg');
  await expect(app.locator('#toast')).toHaveText('Yangi rekord: 62.5 kg × 9');
  await app.reload();
  await expect(app.locator('.row[data-set]')).toHaveCount(2);
  await app.locator('[data-view=grow]').click();
  await expect(app.locator('.facts')).toContainText('+12.5 kg');
});
test('patxotni tuzatish, o\'chirish va eski kun', async ({ app }) => {
  await seed(app);
  await app.getByRole('button', { name: /Jim lyoja/ }).click();
  await app.locator('[data-view=grow]').click();
  await app.locator(`[data-day="${dayAgo(6)}"]`).click();
  await expect(app.locator('.note')).toContainText('tuzatyapsiz');
  await app.locator('[data-set=s2]').click();
  await app.locator('#kg').fill('57,5'); await app.locator('#fix').click();
  expect((await saved(app)).sets.find((s) => s.id === 's2').kg).toBe(57.5);
  await app.locator('[data-set=s3]').click(); await app.locator('#drop').click();
  expect((await saved(app)).sets.map((s) => s.id)).toEqual(['s0', 's1', 's2', 't']);
  await app.goBack(); await app.goBack();
  await expect(app.locator('h1')).toHaveText('Mashqlar');
});
test('nomini bilmagan mashq: rasm, qidiruv, surat, nomlash', async ({ app }) => {
  await app.getByRole('button', { name: '+ Mashq' }).click();
  await app.locator('[data-part="1"]').click(); await app.locator('[data-cat=tepadan]').click();
  await expect(app.locator('h1')).toHaveText('Tepadan tortish (blok)');
  await app.locator('#save').click();
  await app.locator('#edit').click(); await app.locator('#newname').fill('<b>Orqa</b>'); await app.locator('#rename button').click();
  await expect(app.locator('h1')).toHaveText('<b>Orqa</b>');
  await expect(app.locator('.row[data-set]')).toHaveCount(1);
  await app.locator('#back').click(); await expect(app.locator('h1')).toHaveText('Mashqlar');
  await app.getByRole('button', { name: '+ Mashq' }).click();
  await app.locator('#find').fill('kokrakdan'); await expect(app.locator('#cat button')).toHaveCount(1);
  await app.locator('#new button').click(); await expect(app.locator('#toast')).toContainText('Surat oling');
  await app.locator('#photo').setInputFiles(await png(app)); await expect(app.locator('.shot')).toBeVisible();
  await app.locator('#new button').click(); await expect(app.locator('h1')).toHaveText('Nomsiz trenajyor');
  await app.reload(); await expect(app.locator('.head img')).toBeVisible();
});
test('vazn: yozish, yangilash, o\'chirish', async ({ app }) => {
  await seed(app); await tab(app, 'Vaznim');
  await app.locator('#body').fill('77,4'); await app.locator('#weigh').click();
  await expect(app.locator('.facts')).toContainText('−0.6 kg');
  await app.locator('[data-step=body][data-by="0.1"]').click(); await app.locator('#weigh').click();
  expect((await saved(app)).weight.map((w) => w.kg)).toEqual([78, 77.5]);
  await app.locator(`[data-wday="${dayAgo(9)}"]`).click(); await app.locator('#unweigh').click();
  expect((await saved(app)).weight).toHaveLength(1);
});
test('zaxira: olish, o\'chirish, tiklash', async ({ app }) => {
  await app.evaluate(() => { navigator.canShare = () => false; });
  await seed(app); await app.evaluate(() => { navigator.canShare = () => false; });
  await app.getByRole('button', { name: /Turnik/ }).click(); await app.locator('#edit').click();
  await app.locator('#rephoto').setInputFiles(await png(app)); await expect(app.locator('.head img')).toBeVisible();
  await tab(app, 'Zaxira');
  const [dl] = await Promise.all([app.waitForEvent('download'), app.locator('#export').click()]);
  const file = await dl.path(), before = await saved(app);
  expect(Object.keys(JSON.parse(await fs.readFile(file, 'utf8')).photos)).toEqual(['b']);
  await tab(app, 'Mashqlar'); await app.getByRole('button', { name: /Turnik/ }).click(); await app.locator('#edit').click();
  await app.locator('#remove').click(); await app.locator('#ask-no').click(); await expect(app.locator('h1')).toHaveText('Turnik');
  await app.locator('#remove').click(); await app.locator('#ask-yes').click(); await expect(app.locator('.ex')).toHaveCount(1);
  await tab(app, 'Zaxira');
  await app.locator('#import').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(app.locator('#toast')).toContainText('zaxirasi emas');
  await app.locator('#import').setInputFiles({ name: 'z.json', mimeType: 'application/json', buffer: await fs.readFile(file) });
  await app.locator('#ask-yes').click(); await expect(app.locator('#toast')).toContainText('qo‘shildi');
  const after = await saved(app); expect(after.sets).toHaveLength(before.sets.length); expect(after.ex).toHaveLength(2);
  await tab(app, 'Mashqlar'); await expect(app.locator('.ex img')).toHaveCount(1);
});
test('server yo\'q: ilova ochiladi, yozadi, saqlaydi', async ({ app, site, context }) => {
  await tab(app, 'Zaxira'); await expect(app.locator('#offline')).toContainText('Tayyor.');
  await site.close(); await context.setOffline(true); await app.close();
  const p = await context.newPage(); await p.goto(site.url);
  await p.getByRole('button', { name: '+ Mashq' }).click(); await p.locator('[data-cat=jim]').click(); await p.locator('#save').click();
  await p.reload(); await expect(p.locator('.row[data-set]')).toHaveCount(1);
});
test('boshqa ilovaning nusxasiga tegmaydi, o\'chirilgan nusxani tiklaydi', async ({ page, site, context }) => {
  await page.goto(site.url + 'manifest.webmanifest'); await page.evaluate(() => caches.open('royxat-v4'));
  await page.goto(site.url); await tab(page, 'Zaxira'); await expect(page.locator('#offline')).toContainText('Tayyor.');
  expect(await page.evaluate(() => caches.keys())).toContain('royxat-v4');
  await page.evaluate(() => caches.delete('zal-daftari-1')); await page.reload(); await expect(page.locator('#offline')).toContainText('Tayyor.');
  await context.setOffline(true); await site.close(); await page.reload(); await expect(page.locator('h1')).toHaveText('Zaxira');
});
test('buzilgan yozuv yo\'qolmaydi, joy tugasa aytadi', async ({ app }) => {
  await app.evaluate((k) => localStorage.setItem(k, '{buzuq'), KEY); await app.reload();
  await expect(app.locator('h1')).toHaveText('Mashqlar');
  expect(await app.evaluate(() => Object.entries(localStorage).some(([k, v]) => k.includes('buzuq') && v === '{buzuq'))).toBe(true);
  await app.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('quota'); }; });
  await app.getByRole('button', { name: '+ Mashq' }).click(); await app.locator('[data-cat=jim]').click();
  await expect(app.locator('#toast')).toContainText('Saqlanmadi');
});
test('ko\'rinish: yon tomonga chiqmaydi', async ({ app }, info) => {
  await seed(app);
  const check = async (name) => {
    expect(await app.evaluate(() => [document.documentElement, document.querySelector('#app')].every((e) => e.scrollWidth <= e.clientWidth)), name).toBe(true);
    await app.screenshot({ path: `test-results/${info.project.name}-${name}.png` });
  };
  await check('royxat'); await app.getByRole('button', { name: /Jim lyoja/ }).click(); await app.locator('#save').click(); await check('mashq');
  await app.locator('[data-view=grow]').click(); await check('osish');
  for (const [n, k] of [['Tarix', 'tarix'], ['Vaznim', 'vazn'], ['Zaxira', 'zaxira']]) { await tab(app, n); await check(k); }
  await tab(app, 'Mashqlar'); await app.getByRole('button', { name: '+ Mashq' }).click(); await check('qoshish');
  await app.emulateMedia({ colorScheme: 'dark' }); await check('tun');
});
