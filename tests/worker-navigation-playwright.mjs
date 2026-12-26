// Run against a compiled Supabase build. Only browser-local state is changed.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:8834';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith(base))
      errors.push([new URL(r.url()).pathname, r.status()]);
  });
  let transfers = 0;
  const sizes = {};
  async function visit(path, selector) {
    const response = await page.goto(base + path, {
      waitUntil: 'networkidle',
      timeout: 30000,
    });
    assert.equal(response.status(), 200, path);
    const html = await response.text();
    sizes[path] = Buffer.byteLength(html);
    assert(!html.includes('sb_publishable_'));
    assert(!html.includes('Worker exceeded resource limits'));
    if (!path.startsWith('/opportunities/'))
      assert(!html.includes('publicProjection'), path);
    await page.locator(selector).first().waitFor({ timeout: 12000 });
    const count = await page.evaluate(
      () =>
        performance
          .getEntriesByType('resource')
          .filter(
            (entry) =>
              new URL(entry.name).pathname === '/api/catalogue' &&
              entry.transferSize > 0,
          ).length,
    );
    transfers += count;
    return html;
  }
  await visit('/games', '.game-signal');
  await visit('/about', 'main h1');
  assert.equal(transfers, 0);
  await visit('/', '.feed-row');
  const total = Number(await page.locator('.feed h2 span').textContent());
  assert(total > 0);
  await visit('/opportunities?sort=mix', '.catalogue-row');
  assert.equal(await page.getByLabel('Sort opportunities').inputValue(), 'mix');
  const detail = await page
    .locator('.catalogue-row__target')
    .first()
    .getAttribute('href');
  const html = await visit(detail, '.opportunity-detail-hero');
  assert(html.includes('opportunity-detail-hero'));
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://stemtrack.org' + detail,
  );
  await visit('/my-track', 'main h1');
  await visit('/personalise', '.finder');
  await visit('/industries?field=Chemistry', '.sector-controls');
  assert.equal(
    await page.getByLabel('Subject', { exact: true }).inputValue(),
    'Chemistry',
  );
  await visit('/industries/consulting', '.industry-detail-hero');
  await visit('/companies/siemens-energy', '.company-detail-hero');
  await visit('/opportunities?location=GB', '.catalogue-row');
  assert.match(page.url(), /location=GB/);
  await visit('/', '.feed-row');
  assert.deepEqual(errors, []);
  assert.equal(
    transfers,
    1,
    'one public snapshot transfer across successive navigations',
  );
  console.log({ total, transfers, sizes });

  if (['localhost', '127.0.0.1'].includes(new URL(base).hostname)) {
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    await mobile.route('**/api/catalogue', (r) =>
      r.fulfill({ status: 503, body: '' }),
    );
    await mobile.goto(base + '/my-track');
    await mobile
      .getByRole('alert')
      .getByText('Try again')
      .waitFor({ timeout: 8000 });
    await mobile.goto(base + '/games');
    await mobile.locator('button.game-relay').waitFor();
    // Hold a local fixture response open while listings become usable.
    const { promise: pending, resolve: release } = Promise.withResolvers();
    await mobile.route('**/api/catalogue-health', async (route) => {
      await pending;
      await route.fulfill({ status: 200, json: null });
    });
    await mobile.goto(base + '/opportunities');
    await mobile.getByRole('alert').waitFor();
    await mobile.unroute('**/api/catalogue');
    await mobile.getByRole('button', { name: 'Try again' }).tap();
    await mobile.locator('.catalogue-row').first().waitFor();
    await mobile
      .locator('[data-monitor="checking"]')
      .waitFor({ timeout: 4000 });
    release();
    await mobile.locator('[data-monitor="unconfigured"]').waitFor();
    await mobile.unroute('**/api/catalogue-health');
    const at = new Date(Date.now() - 60000).toISOString();
    const sample = {
      environment: 'production',
      lastAttemptAt: at,
      lastSuccessAt: at,
      successfulSources: 95,
      sourceCount: 100,
    };
    let requests = 0;
    await mobile.route('**/api/catalogue-health', (route) =>
      route.fulfill({ status: ++requests === 1 ? 503 : 200, json: sample }),
    );
    await mobile.reload();
    const badge = mobile.locator('[data-monitor="unavailable"]');
    await badge.locator('summary').tap();
    await badge.getByText('95 of 100 sources reached successfully').waitFor();
    await badge.getByRole('button', { name: 'Retry' }).tap();
    await mobile
      .locator('[data-monitor="live"],[data-monitor="preview"]')
      .waitFor();
    assert.equal(requests, 2);
    await mobile.unroute('**/api/catalogue-health');
    await mobile.route('**/api/catalogue-health', (route) =>
      route.fulfill({
        status: 200,
        json: null,
        headers: { 'X-STEMTRACK-Catalogue': 'preview-snapshot' },
      }),
    );
    await mobile.reload();
    await mobile.getByText('Preview snapshot', { exact: true }).waitFor();
    console.log(
      'Simulated outage, independent Arcade, mobile retry and slow heartbeat passed',
    );
  }
} finally {
  await browser.close();
}
