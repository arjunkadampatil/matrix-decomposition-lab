// Captures README screenshots from the running preview build (npm run preview).
import { chromium } from '@playwright/test';

const OUT = new URL('../../docs/screenshots/', import.meta.url);
const BASE = process.env.BASE_URL ?? 'http://localhost:4180';

const browser = await chromium.launch({ channel: 'chrome' });
async function shoot(name, { path, theme = 'light', width = 1440, height = 900, full = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1, colorScheme: theme });
  await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
  const page = await context.newPage();
  await page.goto(`${BASE}${path}`);
  await page.locator('h1').first().waitFor();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL(`${name}.png`, OUT).pathname.replace(/^\/([A-Z]:)/, '$1'), fullPage: full });
  await context.close();
}

await shoot('lab-ldu', { path: '/', full: true });
await shoot('lab-pivoting', { path: '/?m=0,2,1;1,1,1;2,1,0&op=lu' });
await shoot('lab-cholesky-dark', { path: '/?m=4,12,-16;12,37,-43;-16,-43,98&op=cholesky', theme: 'dark' });
await shoot('lab-qr', { path: '/?m=1,1,0;1,0,1;0,1,1;1,1,1&op=qr' });
await shoot('learn-stability', { path: '/learn/stability' });
await shoot('mobile-lab', { path: '/', width: 360, height: 780 });
await shoot('mobile-learn-dark', { path: '/learn/qr', width: 360, height: 780, theme: 'dark' });
await browser.close();
