import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { opportunitiesV2 } from '../data/opportunities.ts';

const baseURL = process.env.BASE_URL ?? 'http://localhost:8790';
const auditRoot = path.resolve(
  process.env.AUDIT_DIR ?? 'reports/real-opportunities',
);
const desktopDirectory = path.join(auditRoot, 'screenshots', 'desktop');
const mobileDirectory = path.join(auditRoot, 'screenshots', 'mobile');
await Promise.all([
  mkdir(desktopDirectory, { recursive: true }),
  mkdir(mobileDirectory, { recursive: true }),
]);

const routes = {
  medtronic:
    '/opportunities/medtronic-engineering-intern-summer-2027-7ea72fdd',
  siemensUae:
    '/opportunities/siemens-energy-electrical-engineering-internship-d2450bde',
  apprenticeship:
    '/opportunities/johnson-matthey-engineering-apprentice-mech-564462c0',
  asml: '/opportunities/asml-physics-optics-photonics-internship-investigation-of-optical-systems-f80041bb',
  held:
    '/opportunities/astrazeneca-summer-2027-internships-in-mt-vernon-in-undergraduates-565832b9',
};

const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROME_PATH ??
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const diagnostics = [];
const checks = [];

function watch(page, label) {
  page.on('console', (message) => {
    if (message.type() === 'error')
      diagnostics.push({ label, type: 'console', message: message.text() });
  });
  page.on('pageerror', (error) =>
    diagnostics.push({ label, type: 'pageerror', message: error.message }),
  );
  page.on('requestfailed', (request) => {
    const message = request.failure()?.errorText ?? 'request failed';
    if (!message.includes('ERR_ABORTED'))
      diagnostics.push({
        label,
        type: 'requestfailed',
        message,
        url: request.url(),
      });
  });
}

async function goto(page, route) {
  const response = await page.goto(new URL(route, baseURL).href, {
    waitUntil: 'domcontentloaded',
  });
  assert(response && response.status() < 400, `${route} failed to render`);
  await page.locator('main').waitFor();
  await page.waitForTimeout(100);
}

async function noOverflow(page, label) {
  const values = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  assert(
    values.documentWidth <= values.viewportWidth + 1,
    `${label} has horizontal overflow: ${JSON.stringify(values)}`,
  );
}

async function shot(page, directory, name, fullPage = true) {
  await noOverflow(page, name);
  await page.screenshot({
    path: path.join(directory, `${name}.png`),
    fullPage,
  });
}

async function run(name, callback) {
  const started = Date.now();
  try {
    await callback();
    checks.push({ name, status: 'passed', durationMs: Date.now() - started });
    process.stdout.write(`✓ ${name}\n`);
  } catch (error) {
    checks.push({
      name,
      status: 'failed',
      durationMs: Date.now() - started,
      error: error instanceof Error ? error.stack : String(error),
    });
    process.stderr.write(`✗ ${name}\n${String(error)}\n`);
  }
}

async function setTrack(page) {
  await goto(page, '/');
  await page.evaluate(() =>
    localStorage.setItem(
      'stemtrack-preferences-v1',
      JSON.stringify({
        stage: ['Master’s / Postgraduate'],
        undergraduateYears: [],
        fields: ['Engineering', 'Physics'],
        work: ['Discover & Research', 'Analyse & Model'],
        industries: ['Semiconductors', 'Technology'],
        locations: ['Europe'],
        opportunityTypes: ['Internship'],
      }),
    ),
  );
  await goto(page, '/my-track');
  assert.equal(
    await page.locator('.track-module--opportunities .opportunity-card').count(),
    2,
  );
}

async function openSearch(page) {
  await goto(page, '/');
  await page.locator('header').getByRole('button', { name: 'Open global search' }).click();
  await page
    .getByPlaceholder('Try Chemistry, UAE or semiconductors')
    .fill('Medtronic');
  const group = page.locator('.search-groups section').filter({ hasText: 'Opportunities' });
  await group.waitFor();
  assert((await group.locator('a').count()) >= 1);
}

const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
watch(desktop, 'desktop');
watch(mobile, 'mobile');

await run('public dataset and publication boundary', async () => {
  assert.equal(opportunitiesV2.length, 30);
  assert(opportunitiesV2.every((item) => item.isDemo === false));
  assert(opportunitiesV2.every((item) => item.publicProjection && item.verified));
});

// The held route should return a real 404; check it separately to avoid treating it as goto success.
await run('held AstraZeneca record has no public route', async () => {
  const response = await desktop.goto(new URL(routes.held, baseURL).href, {
    waitUntil: 'domcontentloaded',
  });
  assert.equal(response?.status(), 404);
  assert.equal(await desktop.getByText('This path is not on the map.').count(), 1);
  diagnostics.splice(0, diagnostics.length);
});

await run('desktop real opportunity surfaces and filters', async () => {
  await goto(desktop, '/');
  assert.equal(await desktop.getByText('Demo opportunity').count(), 0);
  assert((await desktop.locator('.home-opportunities .opportunity-card').count()) > 0);
  await shot(desktop, desktopDirectory, 'home');

  await goto(desktop, '/opportunities');
  assert.equal(await desktop.locator('.opportunity-card').count(), 30);
  assert.equal(await desktop.getByText('30 opportunities').count(), 1);
  await shot(desktop, desktopDirectory, 'opportunities-full-page');

  const typeFilter = desktop.locator('.opportunity-filters').first().locator('select').first();
  for (const [value, name] of [
    ['Internship', 'opportunities-internship-filter'],
    ['Apprenticeship', 'opportunities-apprenticeship-filter'],
    ['Graduate role', 'opportunities-graduate-role-filter'],
  ]) {
    await typeFilter.selectOption(value);
    assert((await desktop.locator('.opportunity-card').count()) >= 1);
    await shot(desktop, desktopDirectory, name);
  }
});

await run('desktop edge-case detail pages', async () => {
  await goto(desktop, routes.medtronic);
  assert.equal(await desktop.getByText('21 US locations', { exact: true }).count(), 1);
  assert.equal(await desktop.getByText(/\$26\.50/).count(), 1);
  await shot(desktop, desktopDirectory, 'opportunity-medtronic-multi-location');

  await goto(desktop, routes.siemensUae);
  assert.equal(await desktop.getByText('Dubai, UAE', { exact: true }).count(), 1);
  await shot(desktop, desktopDirectory, 'opportunity-siemens-energy-uae');

  await goto(desktop, routes.apprenticeship);
  assert((await desktop.getByText('Deadline not stated', { exact: true }).count()) >= 1);
  assert((await desktop.locator('.detail-aside').getByText('Not stated', { exact: true }).count()) >= 1);
  await shot(desktop, desktopDirectory, 'opportunity-johnson-matthey-apprenticeship');

  await goto(desktop, routes.asml);
  assert.equal(await desktop.getByText('Master’s / Postgraduate', { exact: true }).count() >= 1, true);
  await shot(desktop, desktopDirectory, 'opportunity-asml');
});

await run('official Apply URLs are exact and guarded', async () => {
  for (const record of opportunitiesV2) {
    await goto(desktop, `/opportunities/${record.slug}`);
    const apply = desktop.getByRole('link', { name: /Apply on employer site/ });
    if (await apply.count())
      assert.equal(await apply.getAttribute('href'), record.applicationUrl);
  }
});

await run('desktop My Track and global search use real records', async () => {
  await setTrack(desktop);
  assert.equal(await desktop.getByText('Demo opportunity').count(), 0);
  await shot(desktop, desktopDirectory, 'my-track-relevant-profile');
  await openSearch(desktop);
  await shot(desktop, desktopDirectory, 'global-search-opportunity-results', false);
});

await run('mobile real opportunity surfaces', async () => {
  await goto(mobile, '/opportunities');
  await shot(mobile, mobileDirectory, 'opportunities');
  await mobile.getByRole('button', { name: /Filters/ }).click();
  await mobile.getByRole('dialog', { name: 'Opportunity filters' }).waitFor();
  await shot(mobile, mobileDirectory, 'filter-drawer', false);

  await goto(mobile, routes.medtronic);
  assert.equal(await mobile.getByText('21 US locations', { exact: true }).count(), 1);
  await shot(mobile, mobileDirectory, 'multi-location-opportunity-detail');

  await goto(mobile, routes.apprenticeship);
  await shot(mobile, mobileDirectory, 'apprenticeship-detail');

  await setTrack(mobile);
  await shot(mobile, mobileDirectory, 'my-track-real-recommendations');

  await openSearch(mobile);
  await shot(mobile, mobileDirectory, 'search-results', false);
});

await browser.close();

const failed = checks.filter((item) => item.status === 'failed');
const summary = {
  baseURL,
  generatedAt: new Date().toISOString(),
  checks,
  diagnostics,
  screenshots: { desktop: 11, mobile: 6 },
};
await writeFile(
  path.join(auditRoot, 'real-opportunity-playwright-results.json'),
  `${JSON.stringify(summary, null, 2)}\n`,
);

if (diagnostics.length)
  failed.push({ name: 'console diagnostic sweep', diagnostics });
if (failed.length) {
  process.stderr.write(`${failed.length} real-opportunity browser check(s) failed.\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `All ${checks.length} real-opportunity browser checks passed with no diagnostics.\n`,
  );
}
