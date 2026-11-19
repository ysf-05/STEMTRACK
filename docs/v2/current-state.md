# STEMTRACK V2 baseline

The V2 pilot starts from production main `0d7560d`. The storefront is React and Vinext on Cloudflare Workers. Careers, employers and industries are code-owned. The Worker reads one Supabase public-opportunity snapshot per request. Private review records drive the public projection. My Track stores saves and preferences on the device.

| Measure | 19 November 2026 baseline |
| --- | ---: |
| Employer profiles / registered sources | 74 / 13 |
| Public opportunities / distinct employers | 30 / 10 |
| Private review records / held records | 31 / 1 |
| Public opportunities verified in the prior seven days | 0 |
| University audience and launch country, regardless of expiry | 19 |
| In-scope without a passed recorded deadline | 13 |

The last two counts use the repository catalogue and the V2 filters. The 13 comprise United States 4, Canada 1, United Kingdom 2, France 1, Germany 4, United Arab Emirates 1 and Saudi Arabia 1. Multi-country records count once in the total. Treat all 13 as re-verification candidates. A read-only employer-link probe returned seven HTTP 200 responses, four HTTP 404 responses and two HTTP 429 responses. Those results establish transport behaviour only. Recheck the exact vacancies and application routes before marking them open or closed.

The previous scope favoured engineering (27 of 30 public records). Biology, medicine and environmental science each appeared on one record. Three records with mixed school/graduate tags only documented GCSE or high-school requirements. The V2 scope gate suppresses their discovery while saved links still resolve. Existing employer profiles use broad operating regions with some explicit country tags. Country filters use explicit operating-country tags or country evidence from in-scope published opportunities. Broad-only records stay unmatched by country.

Repeated sample records serialize to roughly 212 KB for 100 entries and 640 KB for 300 before compression. This is a JSON size estimate, not a browser or Worker latency benchmark. Measure RSC transfer, TTFB and mobile interaction after the catalogue grows.
