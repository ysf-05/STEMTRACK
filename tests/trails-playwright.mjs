// Run against the built preview. A saved public snapshot makes this network-free.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const url = process.env.BASE_URL ?? 'http://127.0.0.1:3214';
const out = process.env.AUDIT_DIR ?? 'artifacts/trails';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(45000);
    if (
      process.env.CATALOGUE_FILE &&
      ['localhost', '127.0.0.1'].includes(new URL(url).hostname)
    ) {
      await page.route('**/api/catalogue', (r) =>
        r.fulfill({
          contentType: 'application/json',
          path: process.env.CATALOGUE_FILE,
        }),
      );
      await page.route('**/api/catalogue-health', (r) =>
        r.fulfill({ contentType: 'application/json', body: 'null' }),
      );
    }
    const el = (s) => page.locator(s);
    const shot = async (name) => {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + ' width',
      );
      await page.screenshot({ path: out + '/' + name + '-' + width + '.png' });
    };
    const go = async (path) => {
      assert(
        (
          await page.goto(url + path, {
            waitUntil: 'domcontentloaded',
            timeout: 90000,
          })
        ).ok(),
        path,
      );
    };
    await go('/personalise');
    await el('.ascent[data-step="0"]').waitFor();
    await page.waitForFunction(
      () =>
        document.querySelector('.progress-ascent [data-leg]')?.style
          .strokeDashoffset === '1',
    );
    const marker = () =>
      el('.header-actions .trail-map [data-marker]')
        .first()
        .getAttribute('transform');
    const start = width === 1440 ? await marker() : null;
    await page.waitForLoadState('networkidle');
    await shot('start');
    for (let step = 1; step < 5; step++) {
      if (step === 1)
        await page
          .getByRole('button', { name: 'Undergraduate', exact: true })
          .click();
      if (step === 2)
        await page
          .getByRole('button', { name: 'Chemistry', exact: true })
          .click();
      await el('.finder-actions .btn').click();
      await el('.ascent[data-step="' + step + '"]').waitFor();
      await page.waitForFunction(
        (i) =>
          document.querySelectorAll('.progress-ascent [data-leg]')[i - 1]?.style
            .strokeDashoffset === '0',
        step,
      );
      await page.evaluate(() =>
        Promise.all(
          document
            .querySelector('.progress-ascent')
            .getAnimations()
            .map((a) => a.finished),
        ),
      );
      const pin = await el('.progress-ascent [data-marker]').boundingBox();
      assert(
        pin && pin.x > 0 && pin.x + pin.width <= width && pin.y >= 0,
        'marker step ' + step + ' ' + JSON.stringify(pin),
      );
      if (step === 2 || step === 4) await shot('stop' + step);
    }
    if (start) assert.notEqual(start, await marker());
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await el('.path-steps button').first().click();
    await page.waitForFunction(
      () =>
        document.querySelector('.progress-ascent [data-leg]')?.style
          .strokeDashoffset === '1',
    );
    assert.equal(
      await el('.progress-ascent').evaluate((e) => e.getAnimations().length),
      0,
    );
    console.log('Trail, rail and reduced motion passed', width);
    await page.evaluate(() => {
      const day = Math.floor(Date.now() / 86400000);
      localStorage.setItem(
        'stemtrack:sum:v1',
        JSON.stringify({ day: day - 1, streak: 2 }),
      );
    });
    await go('/games');
    await el('.week-dots.game-sum .played').first().waitFor();
    assert.equal(await el('.week-dots.game-sum .played').count(), 2);
    await el('.games-page .game-launch').first().waitFor();
    await shot('arcade');
    assert.equal(await el('.week-dots>span').count(), 21);
    for (const game of ['sum', 'relay', 'signal']) {
      await el('.games-page .game-launch.game-' + game).click();
      await el('.puzzle-dialog[open]').waitFor();
      await page.keyboard.press('Escape');
      await el('.puzzle-dialog[open]').waitFor({ state: 'hidden' });
    }
    await el('.theme-toggle:visible').first().click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === 'light',
    );
    assert.equal(
      await el('.games-hub .station-banner p').evaluate(
        (e) => getComputedStyle(e).textShadow,
      ),
      'none',
    );
    await shot('arcade-light');
    await go('/');
    await el('.feed-sub strong').first().waitFor();
    await shot('discover');
    const daily = el('.sky .intake-link');
    if (await daily.count()) {
      const expected = Number((await daily.textContent()).split(' ')[0]);
      await daily.click();
      await page.waitForURL(/added=7d/);
      await el('.recent-checks[aria-pressed=true]').first().waitFor();
      assert.equal(
        parseInt(await el('.catalogue-count-change').textContent()),
        expected,
      );
      await el('.recent-checks').first().click();
    } else await go('/opportunities');
    await el('.catalogue-row__employer').first().waitFor();
    const initial = parseInt(await el('.catalogue-count-change').textContent());
    await shot('tracker');
    if (width === 390)
      assert(
        await el('.role-lens').evaluate((e) => e.scrollWidth <= e.clientWidth),
        'clipped category on mobile',
      );
    await el('.recent-checks').last().click();
    await page.waitForURL(/verified=7d/);
    const verified = parseInt(
      await el('.catalogue-count-change').textContent(),
    );
    assert(verified <= initial);
    for (const path of ['companies', 'industries']) {
      await go('/' + path);
      const link = el('.intake-details a[href*="verified=7d"]').first();
      await link.waitFor();
      const expected = parseInt(await link.innerText());
      await shot(path);
      if (width === 390 && path === 'companies')
        assert(
          await el('.company-filter-selects').evaluate(
            (e) => e.scrollWidth <= e.clientWidth,
          ),
          'clipped company filters',
        );
      await link.click();
      await page.waitForURL(/verified=7d/);
      await el('.catalogue-row__employer').first().waitFor();
      assert.equal(
        parseInt(await el('.catalogue-count-change').textContent()),
        expected,
        path + ' listings',
      );
    }
    assert.deepEqual(errors, []);
    console.log({ width, initial, verified, errors });
    await page.close();
  }
} finally {
  await browser.close();
}
