// Uses only public pages and ephemeral browser storage, including when pointed at production.
import { filterOpportunities, emptyOpportunityFilters } from '../lib/filters.ts';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://localhost:3214';
const out = process.env.AUDIT_DIR ?? 'artifacts/wayfinding';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const open = async (path) => {
    const res = await page.goto(base + path, {
      waitUntil: 'networkidle',
      timeout: 35000,
    });
    assert(res.ok(), path);
  };
  const shot = (name) => page.screenshot({ path: out + '/' + name + '.png' });
  const fits = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page.url(),
    );
  const payload = page.waitForResponse(r => new URL(r.url()).pathname === '/api/catalogue');
  await open('/');
  const active = filterOpportunities(await (await payload).json(), emptyOpportunityFilters);
  const checked = active.filter(r => r.sourceAvailability !== 'warning');
  const checkedEmployers = new Set(checked.map(r => r.companyName)).size;
  const total = Number(await page.locator('.feed h2 span').textContent());
  const employers = Number(await page.locator('.sky p b').last().textContent());
  const names = () => page.locator('.feed-sub strong').allInnerTexts();
  const mix = await names();
  assert.equal(active.length, total);
  assert.equal(new Set(active.map(r => r.companyName)).size, employers);
  const assertMix = names => {
    const slots = Math.min(names.length, checked.length);
    const prefix = names.slice(0, slots);
    const expected = Math.min(slots, checkedEmployers);
    assert.equal(new Set(prefix.slice(0, expected)).size, expected);
    assert(prefix.every(name => checked.some(row => row.companyName === name)));
  };
  assert.equal(mix.length, Math.min(7, total));
  assertMix(mix);
  await fits();
  const bar = page.locator('.site-header');
  const trigger = bar.locator('a.btn');
  const trail = bar.locator('.map-climb');
  const nav = bar.locator('nav');
  const link = nav.locator('a[href="/opportunities"]');
  assert.equal(await nav.locator('[aria-current]').innerText(), 'Discover');
  await shot('discover');
  await link.hover();
  await page.waitForFunction(
    () =>
      getComputedStyle(
        document.querySelector('nav [href="/opportunities"] .rail-arrow'),
      ).opacity === '1',
  );
  await link.focus();
  await page.keyboard.press('Tab');
  assert(
    await nav
      .locator('[href="/my-track"]')
      .evaluate((e) => e.matches(':focus-visible')),
  );
  await page.mouse.move(3, 3);
  await trigger.focus();
  await page.waitForFunction(
    () => document.querySelector('.map-climb').getAnimations().length > 0,
  );
  await trail.evaluate((e) =>
    Promise.all(e.getAnimations().map((a) => a.finished)),
  );
  assert.equal(
    await trail.evaluate((e) =>
      parseFloat(getComputedStyle(e).strokeDashoffset),
    ),
    0,
  );
  await shot('trail');
  await page.locator('.feed-tabs').getByText('Latest').click();
  const recent = await names();
  await page.locator('.feed-tabs').getByText('Employer mix').click();
  assert.deepEqual(await names(), mix);
  const save = page.locator('.feed-row .save-button').first();
  await save.click();
  await nav.locator('.rail-count').waitFor();
  assert.match(await nav.locator('.rail-count').innerText(), /^1/);
  await bar.locator('.theme-toggle').click();
  await page.setViewportSize({ width: 1130, height: 720 });
  await fits();
  await page
    .locator('.sky .omni button')
    .evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
  await shot('light');
  await page.locator('.feed-more').click();
  await page.waitForURL(/opportunities\?sort=mix/);
  const sort = page.getByLabel('Sort opportunities');
  await page.waitForLoadState('networkidle');
  assert.equal(await sort.inputValue(), 'mix');
  const first = await page.locator('.catalogue-row__employer').allInnerTexts();
  assert.equal(first.length, Math.min(30, total));
  assertMix(first);
  assert.deepEqual(first.slice(0, mix.length), mix);
  await nav.locator('.rail-count').waitFor();
  assert.equal(await link.getAttribute('aria-current'), 'page');
  await shot('tracker-mix');
  await sort.selectOption('recent');
  await page.waitForURL((url) => !url.searchParams.has('sort'));
  assert.deepEqual(
    (await page.locator('.catalogue-row__employer').allInnerTexts()).slice(
      0,
      recent.length,
    ),
    recent,
  );
  await sort.selectOption('mix');
  await page.waitForURL(/sort=mix/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.focus();
  assert.equal(await trail.evaluate((e) => e.getAnimations().length), 0);
  console.log({
    total,
    employers,
    mixedFrontPage: new Set(first).size,
    latestSeven: new Set(recent).size,
    mixedSeven: new Set(mix).size,
  });
  await open('/');
  for (const width of [1280, 1051, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await fits();
    if (width === 390) {
      await shot('mobile');
      const button = bar.getByLabel('Open navigation');
      await button.click();
      await page.locator('.mobile-nav .rail-count').waitFor();
      await page.locator('.mobile-nav .trail-map').waitFor();
      await shot('menu');
      await page.keyboard.press('Escape');
      await page.locator('.mobile-nav').waitFor({ state: 'hidden' });
      assert(await button.evaluate((e) => document.activeElement === e));
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await open('/');
  const listing = page.locator('.feed-summary button').first();
  await listing.focus();
  await page.keyboard.press('Enter');
  const peek = page.getByRole('dialog');
  const closePreview = peek.getByRole('button', { name: 'Close preview' });
  await closePreview.waitFor();
  assert.equal(await peek.getAttribute('aria-labelledby'), await peek.locator('h2').getAttribute('id'));
  assert(await closePreview.evaluate((e) => e === document.activeElement && e.matches(':focus-visible')));
  await page.keyboard.press('Escape');
  await peek.waitFor({ state: 'hidden' });
  assert(await listing.evaluate((e) => e === document.activeElement));

  await open('/games');
  for (const name of [/Circuit/, /Sum Sprint/, /Signal Lock/]) {
    const launch = page.locator('.game-rack').getByRole('button', { name });
    await launch.focus();
    await page.keyboard.press('Enter');
    const game = page.getByRole('dialog', { name });
    const closeGame = game.getByRole('button', { name: 'Close game' });
    await closeGame.waitFor();
    assert(await closeGame.evaluate((e) => e === document.activeElement && e.matches(':focus-visible')));
    await game.getByRole('button', { name: 'Play a practice round' }).press('Enter');
    assert(await game.getByRole('heading', { name }).evaluate((e) => e === document.activeElement));
    await page.keyboard.press('Tab');
    assert(await game.evaluate((e) => e.contains(document.activeElement)));
    assert(await page.evaluate(() => document.activeElement.matches(':focus-visible')));
    await page.keyboard.press('Escape');
    await page.locator('.puzzle-content').waitFor({ state: 'detached' });
    assert(await launch.evaluate((e) => e === document.activeElement));
  }
  console.log('Role preview and all Arcade practice dialogs retain keyboard focus and restore it after Escape');

  await page.setViewportSize({ width: 768, height: 900 });
  await open('/insights/test-a-stem-career-direction-before-committing');
  await page.evaluate(() => document.fonts.ready);
  await fits();
  console.log('Insight article fits a 768px viewport');
  assert.deepEqual(errors, []);
  console.log(
    'Sidebar motion, focus, saves, compact layouts, themes, reduced motion and employer mix passed',
  );
} finally {
  await browser.close();
}
