# Workbook analysis

## Source

- File: `STEMTRACK_Real_Opportunities_Seed_v1.xlsx`
- Imported copy: `data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx`
- SHA-256: `100e4c444ea98a0a7b81beec323a5d297ec316447a41722409e79b74426412b8`
- Sheets inspected: 7 of 7
- Opportunity rows: 31

## Sheets

| Sheet | Used for |
| --- | --- |
| Opportunities | Canonical record source; 42 columns and 31 records |
| Taxonomy | Exact controlled values and import rules |
| Employers | 13-company source registry and collector routing metadata |
| Source Coverage | Coverage notes and source-level review context |
| Import Notes | Blocking and non-blocking implementation requirements |
| Field Guide | Requiredness and meaning for all 42 source columns |
| QA Summary | Workbook author’s expected counts and coverage checks |

All sheets were read programmatically and visually inspected. The importer now also asserts the presence of every sheet for XLSX inputs and compares the Taxonomy sheet with the application contract.

## Data findings

- 31 rows parse cleanly.
- 30 rows are Approved, Clear, verified and marked publishable.
- One AstraZeneca umbrella internship (`R-259130`) is verified but remains `Hold`, `Needs review`, and `publish=false` because it mixes allowed STEM tracks with an excluded Finance/Capital track.
- All 13 employer IDs in the Employers sheet resolve to existing STEMTRACK companies. Ten employers have selected seed opportunities; Baker Hughes, Thermo Fisher Scientific and ADNOC remain watchlist-only.
- Approved records cover all five V1 regions and all 11 industries.
- Seven rows use fixed deadlines; 24 publishable rows say Not stated. No source row uses Rolling.
- Ten rows leave work format blank because the source does not establish it.
- Two Climeworks rows have no source job ID and therefore use the documented fallback identity.
- All seed rows have `featured=false`.

## Technical formatting

Workbook dates are stored as Excel serials. They are converted deterministically to ISO dates. Boolean cells are preserved as booleans. Lists use semicolons and location records use pipes; commas are retained inside titles and city names. No workbook content was rewritten.

## Trust conclusion

The workbook is internally consistent with its field guide and import notes. The only held row remains deliberately excluded from the public projection. No missing values were fabricated or inferred.

