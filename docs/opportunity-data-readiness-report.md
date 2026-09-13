# Opportunity data readiness — delivery report

## Baseline and previous-release verification

1. **origin/main:** df09e9591628038bd47346ad355eab5afdb45f56, fetched before edits and rechecked before delivery.
2. **Branch:** refactor/opportunity-data-readiness-v1, created directly from that remote commit. Previous local branch was fix/product-trust-relevance-saves-v1, clean and source-identical to main.
3. **Final commit:** the commit containing this report; exact SHA supplied in the delivery handoff.
4. **Push result:** feature branch only; observed remote push/build result supplied in the delivery handoff after push.
5. **Already present in main:** opportunity card/detail Save; saved opportunities in My Track; canonical company matching; thresholded career matching; current Methodology and About copy.
6. **Historical issues already fixed:** ASML/Medtronic/Siemens no longer use unrelated Airbus filler; Materials Scientist no longer uses broad-overlap operator/apprentice filler. These implementations were preserved. Fresh production regression checks passed before the new edits, including live saves, refresh, cross-tab updates, trust/metadata and all six responsive sizes.
7. **Genuine remaining issues:** direct static-array imports bypassed the existing small repository, leaving no asynchronous server source boundary. Homepage and Insight recommendations lacked the shared closed-record guard. One record's deadline passed on 12 September; existing relationship selectors already correctly exclude it. The old Fortinet network block is no longer present and was not an application regression.

## Product correctness

8. **Company opportunities:** preserve strict companyId ownership, public/current eligibility, deterministic maximum-three selection and zero-module hiding. ASML, Medtronic, Siemens Energy, Johnson Matthey and Microsoft regression coverage retained.
9. **Career opportunities:** preserve role/work/field/industry evidence and threshold. Materials Scientist still shows two relevant records; Semiconductor Process Engineer two. No hard-coded employer/career exceptions or padding introduced.
10. **Save/My Track:** same local-storage key/version, stable IDs, deduplication, stale/private omission and separate saved-opportunity section. No second storage system or accounts. The only client integration change is receiving the server's public snapshot.
11. **Trust copy:** already accurate; About/Methodology text untouched.

## Data architecture

12. **Before:** generated public JSON → repository → exported static array → direct imports throughout UI, metadata, routing and sitemap. No database was present.
13. **After:** async, server-only source.server.ts → source-independent repository snapshot → server-rendered props and root-layout OpportunityDataProvider. Metadata, route existence and sitemap use the same loader. React request caching shares the snapshot during rendering. Source replacement needs no opportunity UI rewrite; current selectors remain context-specific pure functions.
14. **Files changed:** app page/catchall/layout/sitemap; Site; opportunity-consuming Home, Company/Career/Industry/Opportunity/Insight details; Directory, GlobalSearch and PersonalisationResults; new OpportunityDataProvider; repository and new source.server.ts; routes and site-metadata; homepage selector; offline compatibility export; coverage scripts; regression tests; these readiness documents. Most UI changes are one import plus a prop or context read. No CSS, favicon configuration, metadata wording, dataset, taxonomy, schema, dependency or deployment-setting changes.
15. **Source remains local:** existing generated public JSON, same 30 records and unchanged IDs/slugs/URLs. No network fetch, Supabase dependency, credentials, source import or record mutation. Shared freshness guard added to homepage/Insight recommendations. Closed public records remain available with their status outside recommendations.

## Data quality and coverage

16. **Counts:** 31 total review records, 30 public projections, one held/unpublished. The 31 private review rows are not 31 additional opportunities. Public status on 13 September: 3 Open, 2 Closing soon, 1 Closed, 24 Deadline not stated.
17. **Types:** Internship 18; Graduate role 7; School-leaver/entry-level 4; Apprenticeship 1. Industrial placement, Research placement, Work experience, Insight/spring and Scholarship/fellowship all zero.
18. **Geography:** Europe 12, USA 11, UK 5, UAE 1, Middle East 1. Country counts and multi-country interpretation are in opportunity-coverage-and-batch-two.md and the reproducible JSON report.
19. **Gaps:** five missing types, no explicit undergraduate-year coverage, thin UAE/Middle East and life/environmental-science coverage. Twenty-four missing fixed deadlines, seven unknown paid states, nineteen missing salary-detail text and ten missing work formats. All reviews fall within 14 days of the audit date. No duplicate source identity or locally malformed URL detected; live employer availability is not inferred.
20. **Second batch:** target 22 records: 5 industrial placements, 5 research placements, 3 insight/spring, 3 work experience, 3 scholarships/fellowships, 2 apprenticeships and 1 internship with explicit undergraduate-year eligibility. Geographic targets: UK 7, Europe 6, UAE 4, other Middle East 3, USA 2. See the cross-tabulated sourcing plan; these are targets, not invented listings.

## Supabase plan

21. **Location:** docs/supabase-opportunities-v1.md.
22. **Plain-English summary:** move time-sensitive opportunity facts and their private review workflow to a database later; let the website read the same public model through the new server boundary.
23. **Initial tables:** private.opportunity_reviews and public.opportunities. Controlled publishing writes/removes sanitized projections transactionally. Public read only; private review data never reaches visitors.
24. **Stays in code:** Careers, Industries, editorial Company profiles, Insights and taxonomy/config. Saves/preferences stay local. No visitor accounts or cloud save synchronization.
25. **Migration prerequisites:** owner approval; staging/production separation; reviewed schema/grants/RLS; frozen validated export and stable IDs; projection parity; anonymous access-denial tests; cache/publication invalidation; outage handling; rollback rehearsal; scoped future keys; explicit production cutover approval. None performed now. Domain mapping and freshness-job expectations are in opportunity-domain-and-freshness.md.

## Validation

26. **Unit/integration:** 57 tests pass (53 existing plus four repository/expiry/boundary/coverage tests). Existing relationship, saved-item and importer tests pass. Validator: 31 valid / 30 publishable / one held / zero errors, with twelve unchanged source warnings. Coverage JSON regenerates exactly for its explicit audit date.
27. **TypeScript/lint:** pass.
28. **Production build:** pass, using production deployment metadata configuration.
29. **Cloudflare build:** pass locally; no deployment/upload command invoked.
30. **Playwright:** all 24 full-site checks, seven targeted groups and eight real-opportunity groups pass. An intermediate provider-placement regression on 404 pages was found, fixed before commit by placing the provider in the root layout, and its HTTP 404/runtime behavior rechecked successfully.
31. **Route crawler:** 169 reachable URLs checked successfully on the corrected build. This is a link-graph crawl, not the total catalog count; current/date-filtered links can change the traversal. Metadata and sitemap checks also pass, including retained public closed-detail routes.
32. **Console/overflow/visuals:** targeted and real-opportunity suites have no diagnostics. Targeted 141 screenshots span six viewports (1440, 1024, 768, 430, 390, 360 widths), including company/career/detail/trust and My Track save states. Full audit also captures home/listing and other representative surfaces. Desktop/mobile visual review found no need to alter styling; the approved layout, text wrapping and separated Save/Review-details actions remain intact. Artifacts are local and ignored, under artifacts/product-trust, artifacts/stemtrack-playwright and artifacts/readiness-real-opportunities.

## Safety and handoff

33. **Main:** no merge or main push performed. origin/main remains the baseline above at the pre-push check.
34. **Supabase:** no connection, project, migration, secret, SQL execution or runtime dependency. Official documentation was read only to inform the future design.
35. **Production:** no direct Cloudflare deployment/promotion or versions upload executed. Existing safe Git preview workflow is unchanged.
36. **Preview:** Git integration is responsible for the feature preview. Exact observed preview URL/build status is provided in the final handoff. Dashboard location: Workers & Pages → stemtrack → Builds → branch refactor/opportunity-data-readiness-v1.
37. **Remaining risks:** limited catalog coverage; unknown source deadlines/pay; source availability is not continuously monitored; local saves are browser/device-specific. The newly closed record should be reviewed through the existing editorial process, not silently deleted. Future database cutover must prove security, parity, freshness/cache invalidation and rollback before touching production. No claim of zero possible defects or live employer URL validation is made.
