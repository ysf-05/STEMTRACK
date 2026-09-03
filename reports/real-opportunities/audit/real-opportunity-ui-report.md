# Real opportunity UI integration report

## Result

Thirty approved real records now appear through the shared repository on Home, Opportunities, opportunity details, Global Search, My Track recommendations, and related career/company/industry modules. Demo records are not mixed into real mode. The existing visual system and branding were preserved.

| High-risk case | Result | Evidence |
| --- | --- | --- |
| Long titles | Pass | Airbus and ASML titles wrap without overlap or horizontal overflow |
| Multi-location | Pass | Medtronic displays “21 US locations” on cards/details while retaining five structured source locations |
| Missing deadline | Pass | Johnson Matthey renders “Deadline not stated”, never Rolling |
| Fixed deadline | Pass | AstraZeneca’s 2026-09-12 deadline renders Closing soon; later dates render Open |
| Salary | Pass | Medtronic’s exact `$26.50–$45.25 per hour (US internship range)` appears without inference |
| No salary | Pass | Paid/Unknown displays naturally without an invented figure |
| Visa text | Pass | Official visa/right-to-work notes render only where supplied |
| Language requirements | Pass | Source language requirements render as structured bullets where supplied |
| School-leaver stage | Pass | Johnson Matthey entry-level records and AstraZeneca Clinical Study Administrator render correctly |
| Master’s-only role | Pass | ASML internships show Master’s / Postgraduate eligibility |
| UAE | Pass | Siemens Energy Dubai internship appears in directory, details, search and filtering |
| Middle East | Pass | Siemens Energy Saudi graduate programme is discoverable with the Middle East filter |
| Held/unpublished record | Pass | AstraZeneca `R-259130` is absent from public JSON, routes, search, related modules, My Track and sitemap; its guessed route returns 404 |

## Actions and trust labels

All visible records are labelled Verified opportunity. Apply uses the workbook `application_url` exactly, opens externally with safe link attributes, and is absent for any record that fails the central gate or is Closed. Official source links use the workbook `source_url` exactly.

## Responsive and diagnostic QA

The targeted suite captured 11 desktop and 6 mobile screenshots. It found no console errors, request failures or horizontal overflow. The full regression suite passed 23 journeys and crawled 171 routes with zero diagnostics.

