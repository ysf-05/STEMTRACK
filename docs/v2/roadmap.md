# V2 roadmap and implementation log

See [Employer-connected opportunities](employer-connected-opportunities.md) for the current primary ATS intake, verified staging runs, and promotion workflow.

| Priority | Deliverable | Effort and ongoing cost |
| --- | --- | --- |
| P0 | Shared country and university taxonomy, legacy compatibility, active-first discovery and live-source staging pilot | Medium–high initial effort. Source review and failure triage are the recurring costs. |
| P0 | Review legacy listings, map approved observations to canonical listings, rehearse publish/retire/restore and activate scheduled maintenance | High initial effort. Stage rollout and review each source before enabling routine promotion. |
| P1 | Optional Supabase accounts, private application history, local-save merge, followed employers and email digests | Medium–high. Requires catalogue freshness, user isolation, deletion/export, notification preferences and delivery controls. |
| P2 | Original daily reasoning challenge, society distribution and source-grounded preparation tools | Medium. Question QA is recurring. AI costs and applicant-data handling need review. |

Targets are 5–10 monitored sources and 30–60 verified listings in the pilot, then 20–30 sources and 100–150 verified listings. Expand to 200–300 as review capacity and evidence support it. Seek at least 95% verified in seven days, less than 5% stale active inventory and zero critical eligibility or closure errors in each promotion audit.

## Implementation log

- Started from verified GitHub main and carried forward the tested prompt batch helper. Added the university/country compatibility layer, grouped Path Finder and directory choices, and active catalogue scope.
- Added two live adapters, private staging state, a manual workflow, revision tracking and reviewed lifecycle transitions. Live dry runs returned 111 Planet and 57 CERN observations. Hosted staging accepted all 168 real feed observations in a rollback-only SQL rehearsal. Read-back confirmed no pilot table or test records persisted and the 31 review / 30 public rows remained. The 86-test suite, TypeScript, focused lint and Cloudflare production build passed. Browser smoke checks passed at 1440 and 390 px for the legacy Path Finder profile, country filters, saved history, opportunity details and sitemap.
- Production promotion, scheduled checks, source expansion beyond the pilot and a full re-verification of legacy openings remain release gates. Account sync, email, challenges and AI are later phases.
