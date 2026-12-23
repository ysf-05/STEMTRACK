# Employer mix and sourcing options

See [continuous employer discovery](continuous-employer-discovery.md) for the current schedules, new boards and integration checks.

## Public catalogue on 22 December 2026

The [production checks](daily-opportunity-quality.md) grew the catalogue but concentrated it. Of 257 visible opportunities at 31 employers, AECOM supplied 74 and Astera Labs 36. The two account for 42.8%, the top five for 60.7%. The 70 additions came from six employers. Counts describe visible inventory, including roles awaiting a second verification check.

Discover defaults to **Employer mix** for guests without a saved stage. A saved stage still opens **For you**. The [Tracker mix](https://stemtrack.org/opportunities?sort=mix) is optional. After all existing filters, take one job per employer in recency order, then each employer's second job and so on. Repeated employer names ignore case and whitespace. This ordering runs on the existing public snapshot, adds no database reads and changes no record or eligibility rule.

On this snapshot, newest-first showed three employers in seven rows. Mix showed seven, and 30 distinct employers on the first Tracker page. Run `BASE_URL=http://localhost:3214 node tests/wayfinding-playwright.mjs` against a local preview to measure a later snapshot.

## Which boards could diversify sourcing?

| Source | Best use | Limit |
| --- | --- | --- |
| [Gradcracker](https://www.gradcracker.com/search/all-disciplines/engineering-work-placements-internships) | UK engineering, industrial placements and applied science | 2,804 placements/internships displayed when checked. [Terms](https://www.gradcracker.com/legal) restrict automated collection. Seek a feed agreement. |
| [EURAXESS](https://euraxess.ec.europa.eu/jobs/search) and [ORISE](https://orise.orau.gov/internships-fellowships/undergraduates.html) | European research groups and US undergraduate labs | EURAXESS displayed 6,744 broad results. Separate funded positions from generic programmes and already-qualified research posts. Check each intake and access rights. |
| [Arbeitnow](https://www.arbeitnow.com/blog/job-board-api) | German technical placements and working-student roles | One public API response had 300 entries and 183 employer names. 16 titles across 12 names matched student, trainee, intern, graduate, Praktik or Werkstudent terms. Some were sales or finance. These are leads only. |
| [Jooble](https://help.jooble.org/en/support/solutions/articles/60001448238-rest-api-documentation) | Country-specific pilot, especially where direct ATS coverage is thin | A separate key per country. Check the permitted use and the share of results traceable to an employer before scheduling. |
| [Adzuna](https://developer.adzuna.com/docs/terms_of_service) | Wider free public search with provider links and attribution | Review licensing for derived counts, full descriptions and any wider reuse. |

Counts are snapshots of different populations. Never add them together or count them as STEMTRACK inventory. No new third-party feed, paid account or automated job was activated for this release.

For an approved pilot, prioritise employers absent from the current catalogue, then underrepresented disciplines and countries. Deduplicate employer requisitions before fetching details. Reuse official employer evidence, exclusions, tagging, application and lifecycle checks. Measure new employers with verified roles and distinct qualifying vacancies per 100 detail checks alongside bytes per new listing. Keep rejected leads off Supabase. A missing entry in an aggregator cannot confirm closure.
