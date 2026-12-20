import { expect, test, type Page } from '@playwright/test';

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const choose = (page: Page, name: string) => page.locator('label', { has: page.getByRole('radio', { name, exact: true }) }).click();
const verification = (page: Page) => page.getByRole('region', { name: 'Verification' });

test('enter a matrix and run every operation, each verified', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Factor a matrix, step by step' })).toBeVisible();

  const values = [
    ['4', '-2', '2'],
    ['-2', '10', '1/2'],
    ['2', '1/2', '6'],
  ];
  for (const [i, row] of values.entries())
    for (const [j, v] of row.entries()) {
      const cell = page.getByRole('textbox', { name: `Row ${i + 1}, column ${j + 1}` });
      await cell.fill(v);
    }
  await expect(page).toHaveURL(/m=4%2C-2%2C2%3B-2%2C10%2C1%2F2%3B2%2C1%2F2%2C6/);

  for (const op of ['LDU', 'LU / PLU', 'Cholesky', 'QR', 'Inverse']) {
    await choose(page, op);
    await expect(page.getByRole('radio', { name: op, exact: true })).toBeChecked();
    const checks = verification(page).getByRole('listitem');
    await expect(checks.first()).toBeVisible();
    await expect(checks.filter({ hasText: 'does not hold' })).toHaveCount(0);
    await expect(checks.filter({ hasText: 'holds exactly' }).first()).toBeVisible();
  }

  await choose(page, 'Determinant');
  await expect(page.getByRole('status')).toContainText('det A = 171');
  await choose(page, 'Rank');
  await expect(page.getByRole('status')).toContainText('rank A = 3');
  await choose(page, 'Solve Ax = b');
  await expect(page.getByRole('textbox', { name: 'b, row 1' })).toBeVisible();
  await expect(verification(page).getByText('holds exactly')).toBeVisible();

  await choose(page, 'Decimals');
  await expect(verification(page).getByText('holds to rounding error')).toBeVisible();
  await expect(verification(page).getByText(/Relative residual/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Solve Ax = b' })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Row 2, column 3' })).toHaveValue('1/2');
  expect(errors).toEqual([]);
});

test('a zero pivot triggers a row swap and PA = LU still holds', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Needs pivoting' }).click();
  await expect(page.getByRole('status')).toContainText('PA = LU with 1 row swap');
  await expect(page.getByText('Row swap').first()).toBeVisible();
  await expect(verification(page).getByText('holds exactly')).toBeVisible();

  await page.getByRole('button', { name: 'Paste text or CSV' }).click();
  await page.getByRole('textbox', { name: /One row per line/ }).fill('1 2\n2 1');
  await page.getByRole('button', { name: 'Use this matrix' }).click();
  await choose(page, 'Cholesky');
  await expect(page.getByRole('status')).toContainText(/not positive definite/i);
  expect(errors).toEqual([]);
});

const PAGES = [
  { path: '/learn', nav: 'Learn', heading: 'Learn: matrix decompositions' },
  { path: '/learn/lu', topic: 'LU, LDU and PLU', heading: 'LU, LDU and PLU' },
  { path: '/learn/cholesky', topic: 'Cholesky', heading: 'Cholesky' },
  { path: '/learn/qr', topic: 'QR and Gram–Schmidt', heading: 'QR and Gram–Schmidt' },
  { path: '/learn/stability', topic: 'Numerical stability', heading: 'Numerical stability' },
  { path: '/about', nav: 'About', heading: 'About' },
];

test('every page opens from the navigation without errors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  for (const p of PAGES) {
    const link = p.nav ? page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: p.nav }) : page.getByRole('navigation', { name: 'Learn topics' }).getByRole('link', { name: p.topic });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${p.path}$`));
    await expect(page.getByRole('heading', { level: 1, name: p.heading })).toBeVisible();
  }
  await page.goto('/learn/stability');
  await expect(page.getByRole('table').first()).toBeVisible();
  await page.getByRole('link', { name: 'Invert the 8×8 Hilbert matrix exactly' }).click();
  await expect(page.getByRole('radio', { name: 'Inverse' })).toBeChecked();
  await expect(verification(page).getByText('holds exactly')).toBeVisible();
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('pages fit a 360px screen without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of ['/', '/?m=1,2,3,4,5,6,7,8;1,1,1,1,1,1,1,1&op=rank', ...PAGES.map((p) => p.path)]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('dark mode toggle persists across a reload of the prerendered page', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/learn/qr');
  const html = page.locator('html');
  const wasDark = await html.evaluate((el) => el.classList.contains('dark'));
  await page.getByRole('button', { name: /Switch to (dark|light) mode/ }).click();
  await expect(html).toHaveClass(wasDark ? /^(?!.*dark)/ : /dark/);
  await page.reload();
  await expect(html).toHaveClass(wasDark ? /^(?!.*dark)/ : /dark/);
  await expect(page.getByRole('heading', { level: 1, name: 'QR and Gram–Schmidt' })).toBeVisible();
  expect(errors).toEqual([]);
});
