# Coverage audit and second batch — 13 September 2026

Reproducible detail: opportunity-coverage-2026-09-13.json. Regenerate with:

```sh
node --experimental-strip-types scripts/opportunities/coverage-report.ts 2026-09-13
```

The date is explicit; no network or spreadsheet import is performed by this
report. Categories with multiple values count each record once per category,
so totals can exceed 30. Private review rows are a parallel representation:
there are 31 review rows, 30 public projections and one unpublished held record,
not 61 distinct opportunities.

## Current public coverage

| Type | Count |
| --- | ---: |
| Internship | 18 |
| Graduate role | 7 |
| School-leaver / entry-level role | 4 |
| Apprenticeship | 1 |
| Industrial placement | 0 |
| Research placement | 0 |
| Work experience | 0 |
| Insight / spring programme | 0 |
| Scholarship / fellowship | 0 |

Status: 3 Open, 2 Closing soon, 1 Closed, 24 Deadline not stated, 0 Rolling.
Clinical Study Administrator's recorded deadline was 12 September; its closure
is a date-derived state, not an edited record or a live employer re-verification.

Regions: Europe 12, USA 11, UK 5, UAE 1, Middle East 1. UK is separate from the
Europe navigation bucket; UAE is separate from Middle East. Detailed countries:
United States 11, United Kingdom 5, Germany 4, Netherlands 4, Switzerland 2,
Canada 1, France 1, Greece 1, Saudi Arabia 1, United Arab Emirates 1.
One multi-country record explains why country counts total 31.

Employers: Siemens Energy 5; ASML, Airbus and Johnson Matthey 4 each; Arm, BASF
and Medtronic 3 each; Climeworks 2; Accenture and AstraZeneca 1 each.

Stages: Master's/Postgraduate 16, Graduate/Early Career 12, Undergraduate 12,
School/Sixth Form 4, PhD/Doctoral 0. All 12 undergraduate records lack explicit
year coverage; every controlled year has zero established examples. Do not treat
this absence as eligibility for all years.

Engineering appears in 27 records and Technology in 22. Biology and Medicine
each appear in one, Chemistry in three, Environmental/Earth Science in one.
The machine-readable report contains the full industry/field distributions.

Pay: 23 Paid, 7 Unknown, none explicitly Unpaid. Nineteen records have no salary
detail text; even a supplied salary note does not necessarily establish an exact
amount. Work format: On-site 8, Hybrid 8, Varies 4, Not stated 10, Remote 0.
Twenty-four have no fixed deadline. All 30 public lastVerified dates and all 31
private reviewedAt dates are within 14 days of the audit date.
No duplicate source identities or malformed/missing official URLs were detected
locally. That is not a live-link, eligibility or availability guarantee.

## Recommended second batch: 22 verified records

These are sourcing targets, not invented opportunities or additions to the site.
Use the official programme's actual type; do not relabel an internship as a
research placement merely because it includes laboratory work.

| Target type | UK | Europe | UAE | Middle East excluding UAE | USA | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Industrial placement | 2 | 1 | 1 | 1 | 0 | 5 |
| Research placement | 1 | 2 | 0 | 1 | 1 | 5 |
| Insight / spring programme | 2 | 0 | 1 | 0 | 0 | 3 |
| Work experience | 1 | 0 | 1 | 1 | 0 | 3 |
| Scholarship / fellowship | 0 | 2 | 0 | 0 | 1 | 3 |
| Apprenticeship | 1 | 1 | 0 | 0 | 0 | 2 |
| Internship with explicitly documented undergraduate year | 0 | 0 | 1 | 0 | 0 | 1 |
| **Total** | **7** | **6** | **4** | **3** | **2** | **22** |

Across those targets, seek at least eight records with explicit undergraduate
year requirements (including early-year options), six school-level routes and
five life/environmental-science opportunities. These dimensions overlap; do not
add them to the 22. Seek a wider employer mix, at most three per employer, and
clear pay/deadline facts where the source supplies them. Never invent missing
facts or prioritize unpaid work merely to populate a filter.

Availability is not yet researched. If a type/geography combination has no
credible open source, record the gap and transfer the slot to another weak
combination with owner review; do not manufacture a listing. Preserve IDs through
source identity, review content-policy flags, and publish only after validation.
Also recheck the one newly closed and two closing-soon existing records before
expanding. No sourcing, scraping, record creation or import was done this sprint.
