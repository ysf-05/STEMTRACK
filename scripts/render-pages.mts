// Compile public, user-independent HTML with the same Vinext runtime as production.
// No job records, credentials, monitoring status or browser preferences belong in these files.
import { unstable_dev } from 'wrangler';
import { companies } from '../data/companies.ts';
import { industriesV2 } from '../data/industries.ts';
import { careersV2 } from '../data/careers.ts';
import { insightsV2 } from '../data/insights.ts';
import { dirname } from 'node:path';
import { readFile, writeFile, appendFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const config = 'dist/server/wrangler.json';
const built = JSON.parse(await readFile(config, 'utf8'));
if (built.vars?.STEMTRACK_OPPORTUNITY_SOURCE === 'supabase') {
  const paths = [
    '/',
    '/opportunities',
    '/industries',
    '/companies',
    '/my-track',
    '/personalise',
    '/about',
    '/methodology',
    '/privacy',
    '/contact',
    '/games',
    '/insights',
    ...companies.map((x) => '/companies/' + x.slug),
    ...industriesV2.map((x) => '/industries/' + x.slug),
    ...careersV2.map((x) => '/careers/' + x.slug),
    ...insightsV2.map((x) => '/insights/' + x.slug),
  ];
  const local = await unstable_dev('dist/server/index.js', {
    config,
    local: true,
    persist: false,
    port: 0,
    inspect: false,
    logLevel: 'error',
    bundle: false,
    vars: {
      STEMTRACK_OPPORTUNITY_SOURCE: 'static',
      SUPABASE_PUBLISHABLE_KEY: '',
      SUPABASE_URL: '',
    },
    experimental: {
      disableExperimentalWarning: true,
      disableDevRegistry: true,
      watch: false,
      liveReload: false,
    },
  });
  const pages = [];
  try {
    for (const path of paths) {
      const res = await local.fetch(path);
      assert.equal(res.status, 200, path);
      // React emits a low-priority preload for the bootstrap module. On these
      // static pages this is the only script that can activate the controls.
      const html = (await res.text()).replace(
        /(<link rel="modulepreload" fetchpriority=")low(" href="\/_next\/static\/chunks\/index-[^"]+\.js")/i,
        '$1high$2',
      );
      assert(
        html.includes('</html>') && html.includes('rel="canonical"'),
        path,
      );
      assert(!res.headers.has('set-cookie'), path);
      assert(
        !html.includes('sb_publishable_') && !html.includes('publicProjection'),
        path,
      );
      assert(
        !html.includes('localhost:') && !html.includes('127.0.0.1:'),
        path,
      );
      pages.push({ path, html });
    }
  } finally {
    await local.stop();
  }
  for (const { path, html } of pages) {
    await mkdir(dirname('dist/client' + path), { recursive: true });
    await writeFile(
      'dist/client' + (path === '/' ? '/index' : path) + '.html',
      html,
    );
  }
  await appendFile(
    'dist/client/_headers',
    [
      '',
      'https://:worker.:account.workers.dev/*',
      '  X-Robots-Tag: noindex',
      ...['/ridge.webp', '/switchbacks.webp', '/favicon.svg', '/favicon.ico'].flatMap(
        (path) => [path, '  Cache-Control: public, max-age=86400'],
      ),
      '',
    ].join('\n'),
  );
  console.log('Prepared ' + pages.length + ' catalogue-free static pages.');
}
