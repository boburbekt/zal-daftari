import { defineConfig } from '@playwright/test';
const phone = (name, width, height) => ({ name, use: { viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } });
export default defineConfig({
  testDir: './tests', testMatch: /.*\.spec\.mjs/, fullyParallel: true, workers: 3, timeout: 20e3,
  projects: [phone('telefon-320', 320, 640), phone('telefon-390', 390, 844)],
});
