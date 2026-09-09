# Product trust, relationships and saved opportunities

## Baseline and root cause (recorded before implementation)

- Initial branch: `fix/google-favicon-preview-safety`; sprint branch: `fix/product-trust-relevance-saves-v1`.
- Approved baseline after PR #2: `7b9ad6c83cf5b0f00a20baa3c81e61edd55cf75f`.
- CompanyDetail selected opportunities with `companyId === company.id OR industry overlap`, then took the first three. Industry overlap could therefore outrank ownership merely through source order. The heading promised ownership but the predicate implemented similarity.
- CareerDetail required only one field and one industry overlap and took the first three. There was no role-family/work evidence, rank, threshold or closed-record check. This favoured early Johnson Matthey operator/apprenticeship records and broad Airbus engineering records.
- CompanyDetail career selection likewise used example-employer OR industry overlap followed by source order. Generic advisory careers appear early in the data; no technical/direct preference was applied.
- OpportunityDetail already uses thresholded scorers in `lib/opportunities/related.ts`; CareerDetail and CompanyDetail bypassed these. IndustryDetail uses explicit industry membership, an appropriate contextual relationship, but lacks the shared current-public discovery guard.
- These components have no explicit `fallback || firstThree` expression, but broad OR/overlap predicates combined with `slice(0,3)` effectively fill cards from dataset order. They use the public repository, but do not consistently exclude closed records.
- Saves use one version-1 localStorage record (`stemtrack-saved-v1`) and a shared toggle/subscription. Extend this record with an optional-on-read `opportunityIds` array; do not migrate or clear existing item types. Resolve saved opportunities only against public projections. Unavailable IDs are omitted; closed but still-public saves remain visible with their status.

## Implementation contract

Use shared public/current eligibility and deterministic ranking helpers, with separate ownership, career-opportunity, company-career and industry selectors. Career matching requires role evidence beyond broad field/industry overlap. Keep advisory pathways when supported, and never pad a module. Preserve opportunity records, taxonomy, metadata, favicon and approved layouts.

## Delivery report — 8 September 2026

### Baseline

1. **origin/main:** `7b9ad6c83cf5b0f00a20baa3c81e61edd55cf75f`, verified again immediately before delivery. This includes the user's merge of the earlier favicon/preview-safety fix (PR #2).
2. **Feature branch:** `fix/product-trust-relevance-saves-v1`.
3. **Feature commit:** the delivery commit containing this report; its exact SHA is provided in the final handoff (a commit cannot embed its own SHA).
4. **Push:** only this feature branch is authorized. The observed push result and preview status are reported in the final handoff after the push, not assumed in advance here.

### Root cause

5. **Company opportunities:** ownership OR industry overlap allowed unrelated employers; source-order truncation selected early Airbus records. Replaced with strict canonical companyId membership, current-public gating, deterministic ordering and a maximum, not a target, of three.
6. **Career opportunities:** broad field AND industry overlap lacked role evidence and meaningful ranking. Replaced with title/role-family concepts, supporting description evidence, structured fields/industries/work styles, stage/operational penalties and a minimum score of 23. No employer-specific exceptions.
7. **Architecture:** `lib/opportunities/discovery.ts` shares public/current eligibility and overlap primitives. `lib/relationships.ts` supplies separate career-opportunity and company-career scorers. Opportunity Detail reuses the public/current guard while retaining its existing context-specific scoring. Industry Detail uses explicit industry membership plus the shared guard. My Track discovery also excludes closed/private records. Components consume selectors without fallback filling.

### Company opportunities

The live read-only baseline for ASML, Siemens Energy and Medtronic showed the same Airbus trio: **#AGGP2027 Plant Industrialisation & Business Management; AGGP2027 – Graduate Industrial Engineer I; Summer Internship - Customer Line Operations & Shop Floor Control**.

8. **ASML after:** Applied Physics | Mechanical Engineering internship: acoustic source modeling; Environmental Sciences | Sustainability internship: Supply chain sustainability; Physics | Data Science internship: predictive imaging diagnostics. All ASML.
9. **Siemens Energy after:** Electrical Engineering Internship; Graduate Engineer; Mechanical Engineering Graduate. All Siemens Energy.
10. **Medtronic after:** Engineering Intern – Summer 2027; IT Intern - Summer 2027; Software Engineering Intern – Summer 2027. All Medtronic. Johnson Matthey additionally checked: Chemical Operator; Engineering Apprentice (Mech); Flex Operator, all correctly owned. Operator roles remain legitimate company listings, but do not qualify solely through broad overlap on scientist pages.
11. **Zero opportunities:** Microsoft's company-specific module is absent, with no empty cards or cross-company replacement. Unit fixtures verify zero, one and two qualifying records as well as three.

### Career opportunities

12. **Materials Scientist:** before, Johnson Matthey Engineering Apprentice (Mech), Operator I: Entry Level Operator, Flex Operator. After, Climeworks Intern in Sorbent Characterization (100%); Siemens Energy Graduate Program - Hot Gas Path Repair Engineer. Two results, no padding.
13. **Battery Scientist:** same weak Johnson Matthey trio before. After, Siemens Energy Hot Gas Path Repair Engineer; Climeworks Sorbent Characterization; Siemens Energy Pflichtpraktikant (w/m/d) im Ingenieurbereich. These are materials/energy-adjacent pathways, not claims that the roles themselves are battery-scientist jobs.
14. **Data Scientist:** the generic Airbus trio before. After, Accenture Data & AI Intern - Accenture Internship Program - Athens; BASF Internship Predictive Maintenance (m/f/d); ASML Physics | Data Science internship: predictive imaging diagnostics.
15. **Technology Consultant:** the generic Airbus trio before. After, Accenture Data & AI Intern - Accenture Internship Program - Athens; BASF Praktikum Informatik / Softwaretechnik in der Automatisierungstechnik (m/w/d); Medtronic Software Engineering Intern – Summer 2027. Semiconductor Process Engineer additionally checked: ASML optical-systems internship and Arm Graduate CPU Physical Implementation Engineer, with no third filler.

### Company careers

16. **ASML:** Materials Scientist → Strategy Consultant → Technology Consultant before; Semiconductor Process Engineer → Data Scientist → Materials Scientist after.
17. **Medtronic:** Strategy Consultant → Technology Consultant → Patent Attorney before; Data Scientist → Pharmaceutical R&D Scientist → Biotech Researcher after. The latter two are adjacent science directions in the existing catalog, not verified medical-device engineering vacancies.
18. **Siemens Energy:** Materials Scientist → Strategy Consultant → Technology Consultant before; Energy Systems Analyst → Battery Scientist → Data Scientist after. Supported consulting is not censored: Microsoft still ranks Technology Consultant strongly.

### Exact trust-copy changes

19. **Methodology — Opportunity information**, replaced:

> Opportunity records organise factual details supplied by a programme or employer, such as location, eligibility, deadline and source. The current records are labelled demonstrations and include no invented application routes. A live record should be checked against its official source before you act.

With:

> Opportunity records organise factual details from official employer or programme sources, such as location, eligibility, deadline and application route. Verified opportunities display an official source and last-reviewed date. Review the employer’s current listing before you act.

**Methodology — Verification**, replaced:

> A verified live opportunity can show its official source, last-reviewed date, deadline and application route. STEMTRACK does not claim continuous monitoring or automated collection, so confirm important details with the employer.

With:

> Opportunities are published after their source and key details have been reviewed. STEMTRACK does not guarantee eligibility or that a listing remains open, and does not claim continuous monitoring. Confirm current requirements and availability with the employer.

20. **About — Useful limits**, replaced:

> STEMTRACK does not promise eligibility, present sample programmes as live vacancies or replace direct employer research. Use it to form better questions, then verify important details at the source.

With:

> STEMTRACK helps you explore; it does not guarantee suitability, eligibility or hiring outcomes. Use it to form better questions, then check important details with the official employer.

### Saves and My Track

21. **Architecture:** extends existing shared SaveButton, toggle helper and subscription. ID-based local-only storage; no account, database or application-status workflow.
22. **Compatibility:** retains `stemtrack-saved-v1`, version 1 and careerIds/companyIds/insightIds. Missing opportunityIds normalizes to an empty array. All arrays deduplicate; malformed storage is handled safely. Existing saved types survive opportunity save/unsave.
23. **Interactions:** public opportunity cards and Detail use the existing Save/Saved control, accessible label and aria-pressed state. Verified route changes, reload persistence, Enter/Space toggling and cross-tab updates. Save controls are placed in the existing action areas, not a redesigned card.
24. **My Track:** a separate Saved opportunities section precedes the unchanged editorial shortlist. Cards expose employer, title, type, status, deadline, location, stages and Review details. Three-card preview can expand. Empty copy explains all four saved types; summary counts resolved saves.
25. **Stale IDs:** missing, withdrawn, held, private or unverified records are omitted without broken cards. Stored IDs are not destructively pruned. Closed but still-public saved opportunities remain visible with Closed status; ordinary discovery excludes them.

### Visual and interaction QA

26. **Screenshots:** 141 targeted captures in `artifacts/product-trust/`, including 114 full-page route/state captures, 26 relationship-section captures and one keyboard-focus capture. Matrix: 1440×1000, 1024×900, 768×1024, 430×932, 390×844 and 360×800. Additional full-suite and real-opportunity screenshots are in their respective artifact directories. Targeted inventory/results: `artifacts/product-trust/results.json`.
27. **Desktop:** inspected company/career modules, zero-result company, detail pages, trust pages and My Track states. Established page structures, alignment and spacing remain intact. No visual redesign was necessary. Locator-only screenshots may include the sticky header at their scroll position; full-page captures provide page context.
28. **Mobile:** reviewed narrow cards, long titles, status/location wrapping, several/mixed saves and trust copy, with tablet/intermediate-width samples. Actions wrap within the card. Automated overlap/overflow assertions ran across every requested route/state at every viewport; none failed.
29. **Accessibility:** existing clear focus ring and high-contrast selected state retained. Enter/Space, aria-pressed, removal labels, save persistence and existing mobile navigation/filter keyboard behavior passed. No obvious new contrast issue found. This is targeted accessibility QA, not a full WCAG certification.

### Validation

30. **Unit/integration, importer and validator:** 53 tests pass, including eight new regression tests and existing XLSX/CSV import, normalization, ID stability and publication-boundary checks. Validator: 31 valid records, 30 publishable, one held, zero errors. Twelve pre-existing warnings remain: ten missing work formats and two source-ID fingerprint fallbacks. TypeScript and lint pass.
31. **Production build:** passed with `STEMTRACK_DEPLOYMENT_ENV=production pnpm build`.
32. **Cloudflare build:** passed with `STEMTRACK_DEPLOYMENT_ENV=production pnpm build:cloudflare`. Production-like browser tests ran against its local Worker on port 8802, without remote deployment.
33. **Playwright:** all seven targeted groups, all 24 full-site audit tests and all eight real-opportunity browser checks passed.
34. **Crawler:** 171 reachable routes checked successfully by the full suite, including invalid-route handling checks. Touched pages retain production canonicals, indexability and sitemap inclusion; existing metadata titles/descriptions, robots and favicon files/configuration are unchanged. No JobPosting data added.
35. **Diagnostics:** targeted and real-opportunity console/network sweeps are clean; full-suite diagnostics and responsive overflow checks pass. No Save/Review-details collision or horizontal overflow in the targeted six-viewport matrix.

### Safety and remaining risks

36. **Main:** this sprint does not modify or merge into main. Latest fetched origin/main remains the approved baseline above. The earlier safety PR was merged by the user, not by this sprint.
37. **Deployment:** no Wrangler deploy, versions upload, deployment or production-promotion command was run. Safe preview scripts and `preview_urls: true` remain unchanged. No favicon, taxonomy, opportunity records, global typography, route metadata, dependency or routing changes.
38. **Preview:** creation is left to Cloudflare Git integration after the feature push. Inspect Cloudflare dashboard → Workers & Pages → stemtrack → Builds / Deployments → the build/version associated with `fix/product-trust-relevance-saves-v1`; use its generated preview URL. The exact observed Git check/preview status is supplied in the final handoff. Do not treat a successful local build as evidence of a remote preview or active-production version.
39. **Genuine risks:** a 30-record catalog limits recommendation coverage. Semantic matching is deterministic editorial navigation, not proof of suitability; some results are adjacent, and the career catalog lacks a dedicated medical-device engineer profile. Employer availability is not continuously monitored. Saves remain device/browser-local and disappear if site storage is cleared. Missing/private saves are safely omitted rather than presented as available. Remote preview/active-production state requires Cloudflare evidence; no unsupported deployment claim is made.
