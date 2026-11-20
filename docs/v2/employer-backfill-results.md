# Employer backfill results

The 14-listing preview displayed 13 in-scope legacy records plus one locally promoted CuspAI internship. The normal development preview read a bundled snapshot. The seven-board pilot separately wrote private observations and required an explicit reviewed promotion for each listing. Its hosted staging sync only collected observations. Neither path supplied a growing public catalogue to the preview.

## 20 November run

| Pipeline stage | Observed |
|---|---:|
| Registered employer boards | 51 across four adapters |
| Successful employer feeds | 51, across the original seven-board run and the 44 additional boards |
| Postings returned in those runs | 38,872 |
| Source-scoped unique postings | 38,872, after each adapter checked ID uniqueness |
| Passing supported-country feed filter | 19,612 of 38,449 on the 44 additional boards |
| Listing details retrieved in the main backfill | 570 |
| Verified and inserted | 114 |
| Imported records held in follow-up review | 4 |
| Active employer imports | 110 |
| Active results from the data layer and displayed in the explorer | 123, including 13 legacy records |

Counts are from live feeds. A posting on two distinct boards may appear twice in source-level counts. Public promotion separately checks canonical IDs, links, employer and title/location. The backfill prioritises role-specific details for clearly early-career titles with supported countries. There is no independent catalogue-wide STEM or eligibility pass total because detailed checks run sequentially and stop when a check requires review.

In the main review pass, 143 detail evaluations needed stronger degree evidence, 114 needed policy or intake review, 102 needed stronger technical evidence, 89 could not be confirmed as the public default advert, seven needed programme review, and five hit the legacy Canada-only location constraint. Sixty-three attempts encountered an existing or duplicate record during a replay. These are review outcomes from that pass and count candidates at the first rule that held them. Follow-up checks added six records and moved four imported records out of active discovery. Two were commercial roles and two were internships whose earlier graduate-employment labels needed correction.

The narrow review funnel reflects feed composition as well as safeguards. Only 570 details were screened from the initial pool of 19,612 in supported countries. More than half the final active catalogue is tagged Consulting. Broader sourcing and review for non-English listings, technical jobs with neutral titles and further UK and UAE boards are needed to reach 400–500 without counting raw vacancies.

| Breakdown | Active results |
|---|---|
| Country | US 90, UK 19, UAE 7, Germany 5, Canada 1, France 1, Saudi Arabia 1 |
| Education | Undergraduate 59, graduate 59, master’s 10, PhD 3 |
| Industry | Consulting 65, technology 24, climate and sustainability 10, chemicals 8, semiconductors 7, energy 6, advanced materials 6, pharmaceuticals 5, healthcare and medtech 3, biotechnology 2, aerospace 2 |

Listings can carry multiple tags or countries.

## Runtime and verification

The [local explorer](http://localhost:8811/opportunities) reads the existing public opportunities RPC contract through a loopback service backed by a persistent PostgreSQL database under the ignored artifacts directory. After restarting the service, the browser showed 123 results and 123 detail links. The UK facet returned 19, clearing it restored 123, and Path Finder surfaced imported Renesas and Veolia opportunities. Lint, TypeScript and 92 tests passed. SmartRecruiters verification confirms an active public advert, advert identity, the public Apply control and the employer-issued destination. The downstream form is protected against automated access.

The preview service is running with a 24-hour refresh timer. It reuses the fetch and promotion path, stores revisions and failures, keeps changes needing review out of discovery and uses existing consecutive-miss and direct-confirmation rules for closure. The timer depends on the local process. Its first timed execution is pending. The GitHub Actions workflow can select any registered board and retains scheduled collection in staging. Hosted automatic detail verification, publication and deployment are unverified and pending. The local database is independent of build output.

To reproduce a local batch, run the collector and importer against the same source keys within one hour. Start the service afterwards so there is only one writer. The preview bind values below use a loopback-only example key.

```sh
node scripts/opportunities/collect-smart-details.mjs aecom renesas intuitive
node scripts/opportunities/local-backfill.mjs aecom renesas intuitive
node scripts/opportunities/local-backfill.mjs serve --refresh-daily
STEMTRACK_OPPORTUNITY_SOURCE=supabase SUPABASE_URL=http://127.0.0.1:55434 SUPABASE_PUBLISHABLE_KEY=sb_publishable_local_backfill pnpm run dev --port 8811
```

The 250-listing milestone and 400–500 target remain open. For a hosted release, the existing staging service needs the same detail-review and release path, source-availability schema, Worker runtime bindings, and a verified scheduled run against the staging database. Production changes require separate release authorisation.

[Solidigm undergraduate firmware internships](https://jobs.smartrecruiters.com/Solidigm/744000147613629-2027-undergraduate-software-development-firmware-engineering-internships-us) · [Intuitive mechanical engineering internship](https://jobs.smartrecruiters.com/Intuitive/744000161896235-mechanical-engineering-intern) · [Syngenta seed-production internship](https://jobs.smartrecruiters.com/SyngentaGroup/744000156343349-vegetable-seed-production-intern)
