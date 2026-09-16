# Supabase opportunities V1 — implementation report

Validated locally 15 September; final review 16 September 2026.

**CODE READY — REMOTE SUPABASE SETUP REQUIRED**

No linked project or Supabase credentials were available. PostgreSQL migrations,
constraints and RLS were executed using development-only PGlite. Browser tests used
the real HTTP adapter and Cloudflare Worker against a loopback Data API test double.
This is not a hosted Supabase/PostgREST deployment. No second batch was added.

## Baseline

1. origin/main: `df09e9591628038bd47346ad355eab5afdb45f56`, freshly fetched and rechecked 16 September.
2. Branch: `feat/supabase-opportunities-v1`, created directly from main. Starting tree clean; previous branch was `refactor/opportunity-data-readiness-v1`.
3. Final commit: supplied in the final task handoff (this report is part of that commit).
4. Push result: supplied in the final handoff after pushing only this feature branch. No main merge/push authorized.

## Pre-migration audit

5. Main had a synchronous local repository, public/private types, publication projection, stable source identities, timestamps and flags. The async readiness branch was unmerged; its tested server/client boundary was reused, not reinvented.
6. ASML matching was already correct: canonical ownership, own records only, maximum three, no padding.
7. Medtronic matching was already correct with the same guard.
8. Siemens Energy matching was already correct on main; no historical Airbus substitution in the current selector. Airbus and zero-result Microsoft checked too; ownership logic not rewritten.
9. Existing thresholded role/work/field career relevance preserved for all five requested careers. Ranking remains application logic, not SQL.
10. Existing version-1 local saves retained. Save/refresh/navigation/My Track/unsave, deduplication and stale/held omission tested. About/Methodology wording was already correct and remains untouched.

## Database

11. Tables created/tested locally: `private.opportunity_reviews`, `public.opportunities`. No remote tables created.
12. Canonical-ID primary keys; unique slug/source identity; partial source-platform/job-ID uniqueness; constrained taxonomy/URLs/dates/publication; generated employer/type/deadline/deadline-kind columns/indexes. Private publication index. Status stays date-derived.
13. RLS on both tables, anon/authenticated public SELECT only, no writes/private access. Snapshot RPC is security-invoker. Tests deny private reads and INSERT/UPDATE/DELETE/TRUNCATE; a no-policy role verifies RLS separately from grants.
14. Public allowlist enforced in SQL and TypeScript. Private JSON preserves governance data. Atomic trigger publishes/withdraws; factual mismatches rejected. JSONB preserves optional absence and exact timestamp strings; generated columns provide constraints/indexing without duplicate editable facts.
15. Versioned `supabase/migrations/20260915000000_opportunities_v1.sql`, domain-derived SQL generator, local CLI config and staging security SQL. All nine types (including empty categories) and doctoral stage tested synthetically, without adding real content.

## Data migration

16. Source total: **31 review records**.
17. Local target: **31 review records**. Remote target: not provisioned/measured.
18. Source public: **30**, plus one held.
19. Local target public: **30**, plus one held. Remote public count: not measured.
20. Exact IDs/slugs/source identities reconcile; repeated import is idempotent. Missing-ID/count reconciliation aborts; no deletion of omitted records.
21. All public fields and full private records pass round-trip parity, including arrays, locations, optional absence, timestamps, flags and URLs. Public-copy sanitization reuses the existing publisher. Checksums in the parity report.
22. Zero duplicate/data errors. Existing validator warnings: ten unknown work formats, two source-ID fallback fingerprints. No invented dates/pay/eligibility.

## Application

23. HTTP-only `loadSupabaseOpportunityRepository` validates responses and returns the same public snapshot contract. No runtime SDK/Auth/privileged key needed; PGlite is development-only.
24. Server-only `STEMTRACK_OPPORTUNITY_SOURCE=static|supabase`; static remains default/rollback source. UI components contain no database queries.
25. Request-time scalar-JSON RPC gives one consistent collection without pagination caps/races. Request-local sharing covers metadata/routes/React. No persistent cache/assumed ISR; Supabase HTML/RSC/XML responses and upstream reads are no-store.
26. All 19 representative pages match with JS disabled: HTML, card text, titles/descriptions/canonicals. Sitemap parity and next-request database edits/withdrawals without rebuild proven locally. No client-only shells.
27. Eight-second timeout, no redirect following, safe bounded failure logs. Strict mode returns readable 503/noindex/no-store/Retry-After rather than empty catalogue or false 404. Explicit static fallback is optional for a frozen/reconciled window only, off during parity.
28. Saved canonical IDs and local-storage schema unchanged; private/stale records cannot resolve, editorial saves remain intact.

## Public correctness

29. ASML: three own opportunities, identical static/database results.
30. Medtronic: three own opportunities, identical results.
31. Siemens Energy: three own opportunities, no Airbus substitution. Airbus: three own. Microsoft: empty section hidden. Siemens/Climeworks titles/summaries render; no card redesign/fix needed.
32. Career counts/content/order match: Materials Scientist 2; Battery Scientist 3; Semiconductor Process Engineer 2; Data Scientist 3; Technology Consultant 3. These are 15 September results, not future deadline guarantees.

## Validation

33. Validator: 31 valid, 30 publishable, one held, zero errors, 12 unchanged warnings. Existing importer tests pass.
34. **61 unit/integration tests pass**: PostgreSQL security/constraints/atomic withdrawal, schema vocabulary, contract, full parity, request isolation, preview indexing, failure/redaction and existing regressions. Hosted gateway tests pending.
35. TypeScript passes.
36. Lint passes with no outstanding warnings.
37. Production build passes.
38. Cloudflare production-like build passes. No deploy or promotion executed. Build variables become runtime bindings only when a source is explicitly configured.
39. Browser suites: **24/24 full**, **7/7 targeted**, **8/8 real-opportunity** groups pass on the database-backed local Worker.
40. Route crawler: **169 routes** pass.
41. Empty console/network diagnostic arrays, no responsive overflow. Targeted widths: 1440/1024/768/430/390/360; desktop/mobile screenshots reviewed. Client output scan contains no Supabase settings, sourceIdentityKey, internalNotes or private-table strings.
42. **19/19 parity matrix routes pass**, plus sitemap, one read/request, database edit/withdraw/restore and outage/recovery checks. Clearly labelled local PostgreSQL + HTTP test double; repeat on hosted staging.

## Remote status

43. No remote Supabase project was changed or contacted.
44. Disposable local PGlite database only; no guessed staging/production project.
45. Local port 8805 uses the Supabase adapter against the loopback test service. Git-created hosted preview remains static until scoped staging settings exist.
46. Hosted preview URL/build result supplied in final handoff after push. Local validation used ports 8804 (static) and 8805 (database-backed test double).
47. No production merge, deployment, promotion or routing change. Main remains df09e95; read-only production homepage check returned 200. Final handoff records post-push checks.

## Owner actions

48. Follow the exact numbered staging setup/import/security/parity/preview steps in `supabase-opportunities-v1.md`. Credentials/project setup and hosted acceptance are genuine unfinished remote steps.
49. Future staging settings: `STEMTRACK_OPPORTUNITY_SOURCE=supabase`, `STEMTRACK_OPPORTUNITY_FAILURE_POLICY=error`, staging `SUPABASE_URL`, staging `SUPABASE_PUBLISHABLE_KEY`. Keep preview noindex and production unchanged; no secret key in website runtime.
50. Cutover only after hosted staging proof and owner approval: identify separate production DB, back up, apply migrations/import, reconcile IDs/fields/security, then configure production read values through normal approved Git release. Never reset remote production.

## Next step

51. Schema represents all current types, but **no production second batch yet**. Finish hosted setup/acceptance/cutover first. No new opportunity records in this sprint.
52. Genuine risks: real gateway/project grants/API exposure, environment scoping, hosted TLS/latency, operator workflow and rollback freshness. Stale fallback can resurrect withdrawn data, so do not enable casually. No independent manual Closed field exists: use a factual deadline or withdraw early-closed listings, never invent a date.

## Validation issues resolved

Cloudflare rejected `fetch redirect:error`; changed to supported manual redirects
with 3xx rejection and retested in workerd. Temporary diagnostics removed. Initial
local browser/server attempts were sandbox-blocked and rerun with narrowly approved
local execution. Neither issue changed production. The final 404, 503, consistency,
browser and parity checks all pass.

The first Git preview inherited production-style robots metadata from Cloudflare's
shared build settings. Final validation added a host-scoped `X-Robots-Tag: noindex`
header for `*.workers.dev`; production custom-domain indexing and metadata remain
unchanged. This safeguard is tested independently of data-source selection.
