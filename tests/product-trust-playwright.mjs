import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { careersV2 } from '../data/careers.ts';
import { companies } from '../data/companies.ts';
import { companyOpportunitiesFor } from '../lib/opportunities/discovery.ts';
import { careerOpportunitiesFor, companyCareersFor } from '../lib/relationships.ts';

const baseURL = process.env.BASE_URL ?? 'http://localhost:8802';
const root = path.resolve('artifacts/product-trust');
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const diagnostics = [];
const results = [];
const captures = [];
const medtronic = opportunitiesV2.find((item) => item.slug === 'medtronic-engineering-intern-summer-2027-7ea72fdd');
const asml = opportunitiesV2.find((item) => item.roleFamily === 'Optics / Photonics Research');
const oldSaved = { version: 1, careerIds: ['materials-scientist'], companyIds: ['asml'], insightIds: ['career-experiments'] };
const saved = (opportunityIds = [], mixed = false) => ({ ...(mixed ? oldSaved : { version: 1, careerIds: [], companyIds: [], insightIds: [] }), opportunityIds });
const companyIds = ['asml', 'siemens-energy', 'medtronic', 'johnson-matthey', 'microsoft'];
const careerIds = ['materials-scientist', 'battery-scientist', 'data-scientist', 'technology-consultant', 'semiconductor-process-engineer'];

async function run(name, fn) {
  try { await fn(); results.push({ name, status: 'passed' }); console.log('✓ ' + name); }
  catch (error) { results.push({ name, status: 'failed', error: String(error.stack ?? error) }); console.error('✗ ' + name, error); }
}
function watch(page) {
  page.on('pageerror', (error) => diagnostics.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') diagnostics.push(message.text()); });
  page.on('requestfailed', (request) => { if (!request.failure()?.errorText.includes('ERR_ABORTED')) diagnostics.push(request.url() + ': ' + request.failure()?.errorText); });
}
async function goto(page, route) {
  const response = await page.goto(baseURL + route, { waitUntil: 'networkidle' });
  assert.equal(response.status(), 200, route);
  await page.locator('main').waitFor();
}
const section = (page, title) => page.locator('main section.experience-section').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
async function setSaved(page, value) {
  await page.evaluate((value) => { localStorage.removeItem('stemtrack-preferences-v1'); localStorage.setItem('stemtrack-saved-v1', JSON.stringify(value)); window.dispatchEvent(new Event('stemtrack-saved-change')); }, value);
}
async function checkLayout(page, label) {
  const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  assert(dimensions.content <= dimensions.width + 1, label + ' overflow: ' + JSON.stringify(dimensions));
  for (const card of await page.locator('.opportunity-card').all()) {
    const save = card.locator('.save-button');
    if (!await save.count()) continue;
    const s = await save.boundingBox(), link = await card.locator('.opportunity-card__actions a').boundingBox(), bounds = await card.boundingBox();
    assert(s && link && bounds);
    assert(s.x + s.width <= link.x + 1 || link.x + link.width <= s.x + 1 || s.y + s.height <= link.y + 1 || link.y + link.height <= s.y + 1, label + ' Save/CTA collision');
    assert(s.x >= bounds.x && s.x + s.width <= bounds.x + bounds.width + 1, label + ' Save escapes card');
    assert(s.height >= 40, label + ' Save target too short');
  }
}
async function capture(page, name, locator) {
  const file = path.join(root, name + '.png');
  await checkLayout(page, name);
  await (locator ?? page).screenshot({ path: file, ...(locator ? {} : { fullPage: true }) });
  captures.push(file);
}

const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage(); watch(page);

await run('Company modules respect ownership, relevance order, and zero-result hiding', async () => {
  for (const id of companyIds) {
    await goto(page, '/companies/' + id);
    const opportunitiesSection = section(page, 'Programmes related to this organisation');
    const expected = companyOpportunitiesFor(id, opportunitiesV2);
    if (!expected.length) assert.equal(await opportunitiesSection.count(), 0);
    else assert.deepEqual(await opportunitiesSection.locator('.opportunity-card h3').allTextContents(), expected.map((item) => item.title));
    assert.deepEqual(await section(page, 'Career directions to explore').locator('.career-card h3').allTextContents(), companyCareersFor(companies.find((item) => item.id === id), careersV2).map(({ item }) => item.title));
  }
});
await run('Career modules render only thresholded role-related opportunities', async () => {
  for (const id of careerIds) {
    await goto(page, '/careers/' + id);
    assert.deepEqual(await section(page, 'Related opportunities on STEMTRACK').locator('.opportunity-card h3').allTextContents(), careerOpportunitiesFor(careersV2.find((item) => item.id === id), opportunitiesV2).map(({ item }) => item.title));
  }
});
await run('Opportunity save works by keyboard, across routes and refresh without corrupting editorial saves', async () => {
  await goto(page, '/opportunities'); await setSaved(page, oldSaved);
  const card = page.locator('.opportunity-card').filter({ has: page.getByRole('heading', { name: medtronic.title, exact: true }) });
  const toggle = card.getByRole('button', { name: 'Save ' + medtronic.title, exact: true });
  await toggle.focus();
  assert(await toggle.evaluate((el) => el.matches(':focus-visible')));
  assert(await toggle.evaluate((el) => getComputedStyle(el).outlineStyle !== 'none'));
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Remove ' + medtronic.title, exact: true }).waitFor();
  assert.equal(await card.locator('.save-button').getAttribute('aria-pressed'), 'true');
  await goto(page, '/opportunities/' + medtronic.slug);
  assert.equal(await page.locator('.detail-hero .save-button').getAttribute('aria-pressed'), 'true');
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('.detail-hero .save-button').getAttribute('aria-pressed'), 'true');
  await goto(page, '/opportunities/' + asml.slug);
  await page.locator('.detail-hero .save-button').click();
  await goto(page, '/my-track');
  assert.equal(await page.locator('.saved-opportunities-module .opportunity-card').count(), 2);
  assert.equal(await page.locator('.saved-module .saved-preview-card').count(), 3);
  assert((await page.locator('.saved-opportunities-module').innerText()).includes('Deadline —'));
  await page.locator('.saved-opportunities-module').getByRole('button', { name: 'Remove ' + medtronic.title, exact: true }).click();
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('stemtrack-saved-v1')));
  assert.deepEqual(data, { ...oldSaved, opportunityIds: [asml.id] });
  await goto(page, '/opportunities/' + medtronic.slug);
  assert.equal(await page.locator('.detail-hero .save-button').getAttribute('aria-pressed'), 'false');
});
await run('Stale/held IDs are omitted and save changes synchronize between tabs', async () => {
  await goto(page, '/my-track');
  await setSaved(page, saved(['missing', 'opp-565832b9', medtronic.id, medtronic.id], true));
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('.saved-opportunities-module .opportunity-card').count(), 1);
  const second = await context.newPage(); watch(second);
  try {
    await goto(second, '/opportunities/' + medtronic.slug);
    await second.locator('.detail-hero .save-button').click();
    await page.locator('.saved-opportunities-module .opportunity-card').waitFor({ state: 'detached' });
    assert.equal(await page.locator('.saved-module .saved-preview-card').count(), 3);
  } finally { await second.close(); }
});
await run('Touched public routes retain canonical metadata, indexability, sitemap and honest trust copy', async () => {
  for (const route of ['/methodology', '/about', '/opportunities', '/companies/asml', '/careers/materials-scientist', '/opportunities/' + medtronic.slug]) {
    await goto(page, route);
    assert.equal(new URL(await page.locator('link[rel="canonical"]').getAttribute('href')).origin, 'https://stemtrack.org');
    assert(!(await page.locator('meta[name="robots"]').getAttribute('content')).includes('noindex'));
    assert((await page.title()).includes('STEMTRACK'));
    assert((await page.locator('meta[name="description"]').getAttribute('content')).length > 40);
    assert(!/labelled demonstrations|present sample programmes/i.test(await page.locator('main').innerText()));
  }
  const sitemap = await page.request.get(baseURL + '/sitemap.xml'); assert(sitemap.ok());
  assert((await sitemap.text()).includes('https://stemtrack.org/companies/asml'));
  const robots = await page.request.get(baseURL + '/robots.txt'); assert((await robots.text()).includes('Allow: /'));
});
await run('Requested six-viewport matrix: relationships, cards, save states, trust copy and overflow', async () => {
  for (const [width, height] of [[1440, 1000], [1024, 900], [768, 1024], [430, 932], [390, 844], [360, 800]]) {
    await page.setViewportSize({ width, height });
    for (const route of [...companyIds.map((id) => '/companies/' + id), ...careerIds.map((id) => '/careers/' + id), '/opportunities', '/opportunities/' + medtronic.slug, '/opportunities/' + asml.slug, '/methodology', '/about']) {
      await goto(page, route);
      await capture(page, width + route.replaceAll('/', '-'));
      if ([1440, 390].includes(width) && route.startsWith('/companies/') && !route.endsWith('/microsoft')) {
        await capture(page, width + route.replaceAll('/', '-') + '-opportunities', section(page, 'Programmes related to this organisation'));
        await capture(page, width + route.replaceAll('/', '-') + '-careers', section(page, 'Career directions to explore'));
      }
      if ([1440, 390].includes(width) && route.startsWith('/careers/')) await capture(page, width + route.replaceAll('/', '-') + '-opportunities', section(page, 'Related opportunities on STEMTRACK'));
    }
    for (const [state, ids, mixed] of [['empty', [], false], ['one', [medtronic.id], false], ['several', [medtronic.id, asml.id, ...opportunitiesV2.slice(0, 2).map((item) => item.id)], false], ['mixed', [medtronic.id, asml.id], true]]) {
      await goto(page, '/my-track'); await setSaved(page, saved(ids, mixed));
      await page.waitForTimeout(100);
      await capture(page, width + '-my-track-' + state);
      if (state === 'several') {
        await page.getByRole('button', { name: 'View all saved opportunities (4)', exact: true }).click();
        assert.equal(await page.locator('.saved-opportunities-module .opportunity-card').count(), 4);
        await checkLayout(page, width + '-my-track-expanded');
      }
    }
    // The smallest mobile card must support keyboard Save without a route change.
    if (width === 360) {
      await goto(page, '/opportunities'); await setSaved(page, saved());
      const button = page.locator('.opportunity-card .save-button').first();
      await button.focus(); await page.keyboard.press('Space');
      assert.equal(new URL(page.url()).pathname, '/opportunities');
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      await capture(page, '360-mobile-save-focus', page.locator('.opportunity-card').first());
    }
    console.log('  Captured and checked ' + width + '×' + height);
  }
});
await run('Console and network diagnostic sweep', async () => assert.deepEqual(diagnostics, []));
await browser.close();
await writeFile(path.join(root, 'results.json'), JSON.stringify({ baseURL, results, diagnostics, captures }, null, 2));
if (results.some((result) => result.status === 'failed')) process.exitCode = 1;
