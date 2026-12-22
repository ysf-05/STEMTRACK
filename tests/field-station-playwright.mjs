import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { relayBoard, rotate, sprint } from '../lib/daily-games.ts';
import { utcDay } from '../lib/signal.ts';

const base = process.env.BASE_URL ?? 'http://localhost:3196';
const dir = process.env.AUDIT_DIR ?? 'artifacts/field-station';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
async function run(width) {
  const phone = width < 500;
  const page = await browser.newPage({
    viewport: { width, height: phone ? 844 : 960 },
    hasTouch: phone,
    reducedMotion: phone ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 150));
  });
  if (phone)
    await page.addInitScript(() =>
      localStorage.setItem('stemtrack-theme', 'light'),
    );
  const el = (s) => page.locator(s);
  const shot = (name) =>
    page.screenshot({ path: dir + '/' + name + '-' + width + '.png' });
  const fit = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'Overflow on ' + page.url(),
    );
  page.setDefaultTimeout(10000);
  const open = async (path) => {
    const result = await page.goto(base + path, {
      waitUntil: 'networkidle',
      timeout: 30000,
    });
    assert(result.ok(), path);
    await fit();
  };
  const press = async (locator) => (phone ? locator.tap() : locator.click());
  const close = async () => {
    await page.keyboard.press('Escape');
    await el('dialog[open]').waitFor({ state: 'hidden' });
  };
  const btn = (scope, name) =>
    el(scope).getByRole('button', { name, exact: true });
  const count = async () =>
    Number(await el('.feed .station-heading h2 span').textContent());
  try {
    await open('/');
    const total = await count();
    assert(total > 0);
    await shot('home');
    if (phone) {
      await press(page.getByRole('button', { name: 'Open navigation' }));
      await el('.mobile-nav').waitFor();
      await page.keyboard.press('Escape');
      await el('.mobile-nav').waitFor({ state: 'hidden' });
      await press(page.getByRole('button', { name: 'Open global search' }));
    } else await page.keyboard.press('Control+k');
    await el('.global-search input').fill('Engineering');
    await el('.search-groups a').first().waitFor();
    assert.equal(await el('.search-groups a[href*="/insights"]').count(), 0);
    await page.keyboard.press('Escape');
    await el('.global-search').waitFor({ state: 'hidden' });
    await press(btn('.sky-chips', 'Internships'));
    assert((await count()) < total);
    await press(btn('.feed', 'Clear filters'));
    const company = await el('.feed-sub strong').first().innerText();
    await el('.omni input[type=search]').fill(company);
    assert((await count()) > 0);
    assert((await count()) <= total);
    await press(el('.feed-summary>button').first());
    await el('.role-peek[open]').waitFor();
    assert.match(
      await el('.peek-links a').first().getAttribute('href'),
      /^\/opportunities\/.+$/,
    );
    await press(el('.role-peek .save-button'));
    await el('.role-peek .save-button[aria-pressed=true]').waitFor();
    await shot('peek');
    const detail = await el('.peek-links a').first().getAttribute('href');
    await close();
    await press(btn('.feed-tabs', 'Saved'));
    assert.equal(await count(), 1);
    await open(detail);
    await el('.detail-hero .save-button[aria-pressed=true]').waitFor();
    const fullNotes = el('.requirement-notes summary').first();
    if (await fullNotes.count()) {
      await press(fullNotes);
      assert.doesNotMatch(
        await el('.requirement-notes details[open]').first().innerText(),
        /&nbsp;|&#39;/,
      );
      await fit();
    }
    await shot('details');
    await open('/my-track');
    await el('.application-entry select').selectOption('Applied');
    await press(el('.role-note summary'));
    await el('.role-note textarea').fill('Confirm lab tour date');
    await open('/my-track');
    await press(el('.stage-switch button').filter({ hasText: 'Applied' }));
    assert.equal(await el('.application-entry select').inputValue(), 'Applied');
    await press(el('.role-note summary'));
    assert.equal(
      await el('.role-note textarea').inputValue(),
      'Confirm lab tour date',
    );
    await fit();
    await shot('workspace');
    console.log(width, 'saved role, stage and private note persisted');
    await open('/personalise');
    for (const name of ['Undergraduate', 'Engineering', 'Build & Engineer']) {
      await press(btn('.choices', name));
      await press(btn('.choices', 'Continue'));
    }
    await press(btn('.choices', 'Show matches'));
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector('.progress-ascent'))
          .backgroundPositionY === '0%',
    );

    assert((await el('.finder-paths a').count()) > 0);
    const matches = parseInt(await el('.finder-count').innerText());
    assert(matches > 0 && matches <= total);
    await press(btn('.finder-actions', 'Save profile'));
    await el('.finder-output')
      .getByText('Profile saved on this device.')
      .waitFor();
    await fit();
    await shot('finder');
    await open('/');
    await el('.feed-tabs button[aria-pressed=true]')
      .filter({ hasText: 'For you' })
      .waitFor();
    assert.equal(await count(), matches);
    await press(el('.feed-summary>button').first());
    await el('.peek-why').waitFor();
    await close();
    await press(el('.feed-more'));
    await el('.catalogue-count-change').waitFor();
    await page.waitForFunction(
      (n) =>
        parseInt(
          document.querySelector('.catalogue-count-change')?.textContent,
        ) === n,
      matches,
    );
    await open('/personalise');
    await press(btn('.path-return', 'View matches'));
    page.once('dialog', (d) => d.accept());
    await press(btn('.finder-output', 'Remove saved profile'));
    await el('.finder').getByText('Saved profile removed.').waitFor();
    assert.equal(
      await btn('.finder-output', 'Remove saved profile').count(),
      0,
    );
    await open('/my-track');
    assert.equal(await el('.application-entry select').inputValue(), 'Applied');
    console.log(
      width,
      'profile matches, Tracker handoff and removal passed',
      matches,
    );
    await open('/');
    await press(btn('.feed-tabs', 'Deadlines'));
    const fixed = await count();
    if (!fixed) await press(btn('.feed-tabs', 'Latest'));
    await press(el('.feed-row .save-button[aria-pressed=false]').first());
    await press(btn('.feed-tabs', 'Latest'));
    await press(el('.feed-row .save-button[aria-pressed=false]').first());
    await open('/my-track');
    await press(el('.comparison > summary'));
    assert.equal(await el('.comparison th[scope=col]').count(), 2);
    const before = await el('.comparison th[scope=col]').first().innerText();
    await el('.compare-selects select').first().selectOption({ index: 2 });
    assert.notEqual(
      await el('.comparison th[scope=col]').first().innerText(),
      before,
    );
    await fit();
    await shot('comparison');
    await press(el('.comparison > summary'));
    if (fixed) {
      const calendar = el('.application-entry a[download]').first();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        press(calendar),
      ]);
      assert.match(download.suggestedFilename(), /\.ics$/);
      const text = await readFile(await download.path(), 'utf8');
      assert.match(text, /DTSTART;VALUE=DATE:\d{8}\r\n/);
      assert.match(text, /URL:https:\/\/stemtrack.org\/opportunities\//);
    }
    console.log(width, 'compared saved listings; calendar tested:', fixed > 0);
    await open('/industries');
    await el('.sector-controls select').first().selectOption('Engineering');
    await el('.sector-controls select').last().selectOption('Build & Engineer');
    await press(el('.sector-grid summary').first());
    await el('.sector-grid details[open] a').first().waitFor();
    await fit();
    await open('/companies');
    const positions = el('a.vacancy-link').first();
    const expected = parseInt(await positions.innerText());
    await press(positions);
    await page.waitForFunction(
      (n) =>
        parseInt(
          document.querySelector('.catalogue-count-change')?.textContent,
        ) === n,
      expected,
    );
    console.log(width, 'filtered career paths and employer links passed');
    await open('/games');
    const day = utcDay();
    const board = relayBoard(day);
    await press(el('.game-relay'));
    await press(btn('.puzzle-content', 'Start timed round'));
    await press(btn('.puzzle-content', 'Hint (unranked)'));
    await el('.nudge').waitFor();
    await shot('circuit');
    for (let i = 0; i < 16; i++) {
      let tile = board.tiles[i];
      while (tile !== board.solution[i] && (await el('.circuits').count())) {
        await press(el('.circuits button').nth(i));
        tile = rotate(tile);
      }
    }
    await el('.win').waitFor();
    await press(btn('.win', 'Play a practice round'));
    await el('.circuits').waitFor();
    await close();
    await press(el('.game-sum'));
    await press(btn('.puzzle-content', 'Start timed round'));
    await el('.arithmetic').waitFor();
    for (let n = 0; n < 5; n++) {
      const round = sprint(day, n);
      assert((await el('.arithmetic').innerText()).includes(round.question));
      for (const digit of String(round.answer))
        await press(btn('.arc-keys', digit));
      await el('.puzzle-stats')
        .getByText(n + 1 + ' correct')
        .waitFor();
      if (n === 1) await shot('sum');
    }
    await el('.win').waitFor({ timeout: 65000 });
    await el('.win').getByText('5 correct').waitFor();
    await close();
    await open('/games');
    assert.match(await el('.game-total').innerText(), /^2\/3/);
    assert.equal(
      await el('.game-launch').filter({ hasText: 'Solved today' }).count(),
      2,
    );
    await shot('daily');
    await fit();
    assert.deepEqual(errors, []);
    console.log(
      width,
      'both daily games completed, progress and practice verified, no browser errors',
    );
  } catch (e) {
    console.error(width, page.url(), errors.slice(0, 2));
    await shot('error');
    throw e;
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([1440, 390].map(run));
} finally {
  await browser.close();
}
