// Local-only production-shaped heartbeat fixtures. Never contact Supabase.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const root = process.env.AUDIT_DIR ?? 'artifacts/motion-polish';
const vitePort = process.env.MOTION_TEST_PORT ?? '8817';
const base = 'http://127.0.0.1:' + vitePort;
const { records } = JSON.parse(
  await readFile(
    new URL('../data/generated/public-opportunities.json', import.meta.url),
    'utf8',
  ),
);
await mkdir(root, { recursive: true });
let heartbeat = null;
const api = createServer((request, response) => {
  if (
    request.method !== 'POST' ||
    request.headers.apikey !== 'sb_publishable_motion_fixture'
  ) {
    response.writeHead(404).end();
    return;
  }
  response.setHeader('Content-Type', 'application/json');
  if (request.url === '/rest/v1/rpc/stemtrack_public_opportunities')
    response.end(JSON.stringify(records));
  else if (request.url === '/rest/v1/rpc/stemtrack_catalogue_health')
    response.end(JSON.stringify(heartbeat));
  else response.writeHead(404).end();
});
await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));

const child = spawn(
  'pnpm',
  ['exec', 'vite', '--host', '127.0.0.1', '--port', vitePort, '--strictPort'],
  {
    env: {
      ...process.env,
      STEMTRACK_MONITOR_FIXTURE: '1',
      STEMTRACK_DEPLOYMENT_ENV: 'production',
      STEMTRACK_OPPORTUNITY_SOURCE: 'supabase',
      SUPABASE_URL: 'http://127.0.0.1:' + api.address().port,
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_motion_fixture',
    },
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
let logs = '';
child.stdout.on('data', (chunk) => {
  logs += chunk;
});
child.stderr.on('data', (chunk) => {
  logs += chunk;
});

let browser;
function stopServer() {
  if (!child.pid || child.exitCode !== null) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

try {
  for (let attempt = 0; !logs.includes(base) && attempt < 160; attempt++) {
    assert.equal(child.exitCode, null, logs);
    await delay(250);
  }
  assert(logs.includes(base), logs);
  browser = await chromium.launch({
    executablePath:
      process.env.PLAYWRIGHT_CHROME_PATH ??
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  desktop.setDefaultNavigationTimeout(60_000);
  const monitor = desktop.locator('.catalogue-monitor');
  await desktop.goto(base + '/opportunities', {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  assert.equal(await monitor.getAttribute('data-monitor'), 'unconfigured');
  const pulse = (page) =>
    page.locator('.catalogue-monitor__dot').evaluate((dot) => {
      const ring = getComputedStyle(dot, '::after');
      return {
        name: ring.animationName,
        iterations: ring.animationIterationCount,
        duration: ring.animationDuration,
      };
    });
  assert.equal((await pulse(desktop)).name, 'none');

  const fresh = new Date(Date.now() - 60_000).toISOString();
  heartbeat = {
    environment: 'production',
    lastAttemptAt: fresh,
    lastSuccessAt: fresh,
    sourceCount: 100,
    successfulSources: 95,
  };
  await desktop.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  assert.equal(await monitor.getAttribute('data-monitor'), 'live');
  assert.deepEqual(await pulse(desktop), {
    name: 'monitor-pulse',
    iterations: 'infinite',
    duration: '2s',
  });
  const ringOpacity = () =>
    desktop
      .locator('.catalogue-monitor__dot')
      .evaluate((dot) => Number(getComputedStyle(dot, '::after').opacity));
  const firstOpacity = await ringOpacity();
  await desktop.waitForFunction((initial) => {
    const dot = document.querySelector('.catalogue-monitor__dot');
    return (
      Math.abs(Number(getComputedStyle(dot, '::after').opacity) - initial) >
      0.04
    );
  }, firstOpacity);
  await monitor.locator('summary').press('Enter');
  assert(
    await monitor
      .getByText('95 of 100 sources reached successfully')
      .isVisible(),
  );
  assert(
    await monitor
      .getByText('Last successful sync', { exact: false })
      .isVisible(),
  );
  await desktop.screenshot({ path: root + '/tracker-live-fixture.png' });

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 850 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  await mobile.goto(base + '/opportunities', {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  assert.equal(
    await mobile.locator('.catalogue-monitor').getAttribute('data-monitor'),
    'live',
  );
  await mobile.locator('.catalogue-monitor summary').tap();
  assert(
    await mobile
      .getByText('95 of 100 sources reached successfully')
      .isVisible(),
  );
  assert.equal((await pulse(mobile)).name, 'none');

  heartbeat = { ...heartbeat, lastAttemptAt: new Date().toISOString() };
  await desktop.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  assert.equal(await monitor.getAttribute('data-monitor'), 'delayed');
  heartbeat = { ...heartbeat, lastAttemptAt: fresh, successfulSources: 94 };
  await desktop.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  assert.equal(await monitor.getAttribute('data-monitor'), 'delayed');
  assert.equal((await pulse(desktop)).name, 'none');
  heartbeat = {
    ...heartbeat,
    successfulSources: 100,
    lastSuccessAt: new Date(Date.now() - 37 * 3600_000).toISOString(),
  };
  await desktop.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  assert.equal(await monitor.getAttribute('data-monitor'), 'delayed');

  heartbeat = {
    ...heartbeat,
    lastSuccessAt: new Date(Date.now() - 36 * 3600_000 + 60_000).toISOString(),
  };
  heartbeat.lastAttemptAt = heartbeat.lastSuccessAt;
  await desktop.clock.install();
  await desktop.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  assert.equal(await monitor.getAttribute('data-monitor'), 'live');
  await desktop.clock.fastForward(61_000);
  await monitor.and(desktop.locator('[data-monitor=delayed]')).waitFor();
  assert.equal((await pulse(desktop)).name, 'none');
  console.log(
    'Monitoring interactions passed: live, delayed, unconfigured, expiry and reduced-motion.',
  );
} finally {
  await browser?.close();
  stopServer();
  api.close();
}
