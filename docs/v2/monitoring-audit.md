# Tracker monitoring and verification

## 26 December 2026 audit

The [daily run](https://github.com/ysf-05/STEMTRACK/actions/runs/51937855952) completed at 11:07 UTC. It reached 118 of 124 sources (95.16%), refreshed 212 records, added zero and closed eight. Six feeds triggered the mass-removal guard. Inspect Bosch, Veolia, UKAEA, ServiceNow, Graphcore early careers and Southern Water early careers before accepting any inventory reset.

The old Tracker displayed “Monitoring not configured” on a failed status request. A browser test reproduced this with a 503 while the production RPC held a qualifying result. A slow request could exceed the old 1.2 second timeout. No trace established why the specific original request failed.

## What to check

1. Compare the full run summary to the [public heartbeat](https://stemtrack.org/api/catalogue-health). Live requires a production run whose success and attempt timestamps match, no more than 36 hours old, with at least 95% source coverage. The sync writer advances both timestamps together on success. A newer failed attempt preserves the previous success but displays Updates delayed. Subsets cannot advance the heartbeat.
2. A successful empty heartbeat returns 200 with null. Transport errors return 503 and may include the last known result for context. The Tracker offers retry, one bounded recovery check and a check on returning to a stale tab. A failure cannot show Live.
3. Check visible warnings separately. The summary flags a warning share above 5% and lists the largest queues. In the audited run AECOM alone had 58 unconfirmed records. Review board health before investigating individual listings. A blocked form cannot prove closure or renew verification.
4. Inspect the source report by method. Student searches returned 2,700 rows, 473 candidates and zero confirmed applications. Application blocks saved 363 further detail calls. Dedicated early-career boards returned 125 rows with 58 confirmations. Research feeds returned 321 with 53 confirmations. Confirmations include existing records. Compare new unique listings separately.

## Daily work and costs

- Keep one daily full scan on main. Membership, deadline expiry, missing records and changed evidence are always evaluated. Missing posts need two complete observations at least 24 hours apart and direct confirmation. A failed check receives a retry before a seven-day warning, then unresolved records leave discovery while their history remains.
- For linked, active Greenhouse, Lever and Ashby records with unchanged full detail and posting hashes, stagger repeat application probes every 3–4 days in the first fortnight and 2–3 days thereafter. Allow six hours of run-time variation. Warnings, prior failures, changed URLs, missing evidence and deadlines within seven days bypass deferral. A deferred probe preserves the previous verification date and skips the review-row refresh.
- The Worker shares the five status fields for ten minutes, backs off for three minutes on failure and reuses the existing half-hourly programme check. A newer production attempt invalidates the older catalogue on demand. Ordinary catalogue caching, stale fallback and database limits remain in force.
- The audited run returned 8.82 MB of SQL results with 3.56 MB of database-wide temporary writes during the run. Repeating that result volume once daily for 31 days gives about 273 MB before protocol overhead. Website traffic, separate queries and storage are additional. Inspect the billing dashboard independently.

## Sourcing and checks

[Neptune Medical](https://neptunemedical.com/jobs/) embeds the neptunemedical Greenhouse board. [Heartflow](https://www.heartflow.com/about/careers/) links to heartflowinc. Both use targeted title filters and complete inventory checks. Duties distinguish medical-device audits, cell therapy and scientific writing from software work. The sample did not justify another top-level category.

Run `node tests/rehearse-employer-feeds.mjs --targeted` against disposable local Postgres. The ten-board sample contained 500 postings, 88 early-career candidates and 26 local inserts. On an identical replay, 26 direct application probes were deferred, one application was checked again, and there were no additions or retirements. These are sample results, not projected production growth.

A separate reviewed batch added seven unique internships. The public Tracker went from 364 to 371, including 199 accessible to undergraduates. All seven detail pages and application destinations were checked. The deployed category bar counted 12 healthcare roles. The new classifier also recognises the medical writing role for a total of 13 on that snapshot.

Use `node tests/tracker-monitoring-playwright.mjs` for the heartbeat states and `node tests/worker-navigation-playwright.mjs` against a local compiled Worker for the outage and mobile recovery flows. For deployment and rollback see [production sync](production-catalogue-sync.md). No new secrets, schema, service or timer are required.
