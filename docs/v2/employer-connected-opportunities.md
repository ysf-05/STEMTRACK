# Employer-connected opportunities

The scheduled collector is the primary intake path for ATS listings. The separate curated path uses the existing [reviewed batch workflow](../prompt-opportunity-workflow.md) for research institutes, university labs, fellowships and other openings with no suitable feed. Require an official intake and a working application destination for curated records. A programme guide alone does not establish an active opportunity.

## Coverage and evidence

The versioned registry in `scripts/opportunities/employer-sources.ts` maps a stable employer source ID to a provider, board and official careers URL. Source order starts with UK-priority boards, then the US and UAE. A board can list positions worldwide. Geography comes from each posting, never from the employer priority market. Undergraduate-entry evidence ranks before postgraduate or ambiguous cases. Triage is a screening signal and does not grant publication.

| Board | Provider | Priority market | Observed on 19 November 2026 |
| --- | --- | --- | ---: |
| [Mytos](https://www.mytos.bio/careers) | Lever | UK | 15 |
| [CuspAI](https://cusp.ai/) | Ashby | UK | 27 |
| [Hiya](https://www.hiya.com/company/careers) | Ashby | UK | 19 |
| [Sierra](https://sierra.ai/uk/careers) | Ashby | UK | 195 |
| [Planet](https://www.planet.com/company/careers/) | Greenhouse | USA | 110 |
| [Audiomob](https://www.audiomob.com/careers) | Greenhouse | UAE | 2 |
| [CERN](https://be-dep-abp.web.cern.ch/job-opportunities) | SmartRecruiters | Research coverage pilot | 57 |

Two complete runs wrote 425 unique source observations, 425 content revisions and 14 run events to private hosted staging. One CuspAI computational chemistry internship passed listing-level review for current master’s and PhD students or recent completers. Sierra’s London internship states bachelor’s or master’s enrolment and a December 2027 to June 2028 graduation window. Client assignment remains an editorial policy question. The public staging catalogue remained at 30. The 425 feed observations do not count toward the 400–500 active, eligible listings target.

## Verification and lifecycle

- The adapters use official public endpoints and retain original ATS IDs, employer and application links, feed timestamps and content digests. They validate board hosts, application identity, pagination and duplicate vendor IDs before committing a complete run. Retries are bounded. Full employer descriptions are not stored.
- Source-scoped IDs keep the current snapshot idempotent. Content revisions, review decisions and run outcomes go into a separate private append-only table. Revisions are excluded from the current board document so refresh cost stays bounded by board size. Optimistic version checks stop concurrent pushes from overwriting one another.
- An operator reviews the ordered queue, checks the live official application route and supplies supported STEM, eligibility, country and policy evidence. Hold ambiguous cases. The existing batch publisher normalises canonical IDs, checks cross-source duplicates against the catalogue and writes the reviewed public record. During the pilot, releases require this explicit review step.
- Bind approved ATS records to their canonical IDs using the command below. Once linked, unchanged current records remain available, material changes move to review and stale or confirmed closed records leave active discovery while saved links still resolve. The worker read contract accepts availability from the new RPC. On Greenhouse and SmartRecruiters, feed absence on two complete checks at least 24 hours apart plus an authoritative detail 404/410 confirms closure. Mass drops, redirects, access failures and truncated results do not close records. Lever and Ashby missing postings go to review. Last-seen evidence older than seven days drops a linked record from active discovery.

## Running and activating

```sh
node --experimental-strip-types scripts/opportunities/source-pilot-cli.ts dry-run all
node --experimental-strip-types scripts/opportunities/source-pilot-cli.ts staging all
node --experimental-strip-types scripts/opportunities/source-pilot-cli.ts queue cuspai
node --experimental-strip-types scripts/opportunities/source-pilot-cli.ts rehearse cuspai VENDOR_POSTING_ID EDITORIAL_JSON
node --experimental-strip-types scripts/opportunities/source-pilot-cli.ts bind cuspai VENDOR_POSTING_ID CANONICAL_OPPORTUNITY_ID
```

Private staging persistence is installed. Use the existing approval and batch commands from the [pilot and publisher guides](opportunity-platform.md). The publish rehearsal constructs the canonical record and binds it in one transaction using the existing publication validator. Its editorial JSON supplies summary, description, industry and discipline tags, policy rationale and verification evidence. The explicit staging `promote` command commits that transaction. For existing public records, `bind` requires a recent approved observation whose vendor ID and URLs match the canonical record and preserves the existing slug. Employers need a directory profile before their first promotion. Canada-only postings remain reviewable until the legacy catalogue location tags support them.

Apply `supabase/stemtrack-source-availability.sql` after the private pilot SQL. Deploy the compatible application before any records are bound. The hosted overlay rehearsal rolled back after confirming 30 records through the anonymous RPC and restricted write and audit access. The real CuspAI opening went through local canonical promotion and binding in a rollback-only transaction. The persistent staging store contains private observations and audit history.

The GitHub workflow supports manual dispatch and daily synchronisation at 03:23 UTC. Scheduled jobs require the workflow on the default branch, the staging database environment secret, and `STEMTRACK_STAGING_SYNC_ENABLED=true`. The CLI verifies the staging project and TLS. The secret-name endpoint returned HTTP 404, so credential configuration could not be verified. The schedule is defined on the feature branch. Production promotion remains a separate deployment step.

## Operating cost and scale

The adapters use public GET endpoints with no API subscription or model calls. Seven boards with one page each imply around 210 base feed requests a month at one run per day. Detail probes, retries and paginated boards add requests. The runner handles four sources at once with one versioned commit per source. Seven healthy feeds completed in seconds during local checks. GitHub-hosted runner time and Supabase storage still count against account allowances. [GitHub billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Track publicly active verified records, review queue age, per-board failure rate, last success and running time. At hundreds of boards, divide the registry across scheduled jobs if duration approaches the workflow timeout. At thousands of public listings, profile the existing full-catalogue RPC and client payload before increasing audience exposure. The ongoing cost is mostly onboarding permitted boards and reviewing real eligibility or policy uncertainty. Grow the verified count by expanding the monitored source mix and measuring eligible yield, with university-focused UK employers first.
