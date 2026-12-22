// Only run against a local, disposable dev database. Never submit test scores to a public server.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { lockCode } from '../lib/daily-games.ts';
import { utcDay } from '../lib/signal.ts';
import { mkdir } from 'node:fs/promises';
const base = process.env.BASE_URL ?? 'http://localhost:3196';
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const health = await (await fetch(base + '/api/arcade?game=signal')).json();
assert(health.local && health.configured);
const browser = await chromium.launch({ channel: 'chrome' });
const dir = process.env.AUDIT_DIR ?? 'artifacts/arcade';
await mkdir(dir, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 950 },
  });
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 850 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  await mobile.addInitScript(() =>
    localStorage.setItem('stemtrack-theme', 'light'),
  );
  await page.goto(base + '/games', { waitUntil: 'networkidle' });
  await page.locator('.game-signal').click();
  const dialog = page.locator('dialog[open]');
  await dialog.getByText('Start timed round').click();
  await dialog.locator('.arc-keys').waitFor();
  const correct = lockCode(utcDay());
  await page.keyboard.type(correct.slice(1) + correct[0], { delay: 80 });
  await page.keyboard.press('Enter');
  await dialog.locator('.misplaced').first().waitFor();
  await page.waitForTimeout(1100);
  await page.keyboard.type(correct, { delay: 80 });
  await page.keyboard.press('Enter');
  await dialog.locator('.rank-form').waitFor({ timeout: 7000 });
  const name = 'AlpineTest';
  const existing = (
    await (await fetch(base + '/api/arcade?game=signal')).json()
  ).rows;
  assert.deepEqual(health.rows, existing);
  await dialog.getByPlaceholder('Nickname').fill('sh1t');
  await dialog.getByText('Post score').click();
  await dialog.getByText(/another nickname/).waitFor();
  await dialog.getByPlaceholder('Nickname').fill(name);
  await dialog.getByText('Post score').click();
  await dialog.getByText(/Score posted/).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.rankings').getByText(name).waitFor();
  await page.screenshot({ path: dir + '/desktop.png' });
  await mobile.goto(base + '/my-track', { waitUntil: 'networkidle' });
  const board = mobile.locator('.rankings');
  await board.getByRole('button', { name: 'Signal Lock' }).tap();
  await board.getByText(name).waitFor();
  await board.locator('select').selectOption('today');
  await board.getByText(name).waitFor();
  assert.equal(
    await mobile.locator('.rankings li').filter({ hasText: name }).count(),
    1,
  );
  await board.scrollIntoViewIfNeeded();
  await mobile.screenshot({ path: dir + '/mobile.png' });
  console.log(
    'Real local D1, timed game, nickname rejection, private until posted, all-time and today, My Track in a second context passed',
  );
} finally {
  await browser.close();
}
