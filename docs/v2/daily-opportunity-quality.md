# Daily employer checks and opportunity quality

## Read-only audit on 22 December 2026

The [last inspected production run](https://github.com/ysf-05/STEMTRACK/actions/runs/50793824489) received 37,881 postings. It inspected 773 in detail, confirmed 30 application routes, refreshed 26 existing listings and added zero. Four of 95 boards tripped the disappearance safeguard. Leave Veolia, UKAEA, ServiceNow and Graphcore Early Careers in review until a healthy inventory or an operator confirms the change. The heartbeat qualified at 91/95 despite the failed job. That measures board coverage, not listing freshness.

The public snapshot had 197 current opportunities including 95 undergraduate-accessible ones. Of 170 last checked more than 30 days earlier, some may still be open. Only 28 of 197 were bound to automatic upkeep. Of the 169 unbound records, 155 matched a registered platform and 154 had matching stored posting IDs. Neither match constitutes verification. The other 14 came from five curated sources.

## What runs

- **Daily at 04:17 UTC on main.** Use the existing workflow, lease and publication gates. The registry grew from 95 to 100 complete-board sources. Force detail checks for existing requisitions even if their titles have changed. Adopt an old record only after the application and role facts pass the refresh gate. Commit the observation, existing-record refresh and recovered links atomically. Retain approved copy, IDs and slugs. Give published jobs priority for the eight bounded direct closure checks per source.
- **Every two UTC days per Workday employer.** The optional search step is disabled. When enabled it rotates Airbus, Johnson Matthey, Stryker and Biogen. Recheck the official employer link and reviewed robots rules. Check existing requisitions directly and search the seven launch countries for additions. Hold blocked, untranslated or inconsistent records. Require a matching tenant, posting ID, posted and canApply flags and a reachable application page. Search omission never proves closure. Only full board runs affect the Live indicator.
- **University and manually reviewed sources.** A full run probes older, unbound records on five allowlisted source hosts. A reachable page can still advertise a closed programme. Probes alone never extend a verification date. Without fresh editorial evidence these listings also age out of discovery. New unstructured sources still need review.
- **Tags.** The same intake rules supply discipline, industry, programme, eligible stages, exact country, role category and explicit work format. Only new records receive generated tags. A software internship in pharma can carry Computer Science, Technology & AI and Pharmaceuticals. Preferred degrees alone do not add an eligibility route. Evergreen adverts, school-only and ambiguous routes, finance, excluded activities and unclear deadlines do not pass automatic publication.
- **Unconfirmed listings.** Two unsuccessful checks at least 12 hours apart start one seven-day warning. Further failures cannot extend the deadline. The public RPC then returns review, preserving details and saves. A stalled retry also leaves discovery seven days after the first failure. A fresh positive check clears the warning. Explicit deadlines, confirmed closures and substantive conflicts take precedence. Two complete absences at least 24 hours apart plus a direct authoritative negative response remain necessary for absence-based closure.

## Production results on 22 December

| Production run | Postings | Detail checks | Published additions | Postgres output |
|---|---:|---:|---:|---:|
| [Five boards](https://github.com/ysf-05/STEMTRACK/actions/runs/50946089055) | 491 | 109 | 24 | 4.40 MB |
| [Full run before adding the last three boards](https://github.com/ysf-05/STEMTRACK/actions/runs/50946335414) | 38,160 | 702 | 0 | 38.31 MB |
| [Three university boards](https://github.com/ysf-05/STEMTRACK/actions/runs/50947748240) | 90 | 85 | 43 | 3.58 MB |
| [Workday searches](https://github.com/ysf-05/STEMTRACK/actions/runs/50948056342) | 0 | 0 | 0 | 0.88 MB |
| [Seven-board retry](https://github.com/ysf-05/STEMTRACK/actions/runs/50948612177) | 169 | 28 | 3 | 3.73 MB |

These runs overlap. The first full run read the earlier large state once. It refreshed 36 listings, reached 93 of 97 boards and quarantined Veolia, UKAEA, ServiceNow and Graphcore Early Careers. The public heartbeat recorded 01:48 UTC. Only complete-catalogue runs count. The current 100-board registry still needs its first scheduled run.

The post-run public query returned **257 active**, **131 undergraduate-accessible** and **94 checked in seven days**. Seventy additions had distinct application URLs and current checks, including 43 undergraduate routes. Ten existing listings left active discovery for review. No IDs were deleted. A first inconclusive check affected 171 visible listings, including eight that also had recent successful checks. The warning period can substantially reduce the visible total. Assess growth using current verification alongside gross additions.

- [Astera Labs](https://www.asteralabs.com/careers/) supplied 36. Its [student board](https://job-boards.greenhouse.io/asteraearlycareer2027) shared 16 departments, five offices and four custom metadata IDs with the employer-linked primary board. Validate the board name and field IDs on every run. NCG is the employer’s label for a new college graduate. Require degree and duties evidence on the requisition.
- [Tenstorrent](https://tenstorrent.com/en/university) supplied ten. Its university page links directly to the board. Three records initially failed the file-time freshness check despite successful retrieval. Hosted batches now carry the current details in memory. A missing detail cannot be filled from an older file. The repeat recovered all three and updated the original seven.
- [Formlabs](https://careers.formlabs.com/internships/) shared eight internal job IDs, six department IDs and the Somerville office with its main board. Eleven internships lacked sufficient study-level evidence. None went public.
- [PhysicsX](https://www.physicsx.ai/careers) supplied 13, SharkNinja nine, Cambridge Consultants one and Helion one. Figma yielded no approved additions. The high initial yield on student boards is a first intake, not a daily forecast.

## Operating limits

- Keep `STEMTRACK_PRODUCTION_SYNC_ENABLED=true` on main. Keep `STEMTRACK_EMPLOYER_SEARCH_ENABLED=false` while the four Workday robot policy checks cannot be verified on the hosted runner. Local results alone do not justify enabling them. Keep blocked forms out of automatic publication. A denial or rate limit pauses further form probes on that board for the run.
- Retain complete board membership as IDs. Carry detailed observations for candidates, public jobs and review decisions. Old revisions remain in private audit storage. The JSON state read fell from 36.085 MB to 1.989 MB across the expanded registry. Recheck rejected, unchanged and unpublished candidates after 48 hours. New, changed and monitored roles bypass that delay. A single SELECT loads each board and its publication links. Repeated duplicate checks transfer only changed review bodies.
- The public Worker shares validated data across locations via KV. Edge and shared caches respect the same capture time. Refresh after three hours. Fall back for up to 24 hours on failure. Share a ten-minute pause on project-wide HTTP 402. Never store private review content in KV.
- Actions reports raw Postgres output and warns above 25 MB per sync or 350 MB database size. Protocol overhead, other clients and website reads are separate. Check billed usage in Supabase. These alerts are early warnings, not a hard quota. Keep staging paused.
- To roll back, disable both job settings, drain the lease, revert the writer and restore affected records and links from the private pre-run snapshot. Restore the previous projection functions before reverting the reader. Keep the audit trail and verify the public count, latest successful timestamp and database permissions.

## Local verification

Run `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm build:cloudflare`. To exercise real sources in an isolated local database, set `STEMTRACK_SYNC_ARTIFACTS=artifacts/quality-rehearsal` and run `node scripts/opportunities/local-backfill.mjs sync local physicsx-internships tenstorrent-university` twice. Compare additions, refreshes, disappeared postings and duplicates.
