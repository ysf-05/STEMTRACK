# Opportunity import report

## Outcome

The supplied workbook imported successfully with 0 blocking errors. The review dataset contains all 31 valid rows; the public dataset contains only the 30 rows that pass the central publication rule.

| Measure | Result |
| --- | ---: |
| Rows discovered | 31 |
| Valid rows | 31 |
| Publishable rows | 30 |
| Held rows | 1 |
| Closed rows as of 2026-09-03 | 0 |
| Duplicate identities | 0 |
| Unresolved companies | 0 |
| Blocking errors | 0 |
| Warnings | 12 |
| Employer registry records | 13 |

Schema version: `1`  
Review dataset: `data/generated/opportunities.json`  
Public projection: `data/generated/public-opportunities.json`

## Counts by opportunity type

| Type | Workbook | Public |
| --- | ---: | ---: |
| Internship | 19 | 18 |
| Apprenticeship | 1 | 1 |
| School-leaver / entry-level role | 4 | 4 |
| Graduate role | 7 | 7 |
| Industrial placement | 0 | 0 |
| Research placement | 0 | 0 |
| Work experience | 0 | 0 |
| Insight / spring programme | 0 | 0 |
| Scholarship / fellowship | 0 | 0 |

## Public counts by education stage

Multi-stage records count once in every applicable stage.

| Stage | Records |
| --- | ---: |
| School / Sixth Form | 4 |
| Undergraduate | 12 |
| Master’s / Postgraduate | 16 |
| Graduate / Early Career | 12 |

## Public counts by V1 region

| Region | Records |
| --- | ---: |
| UK | 5 |
| USA | 11 |
| UAE | 1 |
| Europe | 12 |
| Middle East | 1 |

The workbook total has 12 USA records; the difference is the held AstraZeneca record.

## Public counts by industry

Multi-industry records count once in every applicable industry.

| Industry | Records |
| --- | ---: |
| Advanced Materials | 9 |
| Aerospace | 4 |
| Biotechnology | 1 |
| Chemicals | 8 |
| Climate & Sustainability | 3 |
| Consulting | 1 |
| Energy | 5 |
| Healthcare / MedTech | 3 |
| Pharmaceuticals | 1 |
| Semiconductors | 7 |
| Technology | 22 |

The held AstraZeneca record accounts for the workbook/public difference in Biotechnology, Pharmaceuticals and Technology.

## Public deadline states on 2026-09-03

- Open: 5
- Closing soon: 1
- Deadline not stated: 24
- Rolling: 0
- Closed: 0

## Taxonomy changes

Added exact support for Apprenticeship, Work experience, and School-leaver / entry-level role. All three appear in filters and stage-aware personalisation even where the seed has zero current records. Added `deadlineType` with Fixed, Rolling and Not stated semantics.

## Warnings

- Ten blank work-format cells were preserved as unstated.
- Two Climeworks rows used the fallback fingerprint because the official source job ID is blank.

Warnings are non-blocking and traceable to the source. No values were guessed.

