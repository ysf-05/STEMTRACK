# Employer discovery and intake

## Two jobs on main

| Job | UTC schedule | Data access and output |
| --- | --- | --- |
| [Employer discovery](../../.github/workflows/opportunity-discovery.yml) | Tuesday and Friday at 02:43, also manual | GitHub read access only. No database connection. See the run summary for employer leads, employer-linked boards, shortlist counts and failed checks. |
| [Catalogue sync](../../.github/workflows/opportunity-catalogue-sync.yml) | Daily at 04:17 when STEMTRACK_PRODUCTION_SYNC_ENABLED is true | Existing production environment, lease, review checks, source history, catalogue updates and heartbeat. Only the complete-board registry counts towards coverage. Workday search keeps its own disabled flag. |

GitHub schedules can start late. A successful discovery job cannot set the Tracker to Live. The daily job must complete under the existing quality rules and reach at least 95% of the full registry. The public heartbeat must be no older than 36 hours.

## Where new employers come from

1. Sample up to three pages of the [Arbeitnow public API](https://www.arbeitnow.com/blog/job-board-api). Group related titles by employer, deduplicate across channels, exclude unsuitable employers and roles, separate existing coverage and rank underrepresented fields first. [Arbeitnow UK](https://www.arbeitnow.co.uk/) denied the GitHub runner with HTTP 403. Hosted checks skip it. Do not proxy or work around the block.
2. Rotate 12 of 33 [reviewed careers URLs](../../scripts/opportunities/discovery-employers.json) each week, plus up to four matches from current leads. Only approved URLs and supported ATS hosts can be requested. Skip denied or ambiguous robots policies. Employer names and tenant hints from feed content never direct network requests.
3. [1KOMMA5°](https://1komma5.com/de/ueber-uns/jobs/) links to its [Personio board](https://1komma5grad.jobs.personio.de/). The discovery job checks its [public XML feed](https://developer.personio.de/v1.0/reference/get_xml), reconciles IDs and links, and isolates internship and working-student contracts. English feed selection still returns mixed languages and missing descriptions. Neither a city nor the employer's registered office establishes the vacancy country.
4. For a new employer, review the employer identity, official link, rights of access, ATS ownership, editorial policy, duplicate boards and representative live applications once. Add an approved company profile and [board](../../scripts/opportunities/approved-employer-boards.json) through a tested PR. Only approved employers enter unattended vacancy intake. A lead cannot publish or retire anything.

The five new daily boards are [BioAgilytix](https://www.bioagilytix.com/about/careers), [Basecamp Research](https://www.basecamp-research.com/fellowship), [Genesis Molecular AI](https://www.genesis.ml/careers), [Owkin](https://www.owkin.com/careers) and [Masdar](https://masdar.ae/en/careers/). The registry has 105 boards across 104 employers. Costello Medical's public feed did not validate. Its careers page remains a discovery candidate.

## Quality and cost controls

- Lever uses the structured country, separate requirement lists and supplementary conditions. Explicit role requirements override broad programme eligibility. Preferred qualifications alone grant no entry route. Conflicting geography, policy concerns and unsupported stages stay out of new publication.
- Greenhouse keeps country evidence across multiple locations. A legacy redirect must preserve the exact tenant and requisition on the canonical host and return the vacancy form.
- SmartRecruiters retains the full ID inventory. A change in the reported total allows one fresh scan from page zero. No partial inventory establishes closure. Check saved vacancies first, then prioritise less represented functions and student opportunities. A protected form stops later detail requests for that board on this run. No successful verification is recorded for them.
- The earlier reviewed US batch can reuse approved wording when the source text digest, title, exact location, identity and URLs still agree. It still requires a fresh application check. Selected unlinked imports from Abbott, Johnson Matthey, Biogen and AstraZeneca enter the existing conservative link recheck. A reachable page alone cannot renew a verification date. Two unsuccessful checks at least 12 hours apart start the seven-day warning. Existing saves survive removal from active discovery.
- Discovery uses no Supabase reads or writes. The daily job still transfers and stores state for registered employers. Inspect Postgres result bytes, database size, per-source failures and blocked detail counts in its summary. Result bytes exclude protocol overhead and other organisation traffic.

## Reproduce and recover

Run the following from the repository root without database configuration.

```sh
node --test tests/continuous-discovery.test.mjs
node tests/rehearse-employer-feeds.mjs
node scripts/opportunities/discovery-scan.mjs
```

The integration test uses a temporary local Postgres database, checks ten public boards, and replays the same HTTP responses in memory. It fails on duplicate inserts, incomplete coverage or missing refreshes. The temporary database is removed even on failure. The discovery command writes a local report under the ignored artifacts directory. Hosted runs retain the summary without raw job bodies.

On 23 December 2026 the [isolated ten-board rehearsal](https://github.com/ysf-05/STEMTRACK/actions/runs/51275183692) saw 2,692 postings, selected 68 early-career candidates and processed 19 details. AbbVie blocked an application, deferring 49 more requests. Nine qualified in the test database and all nine refreshed on replay with zero additional inserts. Eight came from Commonwealth Fusion Systems and one from Genesis. Production has existing records and can yield fewer additions.

Disable Employer discovery independently in GitHub Actions if access rules change. If daily intake is suspect, disable STEMTRACK_PRODUCTION_SYNC_ENABLED, review the affected source report and compare the private audit history before restoring individual records. Reverting the code does not roll back catalogue writes. Keep held data and saved IDs intact.
