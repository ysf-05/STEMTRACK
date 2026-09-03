# Changed files

## Import and schema

- `data/types.ts` — canonical opportunity fields and controlled unions.
- `lib/opportunities/schema.ts` — schema version, controlled values, URL checks and central publication rule.
- `scripts/opportunities/importer.ts` — XLSX/CSV parsing, validation, normalisation, identity, duplicate checks and generated outputs.
- `scripts/opportunities/cli.ts` — validate, dry-run and write interface.
- `data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx` — immutable imported source copy.
- `data/generated/*.json` — review data, public projection, import metadata and employer source registry.
- `lib/opportunities/repository.ts` — local repository/data adapter.
- `data/opportunities.ts` — compatibility export pointing at the repository.

## Product integration

- `data/taxonomies.ts` — three exact new opportunity types and stage-aware choices.
- `lib/preferences.ts` — persistence/migration support for the new types.
- `lib/filters.ts` — correct Fixed/Rolling/Not stated behavior and `dateAdded` sorting.
- `lib/opportunity-presentation.ts` — central gate use, concise location display and deadline formatting.
- `components/home/Home.tsx` — real, non-featured seed fallback for the current-opportunity module.
- `components/opportunities/OpportunityCard.tsx` — natural unstated format/pay rendering.
- `components/opportunities/OpportunityDetail.tsx` — accurate deadline, format, start/duration and guarded Apply behavior.
- `components/opportunities/OpportunityFilters.tsx` — complete controlled types/years and corrected statuses.
- `data/insights.ts` — related opportunity references updated from removed demo IDs to real records.

## Tests and operations

- `tests/fixtures/STEMTRACK_Real_Opportunities_Seed_v1.xlsx` — safe integration fixture derived exactly from the supplied workbook.
- `tests/opportunities-import.test.mjs` — importer, schema, gate and output tests.
- `tests/real-opportunities-playwright.mjs` — targeted real-data UI, privacy, Apply, responsive and screenshot checks.
- `tests/stemtrack.test.mjs` — existing expectations updated from demo data to real data.
- `tests/playwright-audit.mjs` — existing detail/metadata checks updated for real records.
- `package.json`, `pnpm-lock.yaml` — import/audit scripts and the development-only XLSX parser.
- `docs/opportunity-import.md`, `docs/opportunity-content-policy.md` — operating and policy documentation.
- `reports/real-opportunities/**` — reports, browser outputs and screenshots.

