// icon.svg dan PNG ikonlar: npm run icons
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const svg = await fs.readFile('icons/icon.svg', 'utf8');
const b = await chromium.launch(), p = await b.newPage();
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await p.screenshot({ path: `icons/${name}.png` });
}
await b.close();
