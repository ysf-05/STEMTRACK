# STEMTRACK

**Find STEM internships, research placements and graduate roles that fit your degree.**

[![Build and tests](https://github.com/ysf-05/STEMTRACK/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ysf-05/STEMTRACK/actions/workflows/ci.yml)
[![MIT licence for code](https://img.shields.io/badge/code-MIT-23624b)](#licence)
[![Release v0.1.0](https://img.shields.io/badge/release-v0.1.0-214339)](https://github.com/ysf-05/STEMTRACK/releases/tag/v0.1.0)

[**Open STEMTRACK ↗**](https://stemtrack.org/) · [Browse roles](https://stemtrack.org/opportunities) · [Find my path](https://stemtrack.org/personalise) · [Play the Arcade](https://stemtrack.org/games) · [Run locally](#run-locally)

[![Discover with the mountain workspace, an employer mix of recent opportunities and three daily puzzles](docs/screenshots/discover.webp)](https://stemtrack.org/)

A chemistry student searching for “chemist” might miss a battery placement or a semiconductor research internship. Explore [advanced materials](https://stemtrack.org/industries/advanced-materials) by subject, see [who’s hiring](https://stemtrack.org/companies), then check the degree and study-year requirements on each role.

## From degree to interview

1. **[Path Finder](https://stemtrack.org/personalise)** uses your study stage, subject, working style and location preferences to suggest careers and openings.
2. **[Tracker](https://stemtrack.org/opportunities?sort=mix)** lets you filter by eligibility and country. Employer mix brings different companies to the top. Switch to Latest or Deadlines when timing matters.
3. **[My Track](https://stemtrack.org/my-track)** keeps your shortlist, application stages and notes in this browser. Compare two roles side by side or add a confirmed deadline to your calendar.

<p align="center">
  <a href="docs/screenshots/path-finder.webp"><img width="32%" src="docs/screenshots/path-finder.webp" alt="Choosing a penultimate undergraduate year in Path Finder"></a>
  <a href="docs/screenshots/tracker.webp"><img width="32%" src="docs/screenshots/tracker.webp" alt="Saving the US Tenstorrent software internship from two country-specific results"></a>
  <a href="docs/screenshots/my-track.webp"><img width="32%" src="docs/screenshots/my-track.webp" alt="The saved Tenstorrent role at the Interviewing stage in My Track"></a>
</p>

No account required. Saving a role never submits an application. Apply through the employer’s own page.

## A daily break in the Arcade

[Play today’s puzzles ↗](https://stemtrack.org/games) · New puzzles arrive at midnight UTC. Practise any time without changing your streak.

<p align="center">
  <a href="docs/screenshots/circuit.webp"><img width="32%" src="docs/screenshots/circuit.webp" alt="Circuit with six of sixteen tiles connected"></a>
  <a href="docs/screenshots/sum-sprint.webp"><img width="32%" src="docs/screenshots/sum-sprint.webp" alt="Sum Sprint with a timed arithmetic question and number pad"></a>
  <a href="docs/screenshots/signal-lock.webp"><img width="32%" src="docs/screenshots/signal-lock.webp" alt="Signal Lock showing which digits in the first guess belong in other positions"></a>
</p>

**Circuit** asks you to connect all 16 tiles. **Sum Sprint** gives you 60 seconds to solve as many sums as you can. **Signal Lock** gives you a clue for each digit you try.

## How listings stay current

- **Source checks.** A daily [GitHub Actions workflow](.github/workflows/opportunity-catalogue-sync.yml) checks employer recruitment boards independently of website deployments. The importer checks eligibility, location, duplicate records and application links.
- **Missing roles.** A failed request cannot close a listing. The system retries, warns students about unconfirmed openings and holds uncertain changes for review. A saved role can still be tracked after it leaves discovery.
- **Live status.** Open the status panel in Tracker to see the last successful sync and source coverage. Live requires a full production sync within 36 hours and at least 95% coverage. Individual openings can change between checks. Confirm availability on the employer’s site.

[Verification policy](https://stemtrack.org/methodology) · [Source adapters](docs/v2/employer-connected-opportunities.md) · [Freshness rules](docs/v2/daily-opportunity-quality.md) · [Employer mix](docs/v2/employer-diversity.md)

## Run locally

Use Node.js 24.18.0 and pnpm 11.19.0. The default development catalogue is a historical snapshot. You can run the site without cloud credentials.

```sh
git clone https://github.com/ysf-05/STEMTRACK.git
cd STEMTRACK
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by the server.

<details>
<summary><strong>Architecture and contributor checks</strong></summary>

The React and TypeScript interface uses Vinext and Tailwind CSS. The production build renders common pages ahead of time. JavaScript loads the validated public catalogue on demand and can reuse it across page visits. Individual job pages still render on the server.

| Area | Code |
| --- | --- |
| Pages, filters and application tracking | [app](app), [components](components) and [hooks](hooks) |
| Subject matching and recommendations | [lib](lib) and [data](data) |
| Employer feeds, eligibility checks and lifecycle rules | [scripts/opportunities](scripts/opportunities) |
| Supabase projection and Cloudflare cache | [lib/opportunities](lib/opportunities) and [worker.ts](worker.ts) |
| Daily puzzles | [Game logic](lib/daily-games.ts) and [Arcade interface](components/games) |

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build:cloudflare
```

[CI](.github/workflows/ci.yml) runs these checks on pull requests and pushes to main. It uses local fixtures, in-memory Postgres and an offline build. It has no production database access or deployment step.

For a browser check with Chrome installed, run `BASE_URL=http://localhost:3000 node tests/wayfinding-playwright.mjs` against a running site with an active catalogue. Substitute the actual local URL. The [deployment guide](docs/deployment.md) covers the production catalogue and navigation regression checks.

Use synthetic examples in bug reports. Keep credentials, database exports, applicant information and editorial review files out of commits, issues and pull requests.

</details>

## Licence

The [MIT licence](LICENSE) covers the original STEMTRACK source code only. It excludes the STEMTRACK name, logo, artwork, screenshots, video, editorial content and datasets. Employers and other third parties retain the rights to their own material.
