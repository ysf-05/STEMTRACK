# Opportunity source parity — 15 September 2026

**Local PostgreSQL + Data API test double only. Hosted Supabase acceptance pending.**

All 19 routes were tested with JavaScript disabled. Main rendered text, opportunity
card content, page title, description and canonical URL matched exactly. Counts
are rendered opportunity cards (on detail pages, related cards, not the primary
opportunity). Sitemap content matched exactly too.

| Route | Static cards | Database-backed cards | Content/SEO result |
| --- | ---: | ---: | --- |
| `/opportunities` | 30 | 30 | PASS |
| `/opportunities/medtronic-engineering-intern-summer-2027-7ea72fdd` | 3 | 3 | PASS |
| `/opportunities/siemens-energy-siemens-energy-graduate-program-hot-gas-path-repair-enginee-7af3c6dc` | 3 | 3 | PASS |
| `/opportunities/asml-physics-optics-photonics-internship-investigation-of-optical-systems-f80041bb` | 3 | 3 | PASS |
| `/opportunities/airbus-aggp2027-plant-industrialisation-and-business-management-a55f8c7a` | 3 | 3 | PASS |
| `/companies/asml` | 3 | 3 | PASS |
| `/companies/medtronic` | 3 | 3 | PASS |
| `/companies/siemens-energy` | 3 | 3 | PASS |
| `/companies/airbus` | 3 | 3 | PASS |
| `/companies/microsoft` | 0 | 0 | PASS |
| `/careers/materials-scientist` | 2 | 2 | PASS |
| `/careers/battery-scientist` | 3 | 3 | PASS |
| `/careers/semiconductor-process-engineer` | 2 | 2 | PASS |
| `/careers/data-scientist` | 3 | 3 | PASS |
| `/careers/technology-consultant` | 3 | 3 | PASS |
| `/industries/advanced-materials` | 9 | 9 | PASS |
| `/industries/semiconductors` | 7 | 7 | PASS |
| `/industries/healthcare-medtech` | 3 | 3 | PASS |
| `/industries/technology` | 22 | 22 | PASS |

## Additional evidence

- Source and local target: 31 exact review records, 30 public, one held.
- No changed IDs, slugs, source identities, optional-field presence, arrays, timestamps, flags or URLs.
- Public SHA-256: `77129d80d14519bf5979b031dff74c504c7b1c12f64bd6cb89c54566b7184767`.
- Review SHA-256: `15c269ec83b761a8e986424491e406189010d1dba492ae96c5f213f4dcc34f37`.
- One database snapshot per document request, shared by metadata, route checks and rendering.
- A local database edit changed HTML on the next request without rebuilding.
- Withdrawal returned 404 and removed the sitemap URL; restoring returned 200.
- Simulated outage returned readable 503/no-store/Retry-After; recovery returned 200.
- Desktop/mobile checks found no horizontal overflow or browser errors.
- Siemens and Climeworks titles/summaries were present in HTML and rendered cards.
  No card bug was reproduced; older search extraction is not evidence of a current rendering defect.

Full public text and metadata comparison evidence remains in the ignored local
`artifacts/supabase-parity/matrix.json`. Browser evidence is in
`artifacts/product-trust/results.json`,
`artifacts/supabase-full/interaction-test-results/results.json`, and
`artifacts/supabase-real/real-opportunity-playwright-results.json`.

These tests do not certify hosted Supabase key handling, API exposure, project
grants, network latency or Cloudflare staging configuration. Repeat against a real
staging project before cutover. No remote database was contacted for these tests.
