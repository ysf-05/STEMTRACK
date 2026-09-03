# Known limitations

1. The local dataset is a reviewed snapshot. There is no automatic source re-verification, staleness transition or ATS collector in this sprint.
2. The seed contains no Rolling records. Rolling behavior is covered by automated fixtures, while real UI screenshots cover Fixed and Not stated.
3. Industrial placement, Research placement, Work experience, Insight / spring programme and Scholarship / fellowship have no current approved seed records. They remain valid controlled types in filters and stage-aware personalisation.
4. The two Medtronic umbrella records say “21 US locations” but the workbook supplies five representative structured location records. The UI preserves the concise official display text and does not invent the other 16.
5. Ten records have no source-established work format. The UI says Not stated rather than assuming Varies.
6. Two Climeworks rows have no source job ID and use the documented fallback fingerprint.
7. Doctoral eligibility remains in notes because PhD / Doctoral is intentionally outside the current V1 user taxonomy.
8. The Supabase schema is not ready to freeze until stable source identity, workflow timestamps, controlled policy flags, database privacy rules and uniqueness/indexing are specified.
9. No admin UI, database, scraper, collector, deployment or publication was added.

