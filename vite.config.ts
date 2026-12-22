import { sites } from '@openai/sites-vite-plugin';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/postcss';
import vinext from 'vinext';
import { defineConfig } from 'vite';
import hostingConfig from './.openai/hosting.json';

const SITE_CREATOR_PLACEHOLDER_DATABASE_ID =
  '00000000-0000-4000-8000-000000000000';

const { d1, r2 } = hostingConfig;

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === 'seatbelt';

const localBindingConfig = {
  main: 'worker.ts',
  d1_databases: d1
    ? [
        {
          binding: d1,
          database_name: 'site-creator-d1',
          database_id: SITE_CREATOR_PLACEHOLDER_DATABASE_ID,
        },
      ]
    : [],
  r2_buckets: r2
    ? [
        {
          binding: r2,
          bucket_name: 'site-creator-r2',
        },
      ]
    : [],
};

export default defineConfig(async ({command}) => {
  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= 'false';
  process.env.WRANGLER_LOG_PATH ??= '.wrangler/logs';
  process.env.MINIFLARE_REGISTRY_PATH ??= '.wrangler/registry';

  // Cloudflare Builds variables are not automatically Worker runtime bindings.
  // Only an explicitly selected source is copied into the generated, ignored
  // deployment config; no values are inlined into browser code.
  const source = process.env.STEMTRACK_OPPORTUNITY_SOURCE;
  if (source && !['static', 'supabase'].includes(source)) throw new Error('Invalid opportunity build source');
  if (source === 'supabase' && (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_'))) throw new Error('Supabase builds require URL and publishable key');
  const sourceBindings = source ? {
    STEMTRACK_OPPORTUNITY_SOURCE: source,
    STEMTRACK_OPPORTUNITY_FAILURE_POLICY: process.env.STEMTRACK_OPPORTUNITY_FAILURE_POLICY ?? 'error',
    ...(source === 'supabase' ? { SUPABASE_URL: process.env.SUPABASE_URL!, SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY! } : {}),
  } : {};

  return {
    // The heartbeat fixture uses production flags. Its dependency cache must
    // never evict files being served by the ordinary local development server.
    cacheDir: process.env.STEMTRACK_MONITOR_FIXTURE==='1' ? 'node_modules/.vite-heartbeat' : undefined,
    define: {
      'process.env.STEMTRACK_DEPLOYMENT_ENV': JSON.stringify(process.env.STEMTRACK_DEPLOYMENT_ENV ?? 'preview'),
      'process.env.STEMTRACK_BROWSER_CATALOGUE': JSON.stringify(command === 'build' && source === 'supabase' ? '1' : '0'),
      'process.env.STEMTRACK_ARCADE_ENABLED': JSON.stringify(command === 'serve' || process.env.STEMTRACK_ARCADE_D1_ID ? '1' : '0'),
    },
    css: { postcss: { plugins: [tailwindcss()] } },
    server: isCodexSeatbeltSandbox
      ? { watch: { useFsEvents: false, usePolling: true } }
      : undefined,
    plugins: [
      vinext(),
      sites(),
      cloudflare({
        viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
        config: { ...localBindingConfig,
          // The local database is emulated by Miniflare. A release must opt in explicitly.
          ...(process.env.STEMTRACK_ARCADE_D1_ID ? {ratelimits:[{name:'ARCADE_LIMIT',namespace_id:'61407',simple:{limit:40,period:60 as const}}]} : {}),
          d1_databases: [...localBindingConfig.d1_databases,
            ...(command === 'serve' || process.env.STEMTRACK_ARCADE_D1_ID ? [{
              binding: 'ARCADE_DB', database_name: 'stemtrack-arcade',
              database_id: process.env.STEMTRACK_ARCADE_D1_ID || '00000000-0000-4000-8000-000000000012',
            }] : []),
          ], ...(source ? { vars: sourceBindings } : {}) },
      }),
    ],
  };
});
