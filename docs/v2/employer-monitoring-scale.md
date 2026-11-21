# Employer monitoring at scale

On 21 November 2026, production used the Supabase public projection. It showed 170 current opportunities from 187 public rows before this work. Production had neither the private feed-state table nor the source-to-listing link table. The only existing GitHub scheduler was a staging observation collector. GitHub returned an empty workflow run list and did not expose a staging environment secret list. The catalogue therefore depended on manually releasing batches.

The live baseline checked all 72 boards and retrieved 41,946 published posting observations. Board IDs were deduplicated within each feed. Cross-board duplicates are checked again during publication. There were 48 SmartRecruiters, 12 Ashby, 10 Greenhouse and two Lever boards. The early-career screen marked 40,123 postings as outside its queue. Other triage outcomes included 1,090 awaiting stronger STEM evidence, 394 awaiting eligibility review, 224 awaiting location evidence, 90 priority university candidates, 13 policy reviews and 12 probable exclusions. Triage does not certify a listing. Feeds that exceed their safety limits or fail pagination reconciliation are incomplete and cannot be used as closure evidence.

## Source approval

The independent discovery workflow fetches approved employer career pages once a week, identifies stable identifiers from their public recruitment links, and checks previously unseen supported feeds. Its artifact contains employer ownership evidence, provider, candidate board ID, feed health and shortlist size. It queues unsupported platforms for review without guessing IDs or bypassing blocked pages. Confirm ownership and relevance and record approved boards in the JSON registry. Existing domain definitions and the editorial rules still apply. A new employer also needs an employer-directory entry. The first approvals were the official Workable boards for Cambridge GaN Devices and Neutreeno. Workable publishes vacancy descriptions through its unauthenticated accounts endpoint. Its board identity and exact application link must agree with the published job ID. [Workable public jobs documentation](https://help.workable.com/hc/en-us/articles/115012771647-Using-the-Workable-API-to-create-a-careers-page)

## Catalogue refresh

The self-contained sync command reuses the existing feed adapters, conservative role review, transactional publication checks and site projection. The scheduled workflow starts daily at 04:17 UTC once enabled on the default branch. Its GitHub environment supplies the connection out of band. The connection is restricted to the selected project and uses verified TLS. Routine board failures are recorded and other sources continue. Same-name vacancies with uncertain eligibility, role changes or ambiguous deadlines remain in review. A missing listing is checked again at least a day later and, where supported, its authoritative detail endpoint must confirm closure. On providers without that endpoint, the stale listing is withheld from active discovery and stays in the review history. A published vacancy is adopted into monitoring only after fresh evidence matches the existing listing. Existing IDs are retained.

```sh
node scripts/opportunities/discover-boards.mjs
STEMTRACK_LOCAL_CATALOGUE_DIRECTORY=artifacts/backfill/automation-example node scripts/opportunities/local-backfill.mjs sync local graphcore-early edf-uk
node scripts/opportunities/sync-report.mjs artifacts/source-sync/refresh.ndjson
```

The workflow uploads its per-source log and a structured summary, including starts, successful refresh times, volumes, publication and retirement counts, review reasons, and country, industry and stage breakdowns. Pass multiple run logs to the report in chronological order to compare runs.

Hosted staging has the source lifecycle and availability schema. Anonymous catalogue reads remain available, with private source links inaccessible. To enable a hosted run, configure the environment secret `STEMTRACK_CATALOGUE_DATABASE_URL` for staging and dispatch the workflow from GitHub. The current adapter expects the designated project's PostgreSQL admin connection. Before activating production, review the publisher access scope, apply the two versioned source SQL files to production and verify the staging run and its reports. Put the production connection in the GitHub production environment, then set `STEMTRACK_PRODUCTION_SYNC_ENABLED=true`. No production scheduler has been provisioned or verified. [GitHub scheduled workflow behaviour](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule)

## Live run and public release

| Measure | Before | After |
|---|---:|---:|
| Employer boards that completed a live check | 72 | 74 |
| Distinct employers | 71 | 73 |
| ATS adapters | 4 | 5 |
| Public active opportunities | 170 | 206 |
| Public UK opportunities | 59 | 73 |
| Public undergraduate-accessible opportunities | 78 | 97 |

The end-to-end local command fetched 41,955 observations across all 74 boards. It picked 819 for detailed review, ran transactional publication, and reopened the same PostgreSQL database with 201 active listings. An earlier five-board run published 39 of those records from live feeds. The full follow-up run published 149 into the isolated catalogue, including many already present in production. The new Workable boards returned 11 observations between them with zero eligible matches. One net-new candidate matched an existing production record, leaving 36 unique additions. Hosted staging accepted them in a rollback rehearsal before the production transaction. The live explorer and UK filter returned HTTP 200 and showed 206 and 73 respectively. The anonymous Supabase feed returned 223 public records, including records outside active discovery.

Detailed outcomes included 209 qualification, 153 technical duties, 115 identity or public activity, 74 policy or intake, 26 deadline, 18 programme and 14 commercial review events. There were 15 duplicates and six location projection holds. No feed failed its completeness check and no explicit closure was confirmed in this run. The existing tests cover withdrawal, repeated feed absence, delayed confirmation and mass-removal protection. The principal measured limit remains the 819 of 41,955 postings reaching detailed review, along with the supply of suitable employer boards. The 150-board and 500-listing targets remain open. Neither a live production workflow run nor a scheduler credential is in place.

[Live UK filter](https://stemtrack.org/opportunities?location=GB) · [Bosch engineering placements board](https://careers.smartrecruiters.com/BoschGroup)
