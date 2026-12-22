# STEMTRACK deployment runbook

STEMTRACK is built with vinext and deployed to Cloudflare Workers. GitHub is the source of truth: feature branches create previews, and `main` is the production branch for `https://stemtrack.org`.

## A. Work locally

Install the versions declared by the repository, then start the development site:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Use the local address printed in the terminal. Local development does not publish anything.

## B. Run a production-like local preview

```sh
pnpm preview:production
```

This makes a production-mode vinext build and starts it with the local Cloudflare Workers runtime. Stop it with `Ctrl+C`. It does not deploy.

## C. Use Git branches safely

Start each change from the latest `main`, create a focused feature branch, make the change, and run the checks before pushing:

```sh
git switch main
git pull --ff-only
git switch -c feature/short-change-name
pnpm validate:opportunities
pnpm test
pnpm typecheck
pnpm lint
STEMTRACK_DEPLOYMENT_ENV=production pnpm build
pnpm deploy:cloudflare:dry-run
git push -u origin feature/short-change-name
```

Pushing the feature branch should create a Cloudflare preview. Merge the reviewed branch into `main`; pushing `main` should deploy the production Worker. Never force-push `main`.

## D. Cloudflare dashboard settings

In Cloudflare **Workers & Pages**, choose **Create application → Import a repository**, select `ysf-05/STEMTRACK`, and enter these exact values:

| Setting | Value |
| --- | --- |
| Worker name | `stemtrack` |
| Root directory | `.` |
| Production branch | `main` |
| Build command | `pnpm run build:cloudflare` |
| Production deploy command | `pnpm run deploy:cloudflare` |
| Non-production branch deploy command | `pnpm run deploy:cloudflare:preview` |
| Package manager | pnpm `11.19.0` |
| Node.js | `24.18.0` (also declared in `.node-version`) |

Add these non-secret **build variables** in both production and preview settings:

| Variable | Production value | Preview value |
| --- | --- | --- |
| `NODE_VERSION` | `24.18.0` | `24.18.0` |
| `PNPM_VERSION` | `11.19.0` | `11.19.0` |
| `STEMTRACK_DEPLOYMENT_ENV` | `production` | `preview` |

`STEMTRACK_DEPLOYMENT_ENV` controls indexing and whether the Tracker can display a production heartbeat as Live. Production stays indexable under the existing route rules; preview builds emit production canonicals and `noindex`. Cloudflare Workers Builds generates and manages its own deployment API token by default. Do not put an API token in Git or in a public build variable.

## E. First deployment and domain connection

Before connecting the domain, confirm the dashboard values above and let Cloudflare run the first build from `main`. Test the provided `workers.dev` address: open the homepage, navigation, search, an opportunity, Contact, `robots.txt`, and `sitemap.xml`.

Only after that test passes, add `stemtrack.org` as the Worker custom domain in Cloudflare. Keep the canonical host exactly `https://stemtrack.org`—do not configure `www` as an alternate canonical. Cloudflare will guide the DNS change; make it only after the preview is healthy.

For a local CLI deployment outside Workers Builds, authenticate with `wrangler login`, or store `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` only in a secure local/CI secret store. They are not application variables and must never be committed.

## F. Normal change-to-production workflow

The repeating workflow is:

```text
latest main → feature branch → test → push → preview → merge to main → automatic production deployment
```

Cloudflare branch previews use `wrangler versions upload` with the generated build configuration. This uploads an unpromoted version of the Worker and does not replace its production deployment. `deploy:cloudflare:preview` remains a compatibility alias for `upload:cloudflare:preview`; Cloudflare Git integration runs it after the preview build. `preview_urls: true` preserves version preview URLs. Preview builds point their canonical metadata at `https://stemtrack.org` and remain `noindex`; the production build remains indexable under its route rules.

## G. Secrets and generated files

Never put passwords, Cloudflare API tokens, GitHub credentials, personal authentication data, or future database secrets in source files, `wrangler.jsonc`, documentation, or committed `.env` files. Local `.env*`, build output, Wrangler state, dependencies, temporary reports, and root-level audit ZIP files are ignored by Git.

## H. Roll back a bad production change

Find the last known-good commit in GitHub or with `git log`. Create a new rollback commit rather than rewriting shared history:

```sh
git switch main
git pull --ff-only
git revert <bad-commit-id>
git push origin main
```

Cloudflare will build and deploy the reverted `main`. If several commits must be undone, ask a developer to review the exact range before reverting; do not force-push or reset the shared production branch.

## Keeping navigation within Worker limits

For Supabase builds, `scripts/render-pages.mts` runs the compiled Vinext application in local Wrangler with an isolated static source. Cloudflare serves the resulting public HTML from the static assets bundle. Keep this step in the build and leave assets ahead of Worker dispatch. Never bake the current listings, heartbeat or user state into those pages.

The interactive directory and filters use JavaScript. They fetch the validated public projection from `/api/catalogue` with a one-minute browser cache. The Tracker separately requests `/api/catalogue-health`. Games and informational pages only request job data when search opens. Individual vacancy URLs still render the requested role and canonical metadata on the server. The sitemap uses the current repository. Existing KV and edge refresh windows still control origin traffic.

Run `BASE_URL=http://127.0.0.1:8834 node tests/worker-navigation-playwright.mjs` against a compiled Supabase preview with a representative public fixture. This checks deep links, browser reuse, saved tools and an isolated failed read. On a public host the same test skips failure simulation. Verify the deployed site, the Workers Builds check and the Worker invocation outcomes for the deployed version. Static asset hits do not appear in Worker execution counts.
