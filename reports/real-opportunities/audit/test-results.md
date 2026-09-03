# Test results

Final verification date: 2026-09-03.

| Check | Command | Result |
| --- | --- | --- |
| Workbook validation | `pnpm validate:opportunities data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx` | Pass — 31 rows, 0 errors, 12 warnings |
| Import dry-run | `pnpm import:opportunities data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx` | Pass — no files written |
| Import/write | `pnpm import:opportunities data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx --write` | Pass — four generated artifacts |
| Unit/integration tests | `pnpm test` | Pass — 38/38 |
| TypeScript | `pnpm typecheck` | Pass |
| Lint | `pnpm lint` | Pass |
| Production build | `pnpm build` | Pass |
| Targeted real-data Playwright | `pnpm test:real-opportunities` | Pass — 7/7, 17 screenshots, 0 diagnostics |
| Full Playwright regression | `pnpm test:playwright` | Pass — 23/23 |
| Route crawler | Included in full Playwright audit | Pass — 171 routes |
| Console diagnostic sweep | Both Playwright suites | Pass — 0 diagnostics |
| Horizontal overflow | Targeted and responsive suites | Pass at desktop/mobile production viewports |

Importer integration coverage includes the attached XLSX fixture, equivalent CSV input, deterministic IDs/slugs, all-sheet checks, taxonomy checks, Excel/CSV date handling, duplicate identities, invalid URLs, malformed locations, contradictory publish flags, public projection privacy, source registry output, held-record exclusion, all-region coverage and all-industry coverage.

Production-like preview: `http://localhost:8790` during QA. No deployment or publication occurred.

