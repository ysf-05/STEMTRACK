import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const root = process.env.AUDIT_DIR ?? 'artifacts/tracker-redesign';
await mkdir(root, { recursive: true });
const executablePath =
  process.env.PLAYWRIGHT_CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath });
const base = process.env.BASE_URL ?? 'http://localhost:8811';
const metrics = {};
try {
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const watchMotion = (page) =>
    page.addInitScript(() => {
      window.stemtrackMotion = { rows: [], animations: [], transitions: [] };
      const animate = Reflect.get(Element.prototype, 'animate');
      Element.prototype.animate = function (frames, timing) {
        if (this.classList.contains('catalogue-row')) {
          const box = this.getBoundingClientRect();
          window.stemtrackMotion.rows.push(
            box.bottom > 0 && box.top < innerHeight,
          );
        }
        return animate.call(this, frames, timing);
      };
      document.addEventListener('animationstart', (event) => {
        window.stemtrackMotion.animations.push(event.animationName);
      });
      document.addEventListener('transitionrun', (event) => {
        if (event.target.classList.contains('mobile-nav'))
          window.stemtrackMotion.transitions.push(event.propertyName);
        if (event.target.matches('.application-stage__progress i'))
          window.stemtrackMotion.transitions.push(
            'stage-' + event.propertyName,
          );
      });
    });
  desktop.setDefaultTimeout(15000);
  desktop.setDefaultNavigationTimeout(60_000);
  await watchMotion(desktop);
  const errors = [];
  desktop.on('pageerror', (e) => errors.push(e.message));
  const measure = async (p, selector) =>
    p.locator(selector).evaluateAll((nodes) => ({
      total: nodes.length,
      visible: nodes.filter((n) => {
        const b = n.getBoundingClientRect();
        return b.top >= 0 && b.bottom <= innerHeight;
      }).length,
      width: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
  if (process.env.BASELINE_TRACKER_URL)
    try {
      const before = await desktop.goto(process.env.BASELINE_TRACKER_URL, {
        waitUntil: 'domcontentloaded',
        timeout: 18000,
      });
      assert(before?.ok());
      await desktop
        .locator('.opportunity-card')
        .first()
        .waitFor({ timeout: 5000 });
      await desktop.screenshot({ path: root + '/tracker-before.png' });
      metrics.before = await measure(desktop, '.opportunity-card');
    } catch (e) {
      metrics.beforeError = e.message;
    }
  await desktop.goto(base + '/opportunities', { waitUntil: 'networkidle' });
  const rows = desktop.locator('.catalogue-row');
  await rows.first().waitFor();
  const unclassifiedMarker = () =>
    rows.first().evaluate((row) => {
      const unclassifiedRow = document.createElement('article');
      unclassifiedRow.className = 'catalogue-row';
      row.after(unclassifiedRow);
      const marker = getComputedStyle(unclassifiedRow, '::before');
      const color = marker.content === 'none' ? null : marker.backgroundColor;
      unclassifiedRow.remove();
      return color;
    });
  assert.equal(await unclassifiedMarker(), 'rgb(168, 184, 174)');
  assert.equal(await desktop.locator('.catalogue-monogram').count(), 0);
  const monitor = desktop.locator('.catalogue-monitor');
  assert.equal(
    await monitor.getAttribute('data-monitor'),
    process.env.AUDIT_MONITOR_STATE ?? 'unconfigured',
  );
  await monitor.locator('summary').click();
  assert(
    await monitor
      .getByText('Latest listing verification', { exact: false })
      .isVisible(),
  );
  await monitor.locator('summary').click();
  assert.equal(
    await desktop
      .getByRole('link', { name: 'Tracker', exact: true })
      .first()
      .getAttribute('aria-current'),
    'page',
  );
  metrics.desktop = await measure(desktop, '.catalogue-row');
  assert(
    metrics.desktop.visible >= 6 && metrics.desktop.visible <= 9,
    JSON.stringify(metrics.desktop),
  );
  await desktop.screenshot({ path: root + '/tracker-desktop-dark.png' });
  assert.equal(
    await desktop.locator('html').getAttribute('data-theme'),
    'dark',
  );
  await desktop.getByRole('button', { name: 'Switch to light theme' }).click();
  await desktop.reload({ waitUntil: 'networkidle' });
  assert.equal(
    await desktop.locator('html').getAttribute('data-theme'),
    'light',
  );
  await desktop.screenshot({ path: root + '/tracker-desktop-light.png' });
  assert.equal(await unclassifiedMarker(), 'rgb(100, 126, 116)');
  await desktop.getByRole('button', { name: 'Switch to dark theme' }).click();
  const first = rows.first();
  const title = await first.locator('.catalogue-row__target').textContent();
  const direct = first.getByRole('link', { name: /apply for/i });
  assert.match(await direct.getAttribute('href'), /^https:\/\//);
  assert.equal(await direct.getAttribute('target'), '_blank');
  await first.getByRole('button', { name: /^Save / }).click();
  await desktop.goto(base + '/my-track', { waitUntil: 'networkidle' });
  const stage = desktop.getByLabel('Application stage for ' + title);
  await stage.selectOption('Applied');
  await desktop.waitForFunction(() =>
    window.stemtrackMotion.transitions.includes('stage-transform'),
  );
  const progress = desktop.locator(
    '.application-stage__progress [data-reached="true"]',
  );
  assert.equal(await progress.count(), 2);
  assert(
    await desktop
      .locator('.application-stage__feedback')
      .getByText(/Stage saved/)
      .first()
      .isVisible(),
  );
  await desktop.screenshot({ path: root + '/my-track-progress.png' });
  await desktop.reload({ waitUntil: 'networkidle' });
  assert.equal(await stage.inputValue(), 'Applied');
  await desktop.screenshot({ path: root + '/my-track-desktop.png' });
  await stage.focus();
  await stage.press('c');
  assert.equal(await stage.inputValue(), 'Closed');
  assert.equal(
    await desktop.locator('.application-stage[data-stage="closed"]').count(),
    1,
  );
  assert.equal(await progress.count(), 0);
  await desktop.reload({ waitUntil: 'networkidle' });
  assert.equal(await stage.inputValue(), 'Closed');
  const link = await desktop
    .getByRole('link', { name: title, exact: true })
    .getAttribute('href');
  await desktop.goto(base + link, { waitUntil: 'networkidle' });
  assert(
    await desktop
      .getByRole('heading', { name: title, exact: true,level:1 })
      .isVisible(),
  );
  await desktop.goto(base + '/tracker?location=GB', {
    waitUntil: 'networkidle',
  });
  assert.match(desktop.url(), /\/opportunities\?location=GB/);
  await desktop.getByRole('button', { name: /^Filters/ }).click();
  const dialog = desktop.getByRole('dialog');
  assert(await dialog.isVisible());
  // The historical seed has no UK technology roles. Exercise the same
  // animation and category assertions against an available UK category.
  const category = (await rows.evaluateAll((items) =>
    items.some((row) => row.dataset.roleCategory === 'technology'),
  ))
    ? 'technology'
    : 'engineering';
  await dialog.getByLabel('Role category').selectOption(category);
  const filteredMotion = await desktop.evaluate(
    () => window.stemtrackMotion.rows,
  );
  assert(filteredMotion.length > 0 && filteredMotion.every(Boolean));
  assert.equal(new URL(desktop.url()).searchParams.get('category'), category);
  await desktop.keyboard.press('Escape');
  assert.equal(await dialog.isVisible(), false);
  assert(
    await desktop
      .getByRole('button', {
        name:
          category === 'technology'
            ? 'Technology & AI'
            : 'Engineering & manufacturing',
        exact: true,
      })
      .isVisible(),
  );
  const categories = await rows.evaluateAll((items) =>
    items.map((item) => item.dataset.roleCategory),
  );
  assert(
    categories.length > 0 && categories.every((value) => value === category),
  );
  await desktop.getByRole('button', { name: 'Clear all', exact: true }).click();
  await desktop.getByLabel('Search opportunities').fill('qzx no vacancies');
  const count = desktop.locator('.catalogue-count-change');
  assert.equal(
    await count.evaluate((element) => getComputedStyle(element).animationName),
    'tracker-count-in',
  );
  assert.equal((await count.textContent()).trim(), '0 opportunities');
  await desktop
    .getByRole('heading', { name: 'No matching opportunities' })
    .waitFor();
  assert.match(desktop.url(), /q=/);
  await desktop
    .getByRole('button', { name: 'Clear filters', exact: true })
    .click();
  await desktop.evaluate(() => {
    window.stemtrackMotion.rows.length = 0;
  });
  await desktop.getByLabel('Sort opportunities').selectOption('deadline');
  const sortedMotion = await desktop.evaluate(
    () => window.stemtrackMotion.rows,
  );
  assert(sortedMotion.length > 0 && sortedMotion.every(Boolean));
  assert.match(desktop.url(), /sort=deadline/);
  await desktop.goto(base + '/careers?field=Chemistry', {
    waitUntil: 'networkidle',
  });
  assert.match(desktop.url(), /\/industries\?field=Chemistry$/);
  assert.equal(
    await desktop.getByLabel('Subject', { exact: true }).inputValue(),
    'Chemistry',
  );
  await desktop.getByRole('button', { name: 'Clear filters' }).click();
  assert.equal(
    await desktop.getByLabel('Subject', { exact: true }).inputValue(),
    '',
  );
  await desktop.goto(base + '/industries/consulting', {
    waitUntil: 'networkidle',
  });
  await desktop
    .getByText('Intellectual Property Analyst', { exact: true })
    .first()
    .waitFor();
  await desktop.goto(base + '/', { waitUntil: 'networkidle' });
  await desktop.locator('.feed .feed-row').first().waitFor();
  await desktop.waitForFunction(() =>
    window.stemtrackMotion.animations.includes('ridge-entry'),
  );
  const scene = desktop.locator('.landscape');
  await scene.evaluate((el) =>
    Promise.all(el.getAnimations().map((a) => a.finished)),
  );
  assert.match(
    await scene.evaluate((el) => getComputedStyle(el).backgroundImage),
    /ridge.webp/,
  );
  const primaryAction = desktop.locator('.header-actions .btn');
  await primaryAction.hover();
  await desktop.mouse.down();
  await desktop.waitForFunction(() => {
    const button = document.querySelector('.header-actions .btn');
    const transform = getComputedStyle(button).transform;
    return transform !== 'none' && new DOMMatrixReadOnly(transform).a < 1;
  });
  await desktop.mouse.move(0, 0);
  await desktop.mouse.up();
  await desktop.keyboard.press('Tab');
  const game = desktop.locator('.game-relay');
  await game.focus();
  await game.press('Enter');
  await desktop.locator('.puzzle-dialog[open]').waitFor();
  await desktop.keyboard.press('Escape');
  await desktop.locator('.puzzle-dialog').waitFor({ state: 'hidden' });
  assert(await game.evaluate((element) => element === document.activeElement));
  await desktop.screenshot({ path: root + '/discover-desktop.png' });
  await desktop.goto(base + '/personalise', { waitUntil: 'networkidle' });
  await desktop
    .locator('.choices legend')
    .filter({ hasText: 'Study stage' })
    .waitFor();
  assert(
    await desktop
      .getByRole('button', { name: 'Undergraduate', exact: true })
      .isVisible(),
  );
  assert.equal(
    await desktop.getByRole('button', { name: /School|Sixth Form/ }).count(),
    0,
  );
  await desktop
    .getByRole('button', { name: 'Undergraduate', exact: true })
    .click();
  await desktop.getByRole('heading', { name: 'Year of study' }).waitFor();
  await desktop.getByRole('button', { name: 'Continue', exact: true }).click();
  await desktop
    .getByRole('button', { name: 'Engineering', exact: true })
    .click();
  await desktop.locator('.quick-match').click();
  await desktop.locator('.finder-paths a').first().waitFor();
  for (const [key, width] of [
    ['tablet', 820],
    ['mobile', 390],
    ['mobile-reduced', 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      isMobile: key.startsWith('mobile'),
      hasTouch: key.startsWith('mobile'),
      reducedMotion: key.endsWith('reduced') ? 'reduce' : 'no-preference',
    });
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(60_000);
    await watchMotion(page);
    await page.goto(base + '/opportunities', { waitUntil: 'networkidle' });
    const result = await measure(page, '.catalogue-row');
    assert.equal(result.width, result.viewport, JSON.stringify(result));
    metrics[key] = result;
    await page.screenshot({ path: root + '/tracker-' + key + '.png' });
    if (key.startsWith('mobile')) {
      const open = page.getByRole('button', { name: 'Open navigation' });
      await open.tap();
      const menu = page.getByRole('dialog', { name: 'Explore STEMTRACK' });
      await menu.waitFor();
      if (key === 'mobile')
        await page.waitForFunction(() =>
          window.stemtrackMotion.transitions.includes('translate'),
        );
      else
        assert.equal(
          await menu.evaluate(
            (item) => getComputedStyle(item).transitionDuration,
          ),
          '0s',
        );
      assert(
        await menu.evaluate((element) =>
          element.contains(document.activeElement),
        ),
      );
      await menu.evaluate((element) =>
        Promise.all(
          element.getAnimations().map((animation) => animation.finished),
        ),
      );
      await page.evaluate(() => {
        window.stemtrackMotion.transitions.length = 0;
      });
      await page.keyboard.press('Escape');
      if (key === 'mobile')
        await page.waitForFunction(() =>
          window.stemtrackMotion.transitions.includes('translate'),
        );
      await page.locator('.mobile-nav').waitFor({ state: 'detached' });
      assert(
        await open.evaluate((element) => document.activeElement === element),
      );
    }
    if (key === 'mobile-reduced') {
      await page.getByLabel('Search opportunities').fill('engineering');
      assert.equal(
        await page.evaluate(() => window.stemtrackMotion.rows.length),
        0,
      );
      await page.getByLabel('Search opportunities').fill('');
      assert.equal(
        await page
          .locator('.catalogue-count-change')
          .evaluate((element) => getComputedStyle(element).animationName),
        'none',
      );
      const row = page.locator('.catalogue-row').first();
      await row.getByRole('button', { name: /^Save / }).click();
      assert.equal(
        await row
          .locator('.save-button svg')
          .evaluate((icon) => getComputedStyle(icon).animationName),
        'none',
      );
    }
    await page.getByRole('button', { name: /^Filters/ }).click();
    await page.getByRole('dialog').waitFor();
    await page.getByRole('button', { name: 'Close filters' }).click();
    assert.equal(await page.getByRole('dialog').isVisible(), false);
    if (key === 'mobile') {
      await page.getByRole('button', { name: 'Switch to light theme' }).tap();
      assert.equal(
        await page.locator('html').getAttribute('data-theme'),
        'light',
      );
      await page.screenshot({ path: root + '/tracker-mobile-light.png' });
      await page.reload({ waitUntil: 'networkidle' });
      await page
        .locator('.catalogue-row')
        .first()
        .getByRole('button', { name: /^Save / })
        .tap();
      await page.goto(base + '/my-track', { waitUntil: 'networkidle' });
      const mobileStage = page.getByLabel(/^Application stage for/).first();
      await mobileStage.selectOption('Interviewing');
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await mobileStage.inputValue(), 'Interviewing');
    }
    if (key.startsWith('mobile')) {
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      const pulse = page.locator('.landscape');
      if (key === 'mobile') {
        await page.waitForFunction(() =>
          window.stemtrackMotion.animations.includes('ridge-entry'),
        );
        await pulse.evaluate((element) =>
          Promise.all(
            element.getAnimations().map((animation) => animation.finished),
          ),
        );
        await page.screenshot({ path: root + '/discover-mobile-light.png' });
      } else {
        assert.equal(
          await pulse.evaluate(
            (element) => getComputedStyle(element).animationName,
          ),
          'none',
        );
        assert.match(
          await pulse.evaluate((el) => getComputedStyle(el).backgroundImage),
          /ridge.webp/,
        );
      }
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  console.log(metrics);
  await writeFile(
    root + '/browser-metrics.json',
    JSON.stringify(metrics, null, 2),
  );
  await browser.close();
}
