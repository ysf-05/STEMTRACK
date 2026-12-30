// Browser regressions for the fuzz, UI and UX audit fixes.
// Run against the production-mode Worker (pnpm start) or the dev server:
//   BASE_URL=http://127.0.0.1:8787 node tests/audit-fixes-playwright.mjs
// Only ephemeral browser state is written.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:8834';
const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROME_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
    : {},
);
const results = [];
async function check(name, viewport, run) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await run(page, context);
    assert.deepEqual(errors, [], 'page errors');
    results.push('ok   ' + name);
  } catch (error) {
    results.push('FAIL ' + name + '\n     ' + String(error.message).split('\n')[0]);
    process.exitCode = 1;
  } finally {
    await context.close();
  }
}
const desktop = { width: 1440, height: 900 };
const tablet = { width: 820, height: 1100 };
const phone = { width: 390, height: 844 };
const small = { width: 320, height: 640 };
const open = (page, path) => page.goto(base + path, { waitUntil: 'networkidle' });
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const focused = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    return (
      element?.getAttribute('aria-label') ||
      element?.textContent?.trim().slice(0, 40) ||
      element?.tagName
    );
  });

try {
  await check('rapid back/forward keeps the URL and the page in step', desktop, async (page) => {
    await open(page, '/opportunities?q=engineer');
    await page.locator('a.catalogue-row__target').first().click();
    await page.locator('.detail-hero h1').waitFor();
    for (let i = 0; i < 4; i++) {
      const back = page.goBack().catch(() => {});
      const forward = page.goForward().catch(() => {});
      await Promise.all([back, forward]);
      await page.waitForTimeout(700);
      const detailShown = (await page.locator('.detail-hero h1').count()) > 0;
      const detailUrl = /\/opportunities\/[^?]+$/.test(page.url());
      assert.equal(detailShown, detailUrl, 'rendered page matches ' + page.url());
    }
  });

  await check('URL filters outside the allowed lists are dropped', desktop, async (page) => {
    await open(page, '/opportunities?type=__proto__&stage=bogus&industry=bogus&function=bogus&employer=%00');
    await page.locator('.catalogue-row').first().waitFor();
    assert.equal(await page.locator('.catalogue-summary .filter-chip').count(), 0);
    assert.equal(new URL(page.url()).search, '');
  });

  await check('Programme watch keeps sort and page', desktop, async (page) => {
    await open(page, '/opportunities?sort=deadline');
    await page.locator('.catalogue-row').first().waitFor();
    await page.getByRole('button', { name: 'Programme watch' }).click();
    await page.getByRole('button', { name: 'All opportunities' }).click();
    await page.locator('.catalogue-row').first().waitFor();
    assert.equal(await page.getByLabel('Sort opportunities').inputValue(), 'deadline');
    assert.equal(new URL(page.url()).searchParams.get('sort'), 'deadline');
  });

  for (const { name, viewport } of [
    { name: 'phone', viewport: small },
    { name: 'desktop', viewport: desktop },
  ])
    await check('filters dialog keeps its actions in view (' + name + ')', viewport, async (page) => {
      await open(page, '/opportunities');
      await page.getByRole('button', { name: /^Filters/ }).click();
      const dialog = page.locator('dialog.catalogue-filter-dialog');
      assert.equal(await focused(page), 'Close filters');
      const show = dialog.getByRole('button', { name: /^Show \d+ results?$/ });
      const reset = dialog.getByRole('button', { name: 'Reset filters' });
      assert(await show.isVisible());
      const box = await show.boundingBox();
      assert(box.y + box.height <= viewport.height, 'apply button is on screen');
      assert(await reset.isDisabled());
      await dialog.getByLabel('Education stage').selectOption('Undergraduate');
      await dialog.getByLabel('Undergraduate year').selectOption({ index: 1 });
      assert.match(page.url(), /year=/);
      // A year of study cannot outlive a non-undergraduate stage.
      await dialog.getByLabel('Education stage').selectOption('PhD / Doctoral');
      assert.doesNotMatch(page.url(), /year=/);
      assert(await dialog.getByLabel('Undergraduate year').isHidden());
      await reset.click();
      assert.equal(new URL(page.url()).search, '');
      assert(await reset.isDisabled());
      const after = await show.boundingBox();
      assert(after.y + after.height <= viewport.height);
    });

  await check('empty search names the cause; chips say what they remove', desktop, async (page) => {
    await open(page, '/opportunities?q=zzzzqq');
    await page.getByRole('heading', { name: 'No matching opportunities' }).waitFor();
    await page.getByText('Nothing matches “zzzzqq”').waitFor();
    await page.getByRole('button', { name: 'Remove search: zzzzqq' }).click();
    await page.locator('.catalogue-row').first().waitFor();
  });

  await check('Back to Tracker returns to the same filters', desktop, async (page) => {
    await open(page, '/opportunities?q=engineer&sort=deadline');
    await page.locator('a.catalogue-row__target').first().click();
    // The link gains the remembered view once the page has hydrated.
    const back = page.locator('.detail-hero a[href*="q=engineer"]', { hasText: 'Back to Tracker' });
    await back.waitFor();
    assert.match(await back.getAttribute('href'), /sort=deadline/);
  });

  await check('global search works from the keyboard', desktop, async (page) => {
    await open(page, '/');
    await page.keyboard.press('Control+k');
    const input = page.getByRole('combobox', { name: 'Search STEMTRACK' });
    await input.fill('chem');
    const options = page.getByRole('option');
    await options.first().waitFor();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    assert.equal(await options.nth(1).getAttribute('aria-selected'), 'true');
    assert.equal(await input.getAttribute('aria-activedescendant'), await options.nth(1).getAttribute('id'));
    await page.keyboard.press('ArrowUp');
    assert.equal(await options.nth(0).getAttribute('aria-selected'), 'true');
    const href = await options.nth(0).getAttribute('href');
    await page.keyboard.press('Enter');
    await page.waitForURL(base + href);
    assert.equal(await input.count(), 0);
  });

  await check('My Track removal offers Undo and keeps focus', desktop, async (page) => {
    await open(page, '/opportunities');
    for (const index of [0, 1, 2]) await page.locator('.catalogue-row .save-button').nth(index).click();
    await open(page, '/my-track');
    const rows = page.locator('.application-entry');
    await rows.nth(2).waitFor();
    const title = await rows.first().locator('.catalogue-row__target').textContent();
    await rows.first().locator('.save-button').click();
    const notice = page.locator('.undo-notice');
    await notice.getByText(title).waitFor();
    assert.equal(await rows.count(), 2);
    assert.match(await focused(page), /Undo/);
    await page.keyboard.press('Enter');
    await rows.nth(2).waitFor();
    assert.equal(await rows.first().locator('.catalogue-row__target').textContent(), title);
    assert.match(await focused(page), /Applications/);
  });

  await check('a saved role that left the catalogue stays visible and removable', desktop, async (page, context) => {
    await context.addInitScript(() => {
      if (localStorage.getItem('stemtrack-saved-v1')) return;
      localStorage.setItem(
        'stemtrack-saved-v1',
        JSON.stringify({
          version: 1,
          careerIds: [],
          companyIds: [],
          insightIds: [],
          opportunityIds: ['withdrawn-role'],
          opportunitySnapshots: { 'withdrawn-role': { title: 'Withdrawn role', companyName: 'Acme', slug: 'withdrawn' } },
        }),
      );
    });
    await open(page, '/my-track');
    const row = page.locator('.unlisted-role');
    await row.locator('strong', { hasText: 'Withdrawn role' }).waitFor();
    assert.match(await page.locator('.site-header a[href="/my-track"]').first().textContent(), /1/);
    await row.getByRole('button', { name: 'Remove Withdrawn role' }).click();
    await page.getByRole('heading', { name: 'Build your shortlist' }).waitFor();
  });

  await check('Path Finder keeps unsaved choices after opening a result', desktop, async (page) => {
    await open(page, '/personalise');
    await page.getByRole('button', { name: 'Undergraduate', exact: true }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
    await page.getByRole('button', { name: 'Chemistry', exact: true }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
    await page.getByRole('button', { name: /^Show matches/ }).click();
    await page.locator('.finder-paths a').first().click();
    await page.waitForURL(/\/careers\//);
    await page.goBack();
    await page.getByRole('heading', { name: 'Your matches' }).waitFor();
    await page.getByRole('button', { name: 'Edit choices' }).click();
    assert.equal(
      await page.getByRole('button', { name: 'Undergraduate', exact: true }).getAttribute('aria-pressed'),
      'true',
    );
  });

  await check('Arcade moves focus to the title, then to the result', desktop, async (page) => {
    await open(page, '/games');
    await page.locator('.game-rack button').nth(1).click();
    await page.getByRole('button', { name: 'Play a practice round' }).click();
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H2');
    assert.equal(outline, 'none');
    assert.equal(await page.locator('.arithmetic [aria-live]').count(), 1);
  });

  await check('skip link is the first tab stop', desktop, async (page) => {
    await open(page, '/');
    await page.keyboard.press('Tab');
    assert.equal(await focused(page), 'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#content');
  });

  await check('a closed role explains itself and links to the Tracker', desktop, async (page) => {
    await open(page, '/opportunities/not-a-real-role');
    await page.getByRole('link', { name: /Open Tracker/ }).waitFor();
  });

  for (const { name, viewport } of [
    { name: '320px', viewport: small },
    { name: '390px', viewport: phone },
    { name: '820px', viewport: tablet },
    { name: '1100px', viewport: { width: 1100, height: 760 } },
  ])
    await check('no horizontal overflow at ' + name, viewport, async (page) => {
      for (const path of ['/', '/opportunities', '/insights', '/my-track', '/personalise', '/games', '/companies', '/industries']) {
        await open(page, path);
        assert.equal(await overflow(page), 0, path);
      }
      await open(page, '/opportunities');
      const href = await page.locator('a.catalogue-row__target').first().getAttribute('href');
      await open(page, href);
      assert.equal(await overflow(page), 0, href);
    });

  await check('tablet Tracker rows do not collide', tablet, async (page) => {
    await open(page, '/opportunities');
    const row = page.locator('.catalogue-list .catalogue-row').first();
    await row.waitFor();
    const collisions = await row.evaluate((element) => {
      const boxes = [...element.children]
        .filter((child) => child.getClientRects().length)
        .map((child) => child.getBoundingClientRect());
      let count = 0;
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) count++;
        }
      return count;
    });
    assert.equal(collisions, 0);
    const search = await page.locator('.catalogue-search').boundingBox();
    assert(search.width > 400, 'search field is not truncated');
  });

  await check('verified flag is readable in the dark theme', desktop, async (page) => {
    await open(page, '/opportunities');
    await page.locator('a.catalogue-row__target').first().click();
    const flag = page.locator('.detail-hero .record-flag');
    await flag.waitFor();
    const { color, size } = await flag.evaluate((element) => {
      const style = getComputedStyle(element);
      return { color: style.color, size: parseFloat(style.fontSize) };
    });
    assert.notEqual(color, 'rgb(54, 92, 76)');
    assert(size >= 11);
  });
} finally {
  await browser.close();
}
console.log(results.join('\n'));
