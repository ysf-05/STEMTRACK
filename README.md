# STEMTRACK

[Explore STEMTRACK](https://stemtrack.org/) · [Browse the Tracker](https://stemtrack.org/opportunities)

Find internships, research placements and graduate roles by discipline, career path and location. Explore employers, save opportunities and manage applications in My Track. Preferences and saves stay in the current browser.

## Run locally

Use Node.js 24.18.0 and pnpm 11.19.0 as pinned in this repository. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by the server. No production credentials are needed. The default development catalogue uses a historical snapshot. Check the employer’s application page for current availability and eligibility.

## How the catalogue works

The deployed Tracker reads the public catalogue from Supabase through a Cloudflare Worker. The Worker can reuse a validated snapshot for six hours. A separate scheduled GitHub Actions workflow checks registered employer sources and flags uncertain changes for review.

The original workbook and generated review records are historical import fixtures. They include editorial decisions and a held record. The website uses the public projection. See the [employer sync guide](docs/v2/employer-connected-opportunities.md) and [content policy](docs/opportunity-content-policy.md).

## Contributing

The interface uses React, TypeScript, Tailwind and Vinext. Routes live in `app/`, feature components in `components/`, structured content in `data/` and application logic in `lib/`.

Run these checks before submitting a change.

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

For the browser audit, start a local production Worker with `pnpm start`, then run `BASE_URL=<worker-url> pnpm test:playwright` in another terminal.

Use synthetic examples for bug reports. Keep credentials, database exports, applicant information and new editorial review files out of commits, issues and pull requests. Use ignored local files for configuration and `artifacts/` for review output.
