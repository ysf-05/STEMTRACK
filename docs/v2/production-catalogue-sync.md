# Production catalogue synchronisation

## Audit

On 21 November 2026, remote `main` at `32ec777` had only the staging pilot workflow. GitHub's latest scheduled pilot run was skipped. The production project had the public opportunities RPC and 238 projected records. It lacked the source pilot, links, availability and health tables. The hosted staging project had the lifecycle schema and 30 projected records. This work installed the heartbeat and run-lease schema in staging only.

The Live frontend is on `feat/stemtrack-motion-polish` at `9273b87`. Its release is independent of this workflow. The current main frontend can already consume source availability and keep closed detail URLs resolvable.

## Workflow

The catalogue workflow schedules a full run at **04:17 UTC daily** from GitHub's default branch, `main`. The repository Actions variable `STEMTRACK_PRODUCTION_SYNC_ENABLED` must equal `true` for both scheduled and manual production runs. Staging uses the `stemtrack-staging` GitHub environment. Production uses `stemtrack-production`. Each environment needs its own `STEMTRACK_CATALOGUE_DATABASE_URL` secret. Use the project's PostgreSQL session pooler connection and restrict the production environment to `main`. The runner verifies the host and certificate using the pinned [public Supabase CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt). Update `supabase/prod-ca-2021.crt` when Supabase rotates this CA.

GitHub serialises runs by target. Staging shares a concurrency group with the earlier pilot. The hosted runner also takes a database lease, which expires after two hours if a run is interrupted. Within a run the existing source version checks protect observations, and publication uses the existing reviewed, transactional duplicate checks. Private source snapshots stay in the runner workspace. The Actions summary shows planned, reached and failed sources, along with listing additions, verification or fact updates, reviews and closures. Any failed source makes the job fail visibly, even if the overall coverage still qualifies for the heartbeat.

Each environment also accepts its existing `CONNECTION_STRING` secret. The CLI checks that the connection targets the selected project before issuing SQL. Production's environment is restricted to `main`.

A full run uses the entire registered source inventory. Partial or unsuccessful sources do not count toward coverage. Completing a full run below 95% records the attempt and its latest coverage while preserving the last qualifying success timestamp. Subset runs leave the aggregate alone. Staging always writes the staging environment marker. A complete eligible production heartbeat is fresh for 36 hours.

## Stage before approval

1. Confirm the lifecycle, heartbeat and lease schema is installed on staging. Add the staging environment secret and use the existing default-branch workflow's manual entry point to rehearse a feature ref.

   ```sh
   gh workflow run opportunity-source-pilot.yml --ref feat/production-catalogue-sync \
     -f mode=staging -f source=catalogue:all
   ```

2. Check the job summary, repeat the run and compare stable IDs, source revisions, deadline changes and lifecycle transitions. Inspect the public RPC using an anonymous credential. A staging heartbeat must never cause the production UI to show Live.
3. Test a controlled outage in an isolated rehearsal. Verify it supplies no closure evidence and preserves the last successful timestamp. A seven-day-old verification can move a listing out of active discovery while its history and detail route remain available.

### Rehearsal evidence

Two full runs against the live employer feeds reached 95 of 95 sources. The first added 53 listings to an isolated local staging database. The second added zero and refreshed the verification metadata on all 53 canonical records. No employer deadline changes or closures were observed. A labelled 503 fixture on a separate local database then reached zero of 95 sources, preserved the previous successful timestamp and retained the three real Hollis records it had bound before the simulated outage. No production data was written.

Both hosted staging runs reached 95 of 95 sources. The first published 52 records. The repeat refreshed 49 records, kept all original IDs, published one previously held listing and retired zero. The anonymous staging RPC returned the real heartbeat and the Tracker displayed it as Preview monitoring. Anonymous users had no direct read access to the health or lease tables. [First run](https://github.com/ysf-05/STEMTRACK/actions/runs/44905603163) · [Repeat run](https://github.com/ysf-05/STEMTRACK/actions/runs/44906886682)

## Production change and rollback

Obtain approval before installing production schema, enabling the schedule or dispatching any production writes.

1. Verify the reviewed backend is on `main` with the schedule flag absent or false. Prepare a read-only snapshot of the public and private catalogue projections and lifecycle rows. Confirm the production GitHub environment is restricted to `main` and has the production secret.
2. In production, apply `supabase/stemtrack-source-pilot.sql`, `supabase/stemtrack-source-availability.sql` and `supabase/stemtrack-catalogue-health.sql` in that order. The first adds private source state and audit records. The second adds bindings and a read-only availability projection for the existing public RPC. The third adds the aggregate heartbeat and private lease. Verify privileges and public record counts before running the job.
3. Manually dispatch `opportunity-catalogue-sync.yml` on `main` with `target=production` and `preflight=true` to verify the production secret and schema without allowing catalogue writes. After that passes, set `STEMTRACK_PRODUCTION_SYNC_ENABLED=true` and dispatch with `target=production` and `sources=all`. The job can add validated opportunities, refresh matched listings, place uncertain changes into review, or retire confirmed closures. It keeps IDs and slugs and preserves audit records. Review the exact results against the prior snapshot.
4. Read the production RPC and check the public Tracker after the separately approved frontend release. Review the next GitHub run with event `schedule` and its heartbeat and job summary before declaring the schedule operational.
5. To stop writes, set the flag to false and cancel any in-progress production run. Check the last run and heartbeat. If an interrupted job left a lease, wait for expiry before proceeding. Compare published and review records against the pre-run snapshot before applying any narrowly scoped, audited restoration. Keep audit history and canonical IDs. Disabling the job does not undo earlier writes, and the last qualifying heartbeat ages out automatically.
