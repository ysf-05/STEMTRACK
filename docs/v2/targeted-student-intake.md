# Student intake and Tracker checks

## Operation

The existing production action on main is scheduled once daily at 04:17 UTC. GitHub may start it later. The production switch, environment, source leases and heartbeat rules still apply. The separate Tuesday and Friday discovery action ranks leads, with no catalogue credentials. Workday remains opt-in. No extra jobs, schema changes, paid calls or frontend employer polling are required.

For the 13 highest-volume selected boards, use [SmartRecruiters posting queries](https://developers.smartrecruiters.com/docs/endpoints) for internship, placement, graduate and the intake year (advance in August UTC). For missed internships add a US intern query on SGS, Eurofins, Intuitive and Bosch, a Saudi Arabian one on AbbVie and a summer search on Ramboll. Walk every page per term and merge by the employer's vacancy ID. Limit a term to 1,200 records. Count every existing non-closed linked ID, including those no longer in search, and limit additional ID requests to 100 per board. A failure, a malformed answer, inconsistent inventory or exceeding either budget marks the source incomplete. A search miss alone never starts the closure clock. Old, unlinked candidates outside the current query have no fresh absence evidence.

Keep direct evidence and two separated observations at least 24 hours apart for removals. A matched employer and posting ID with an explicit inactive flag can supply negative evidence even on HTTP 200. A burst of five or more negatives covering at least half of monitored IDs triggers the mass-removal guard. Review such a source before changing policy. Never reset a baseline just to turn the heartbeat green.

Review the Actions summary by method and the source-sync-report artifact. Look at verified applications, unique new listings, undergraduate additions, held reasons, blocked details and source coverage alongside retrieval volume. The 20 MB query-result, 350 MB database and 64 MB temporary-write intake thresholds restrict new candidates. They are early warnings, not billing caps. A full run can still exceed them while checking existing records. Database temporary bytes cover the entire project during the run. Check the organisation's Egress and the project's Disk IO Budget separately. A lightweight version comparison now materializes only IDs and digests before selecting changed review bodies.

## Rehearsal on 26 December 2026

[Previous production run](https://github.com/ysf-05/STEMTRACK/actions/runs/51778147252) reached 112/118 sources. Five removal guards and an HTTP 502 on Owkin kept coverage under 95%. The last success was 24 December. On the public snapshot, 215/390 visible roles had a fresh check and 175 were warned. Of the 202 engineering roles, 63 had a fresh check. Science had 28, technology 66, consulting 24, sustainability 18 and health 8, with eight further recently verified roles outside those six functions. No extra category or eligibility was inferred from an employer name.

| Selected boards | Previous bulk rows | Search rows and ID checks | Early candidates before / after |
|---|---:|---:|---:|
| Turner | 3,613 | 76 | 10 / 7 |
| Sopra | 2,146 | 55 | 5 / 0 |
| SGS | 3,239 | 173 | 5 / 4 |
| Alten | 1,198 | 10 | 4 / 0 |
| AFRY | 1,166 | 60 | 0 / 0 |
| Ramboll | 1,159 | 245 | 26 / 26 |
| Assystem | 975 | 19 | 9 / 6 |
| Bosch | 4,076 | 576 | 91 / 87 |
| AECOM | 6,205 | 845 | 261 / 251 |
| Eurofins | 2,669 | 262 | 26 / 16 |
| AbbVie | 2,140 | 129 | 50 / 49 |
| Egis | 1,619 | 49 | 29 / 11 |
| Intuitive | 842 | 215 | 15 / 16 |
| **Total** | **31,047** | **2,714** | **531 / 473** |

The first four queries used 2,133 rows including ID checks and found 434 candidates. A global “intern” query returned another 6,689 rows across 12 boards for only 62 additional candidates and exceeded the limit on AECOM. The six targeted supplements above recovered 39 candidates for 581 net extra rows. These included microbiology, biosafety, chemistry and AI research. The final mix used 136 requests including direct checks against a minimum of 317 for the earlier full feeds. These measurements exclude later application verification.

These were different-day inventories. Candidate counts include monitored records, before application and removal guards. The narrower queries improve candidates per scanned row from 1.7% to 17.4%. They can miss new roles with unusual titles, including standalone “intern” ads. Monitor low-recall boards such as Sopra, Alten and Egis. The 111 monitored IDs included 47 query hits and 64 direct checks, of which 45 returned negative evidence. Bosch warrants review. The benchmark did not retire records. The 13 stored inventory arrays used 592,033 bytes of JSON. Equivalent arrays from the queries totalled 43,223 bytes before safety checks. Quarantined sources retain their previous arrays. This is a model of one field, not measured billing savings.

Run `node tests/rehearse-employer-feeds.mjs --targeted` without database configuration for the six newly registered boards and AbbVie. Cell Signaling Technology yielded three internships, Element Biosciences, Precision AQ and Tactile Medical one each, and the Institute of Foundation Models three. ShyftLabs lacked stage evidence. Seven of nine verified additions were undergraduate accessible. AbbVie blocked the application check and 47 further details were deferred. The [29-board GitHub rehearsal](https://github.com/ysf-05/STEMTRACK/actions/runs/51895596053) added 121 to disposable Postgres from 2,842 rows including previously monitored employers. Replay updated 121 and added zero. These are fixture-database counts. Do not add them to production totals.

## Release check

After approval, merge via GitHub and check one normal daily production run before claiming live improvement. Compare added IDs and application URLs with the previous public snapshot after the shared cache refresh. Confirm the last attempt, last success, source coverage and warning counts independently. Revert this release to restore the earlier collector if required. Do not delete published records or previous saved IDs. Use the existing production switch to pause only in an incident.

Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, the normal preview build and `BASE_URL=http://127.0.0.1:3214 node tests/trails-playwright.mjs` with a populated preview. For a local build set `CATALOGUE_FILE` to a saved public catalogue JSON. Browser checks cover both themes, phone and desktop, route travel and reduced motion, local puzzle history, and filtered result counts.
