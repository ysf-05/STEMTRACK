import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { lockCode } from '../lib/daily-games.ts';
import { utcDay } from '../lib/signal.ts';
const base = process.env.BASE_URL ?? 'http://localhost:3412';
const dir = process.env.AUDIT_DIR ?? 'artifacts/student-lab';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: width === 390 ? 'reduce' : 'no-preference',
      hasTouch: width === 390,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(12000);
    const go = async (path) => {
      await page.goto(base + path, { waitUntil: 'networkidle' });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    const shot = async (name) =>
      page.screenshot({ path: dir + '/' + name + '-' + width + '.png' });
    await go('/');
    if (width === 390) await page.getByLabel('Switch to light theme').click();
    const launch = page.locator('.game-signal');
    assert((await launch.boundingBox()).height >= 70);
    await page.waitForTimeout(1000);
    await shot('discover');
    if (width === 390) await launch.tap();
    else await launch.press('Enter');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await dialog.getByText('Start timed round').click();
    const answer = lockCode(utcDay());
    const guess = async (code) => {
      if (width === 390) {
        for (const char of code)
          await dialog.getByRole('button', { name: char, exact: true }).tap();
        await dialog.getByText('Check code').tap();
      } else {
        await page.keyboard.type(code, { delay: 65 });
        await page.keyboard.press('Enter');
      }
    };
    await dialog.locator('.arc-keys').waitFor();
    await guess(answer.slice(1) + answer[0]);
    await dialog.locator('.misplaced').first().waitFor();
    await shot('signal');
    await page.waitForFunction(
      () => document.querySelector('[role=timer]').textContent !== '0:00',
    );
    await guess(answer);
    await dialog.locator('.win').waitFor();
    await dialog.getByText('Play a practice round').click();
    await dialog.locator('.draft').waitFor();
    assert.equal(await dialog.locator('.attempts .code-row').count(), 0);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await go('/');
    await launch.getByText(/Solved today/).waitFor();
    await go('/opportunities');
    const group = page.locator('.role-lens button').first();
    await group.click();
    const count = Number(await group.locator('strong').innerText());
    assert.equal(
      parseInt(await page.locator('.catalogue-count-change').innerText()),
      count,
    );
    await page
      .getByRole('button', { name: 'Save search', exact: true })
      .click();
    await page.getByText('Search saved').waitFor();
    await shot('tracker');
    await page.locator('.watch-search a').click();
    await page.locator('.search-watch').waitFor();
    assert.equal(await page.locator('.search-watch details').count(), 0);
    // Simulate a previous visit before the current matching IDs were present.
    await page.evaluate(() => {
      const key = 'stemtrack:searches:v1';
      const [entry] = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify([{ ...entry, seen: [] }]));
    });
    await go('/my-track');
    await page.locator('.search-watch summary').click();
    assert.equal(await page.locator('.search-watch details a').count(), count);
    await page.getByText('Mark as seen').click();
    await go('/my-track');
    assert.equal(await page.locator('.search-watch details').count(), 0);
    await page.getByLabel(/^Remove search /).click();
    await go('/my-track');
    assert.equal(await page.locator('.search-watch').count(), 0);
    assert.deepEqual(errors, []);
    console.log('passed', width);
    await page.close();
  }
} finally {
  await browser.close();
}
