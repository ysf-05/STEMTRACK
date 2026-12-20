# STEMTRACK

**Where could your STEM degree take you?** Explore careers by subject, find internships and research placements, and follow your applications from first save to offer.

[Open STEMTRACK](https://stemtrack.org/) · [Find my path](https://stemtrack.org/personalise) · [Browse opportunities](https://stemtrack.org/opportunities) · [Run locally](#run-locally)

[![STEMTRACK Discover in dark mode with a career search, four shortcuts and recent opportunities in engineering and technology](docs/screenshots/discover.png)](https://stemtrack.org/)

## From degree to shortlist

For a chemistry student, a search for “chemist” can miss work in batteries, semiconductors and medical devices. Start with [Advanced Materials](https://stemtrack.org/industries/advanced-materials) to see where chemistry overlaps with physics and engineering, then explore [employers](https://stemtrack.org/companies) hiring in those fields.

<p align="center">
  <a href="docs/screenshots/path-finder.png"><img width="32%" src="docs/screenshots/path-finder.png" alt="Path Finder with Undergraduate selected"></a>
  <a href="docs/screenshots/tracker.png"><img width="32%" src="docs/screenshots/tracker.png" alt="Saving a UK Atomic Energy Authority placement in the Tracker"></a>
  <a href="docs/screenshots/my-track.png"><img width="32%" src="docs/screenshots/my-track.png" alt="The same placement marked Interviewing in My Track"></a>
</p>

1. **[Path Finder](https://stemtrack.org/personalise)** — Choose your study stage, subject and preferred locations.
2. **[Tracker](https://stemtrack.org/opportunities)** — Filter by eligibility and save a role to your shortlist.
3. **[My Track](https://stemtrack.org/my-track)** — Change the stage from **Interested** to **Interviewing**. Reload to see the saved stage.

No account required. Your shortlist and preferences stay in this browser.

## How a vacancy reaches the Tracker

1. **Discover.** A scheduled GitHub Actions workflow checks employer recruitment boards independently of website releases.
2. **Verify.** The importer checks role details, eligibility, location and application links. Ambiguous changes and unexpected mass removals go to review.
3. **Publish.** A Cloudflare Worker serves public listings from Supabase and can reuse a validated snapshot for six hours.

The Tracker’s **Live** indicator describes the last full sync. It requires at least 95% source coverage within 36 hours. Check the employer’s application page for current availability and deadlines.

[Verification methodology](https://stemtrack.org/methodology) · [Employer sync guide](docs/v2/employer-connected-opportunities.md) · [Editorial policy](docs/opportunity-content-policy.md)

## Run locally

Use Node.js 24.18.0 and pnpm 11.19.0. The default development catalogue uses a historical snapshot and requires no credentials.

```sh
git clone https://github.com/ysf-05/STEMTRACK.git
cd STEMTRACK
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by the server. The original workbook and generated review records are import fixtures. The website reads only the public fields.

<details>
<summary><strong>Project structure and contributor checks</strong></summary>

The interface uses React, TypeScript, Tailwind and Vinext.

| Directory | What lives here |
| --- | --- |
| [app](app) and [components](components) | Routes, navigation and feature interfaces |
| [data](data) | Careers, industries, employers and catalogue fixtures |
| [lib](lib) | Search, recommendations, preferences and catalogue access |
| [scripts/opportunities](scripts/opportunities) | Source adapters, verification and synchronisation |
| [tests](tests) | Behaviour, data integrity and browser checks |

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

For the browser audit, start a local production Worker with `pnpm start`, then run `BASE_URL=<worker-url> pnpm test:playwright` in another terminal.

Use synthetic examples in bug reports. Keep credentials, database exports, applicant information and new editorial review files out of commits, issues and pull requests. Use ignored local files for configuration and `artifacts/` for review output.

</details>
