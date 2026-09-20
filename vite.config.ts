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

export default defineConfig(async () => {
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
    define: { 'process.env.STEMTRACK_DEPLOYMENT_ENV': JSON.stringify(process.env.STEMTRACK_DEPLOYMENT_ENV ?? 'preview') },
    css: { postcss: { plugins: [tailwindcss()] } },
    server: isCodexSeatbeltSandbox
      ? { watch: { useFsEvents: false, usePolling: true } }
      : undefined,
    plugins: [
      vinext(),
      sites(),
      cloudflare({
        viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
        config: { ...localBindingConfig, ...(source ? { vars: sourceBindings } : {}) },
      }),
    ],
  };
});
