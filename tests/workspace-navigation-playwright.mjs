// Run against the production-mode Worker. Only ephemeral browser state is written.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:8834';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: phone ? 'reduce' : 'no-preference',
    });
    const errors = [];
    let documents = 0,
      catalogue = 0;
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (request) => {
      if (request.isNavigationRequest()) documents++;
      if (new URL(request.url()).pathname === '/api/catalogue') catalogue++;
      if (request.url().includes('.rsc') || request.url().includes('_rsc'))
        errors.push(request.url());
    });
    const ready = (selector) => page.locator(selector).first().waitFor();
    const follow = async (path, selector) => {
      const nav = page
        .locator(
          (phone ? '.phone-nav' : '.site-header') + ' a[href="' + path + '"]',
        )
        .first();
      if (phone) await nav.tap();
      else await nav.press('Enter');
      await ready(selector);
      assert.equal(new URL(page.url()).pathname, path);
      assert.equal(
        await page.locator('link[rel=canonical]').getAttribute('href'),
        'https://stemtrack.org' + path,
      );
    };
    const response = await page.goto(base, { waitUntil: 'commit' });
    const html = await response.text();
    assert.match(html, /<form class="omni"/);
    assert.match(
      html,
      /<link rel="modulepreload" fetchpriority="high" href="[^"]+\/index-[^"]+\.js"/i,
    );
    assert.doesNotMatch(
      html,
      /<link rel="preload" href="[^"]+geist-mono[^"]+"/i,
    );
    assert.match(html, /<link [^>]*href="\/api\/catalogue"[^>]*as="fetch"/);
    await ready('.feed-row');
    const started = await page.evaluate(() => performance.timeOrigin);
    const search = page.locator('.omni input[type=search]');
    await search.fill('engineer');
    await search.press('Enter');
    await ready('.catalogue-row');
    assert.equal(new URL(page.url()).searchParams.get('q'), 'engineer');
    assert.match(await page.title(), /Opportunity Tracker/);
    const link = page.locator('.catalogue-row__target').nth(4);
    const detail = await link.getAttribute('href');
    await link.evaluate((a) =>
      a.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    const top = await page.evaluate(() => scrollY);
    await link.click();
    await ready('.opportunity-detail-hero');
    assert.equal(new URL(page.url()).pathname, detail);
    assert.equal(await page.evaluate(() => scrollY), 0);
    await page.goBack();
    await ready('.catalogue-row');
    assert.equal(new URL(page.url()).searchParams.get('q'), 'engineer');
    assert.equal(await link.getAttribute('href'), detail);
    assert(
      Math.abs((await page.evaluate(() => scrollY)) - top) < 3,
      'Back restores scroll',
    );
    await page.goForward();
    await ready('.opportunity-detail-hero');
    await follow('/opportunities', '.catalogue-row');
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    await ready('dialog[open] .opportunity-filters select');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForURL((u) => u.searchParams.get('page') === '2');
    const second = await link.getAttribute('href');
    await link.click();
    await ready('.opportunity-detail-hero');
    await page.goBack();
    await ready('.catalogue-row');
    assert.equal(await link.getAttribute('href'), second);
    await follow('/my-track', '.stage-switch');
    assert.match(
      await page.locator('meta[name=robots]').getAttribute('content'),
      /noindex/,
    );
    await follow('/personalise', '.finder');
    await follow('/games', '.game-signal');
    if (phone) {
      await page.getByRole('button', { name: 'Open navigation' }).tap();
      await page.locator('.mobile-nav a[href="/companies"]').tap();
      await page.locator('.mobile-nav').waitFor({ state: 'hidden' });
      await ready('.company-grid');
    } else {
      await follow('/industries', '.sector-controls');
      await follow('/companies', '.company-grid');
    }
    await follow('/', '.feed-row');
    assert.equal(await page.evaluate(() => performance.timeOrigin), started);
    assert.equal(documents, 1);
    assert.equal(catalogue, 1);
    assert.deepEqual(errors, []);
    console.log({ phone, documents, catalogue, errors });
    await page.close();
  }
  if (['localhost', '127.0.0.1'].includes(new URL(base).hostname)) {
    // Hold a refresh open to prove that the previous rows stay usable.
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    const { promise, resolve } = Promise.withResolvers();
    let reads = 0;
    await page.route('**/api/catalogue', async (route) => {
      reads++;
      if (reads === 1) return route.continue();
      await promise;
      await route.fulfill({ json: [] });
    });
    await page.goto(base);
    await page.locator('.feed-row').first().waitFor();
    await page.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 61000;
    });
    const refresh = page.waitForRequest('**/api/catalogue');
    await page.locator('.site-header a[href="/opportunities"]').first().click();
    await refresh;
    await page.locator('.catalogue-row').first().waitFor();
    resolve();
    await page
      .locator('.catalogue-count-change')
      .getByText('0 opportunities', { exact: true })
      .waitFor();
    assert.equal(reads, 2);
    console.log(
      'A single background refresh replaces the session snapshot without blocking navigation',
    );
    await page.close();
  }
} finally {
  await browser.close();
}
