# Supabase Opportunities V1 — owner guide

Status: **CODE READY — REMOTE SUPABASE SETUP REQUIRED** (15 September 2026).
No remote project has been created, linked, populated or changed. The hosted feature
preview remains static until staging is supplied and explicitly configured.

## What changed, and what did not

Only opportunities can now be read from Supabase. Careers, company editorial
profiles, Industries, Insights, taxonomy, preferences and saved items stay where
they are. There is no visitor account system, Supabase Auth, scraper, or new batch.
The normal site design, titles, descriptions and recommendation scoring are unchanged.

The previous readiness branch was not merged into main. This branch starts from
main `df09e9591628038bd47346ad355eab5afdb45f56` and reuses its tested server/client
data boundary. Existing correct matching and saved-ID logic were not rewritten.

## What the database stores

| Table | Contents | Visitors |
| --- | --- | --- |
| `private.opportunity_reviews` | Exact review record, original source identity/timestamps/flags/notes, sanitized public draft, source position | No access |
| `public.opportunities` | Public factual projection only, stable ID/slug and indexed factual columns | SELECT only |

The existing camelCase record is preserved as JSONB, including arrays, structured
locations, absent optional fields and exact timestamp strings. This deliberately
avoids timezone normalization or null-versus-absent transformations. Generated
columns index canonical ID, slug, employer, type and deadlines without maintaining
two editable copies of those facts. A private generated column indexes source
identity; source-platform/job-ID pairs are unique when a job ID exists.

This is a documented change from the earlier proposed all-column schema: JSONB
preserves exact domain parity, while checks and generated indexes retain database
integrity. It is not a new opportunity model. All nine existing types are accepted,
including the five empty categories; doctoral education is also representable.

Public JSON has an explicit database and runtime allowlist. No review fields can
be included. Both tables have RLS enabled; anonymous and authenticated visitor
roles have no INSERT, UPDATE, DELETE or TRUNCATE grants. The private schema is not
exposed in the Data API. The public snapshot function is security-invoker, not an
RLS-bypassing privileged function. There is no administrative website key.

The projection trigger runs with a fixed empty search path. Only the database
owner/operator can edit review rows. A held/unpublished row removes its public
projection in the same transaction. Approved projections must validate and agree
with every original factual field except the explicitly sanitized copy fields.
Public-copy sanitization reuses the existing TypeScript publisher. Do not edit the
public table directly or bypass the prepared import workflow.

## Exact remaining setup steps

These are owner/authorized-operator steps, **not actions already performed**.

1. Create a **separate staging Supabase project**, choosing its region and cost.
   Record its name, reference ID and project URL. Do not use an existing production
   database. Enable its Data API with `public` exposed; never expose `private`.
2. Give the operator access to staging and obtain its project URL and
   `sb_publishable_…` key from the Connect dialog. Keep the database password in a
   password manager. Do not paste passwords, secret keys or tokens into chat/Git.
3. Install the official Supabase CLI and a PostgreSQL client. From this feature
   checkout run `supabase link --project-ref <STAGING_REFERENCE>`. Confirm the
   reference against step 1 before proceeding. Back up any existing staging data.
4. Review `supabase/migrations/20260915000000_opportunities_v1.sql`. Run
   `supabase db push --dry-run`, inspect the target/migration, then have the
   authorized operator run `supabase db push`. **Never run a linked/remote reset.**
5. Run `pnpm supabase:prepare`. It validates the original workbook and generates
   `artifacts/supabase/import.sql` and `source-snapshot.json`. The expected current
   source is 31 review records, 30 public and one held. The SQL contains private
   review notes: keep it private, outside Git and public attachments.
6. Using staging's Connect details, configure `PGHOST`, `PGPORT`, `PGUSER`,
   `PGDATABASE` and certificate verification for the PostgreSQL client. Run
   `psql -W -v ON_ERROR_STOP=1 -f artifacts/supabase/import.sql` (password prompt).
   Use verified TLS for remote connections; obtain the correct root certificate
   from Supabase's connection guidance if your client requires it. The import is
   atomic, repeatable, and aborts if the target IDs/counts do not reconcile. It
   never deletes omitted target records.
7. Run `psql -W -v ON_ERROR_STOP=1 -f supabase/tests/opportunities_security.sql`.
   Export the review records in position order and compare them with the frozen
   source using `reconcileRecords`; this verifies private timestamps/flags too.
   Verify the Data API itself cannot expose private rows or grant visitor writes.
   Local PostgreSQL tests are not a substitute for this hosted check.
8. Set staging `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in an ignored local
   environment or your secure shell environment. Run `pnpm supabase:parity`.
   This makes **public read-only** requests and compares every public field,
   identity and source order. Do not enable fallback during this check.
9. In **feature-preview-only** Cloudflare Git build configuration, set the four
   values in the next section. Never change shared production settings as a
   shortcut. If your Cloudflare setup cannot scope variables to this feature,
   first provision a separate staging Worker/project rather than changing the
   production service. Request a new Git-created preview; no manual deploy.
10. Compare the static preview and this real Supabase preview with
    `STATIC_URL=<static-preview> DATABASE_SITE_URL=<supabase-preview> pnpm test:supabase:pages`
    (do not set `LOCAL_DATABASE_TEST_DOUBLE`). Run the existing browser/save suites
    against that preview too. Complete hosted SQL/API security tests and reconcile
    31 review / 30 public IDs and fields before approving a cutover.

## Cloudflare configuration — the four required values

| Setting | Staging feature preview | Production during this sprint |
| --- | --- | --- |
| `STEMTRACK_OPPORTUNITY_SOURCE` | `supabase` | Leave unset or `static` |
| `STEMTRACK_OPPORTUNITY_FAILURE_POLICY` | `error` | Unchanged |
| `SUPABASE_URL` | Staging project HTTPS URL | Not needed yet |
| `SUPABASE_PUBLISHABLE_KEY` | Staging publishable key | Not needed yet |

Keep existing `STEMTRACK_DEPLOYMENT_ENV=preview` for hosted feature previews so
they remain noindex; production retains its existing production value.
The Worker also sets `X-Robots-Tag: noindex` on `*.workers.dev` hosts regardless of
shared build variables. This protects version previews even if Cloudflare's shared
build configuration uses production metadata; custom-domain indexing is unchanged.

Build variables alone normally do not become Worker runtime variables. The Vite
configuration now explicitly copies the four selected values into the ignored
generated Worker configuration **only when a source is explicitly selected**.
The runtime reads `cloudflare:workers` bindings. Values are not inlined into client
code. No secret/service-role key, database password or access token is required by
the website. Do not set them there. For local Wrangler tests use ignored `.dev.vars`
based on `.env.example`, or explicit local-only `--var` options.

A publishable key is designed for public reads and still depends on RLS/grants;
it is not an administrative credential. Secret/service-role keys and database
passwords bypass or control protected data and must never appear in browser
bundles, screenshots, Git, or application logs. This implementation uses no secret
key, even for its server-side public reads. The administrative import uses the
operator's database connection separately.

## Adding or editing an opportunity after cutover

**For new prompt-driven additions, use [the agent-operated batch workflow](prompt-opportunity-workflow.md).**
The owner can delegate research and listing-level approval to the agent. Its
insert-only path cannot overwrite the live collection and does not require the
owner to inspect every listing. The full-snapshot instructions below remain for
separately authorized edits/migration work, not routine add-only batches.

There is no new admin portal in V1. The owner supplies/reviews facts; an authorized
operator runs the validated importer. This does not require React edits or a site
rebuild for each record change.

1. Export the **current database** review collection into a private working JSON
   file (`{"records":[...]}`), preserving position order. Back it up. After cutover,
   do not start edits from the old repository seed: that would overwrite newer data.
2. For a new record, use the existing reviewed workbook/CSV importer to create its
   canonical identity, then append it to that working collection. For an edit,
   preserve ID, slug, sourceIdentityKey and lifecycle provenance. Change only facts
   supported by the official employer source. Set observed/review timestamps to
   the actual observation; do not guess eligibility, pay or deadlines.
3. Work in Draft/Hold with `publish=false`. The owner reviews the source and policy.
   Publishing requires Approved, Clear, verified, non-demo and valid HTTPS source
   and application URLs. Existing copy sanitization produces the public projection.
4. Run the existing source validator for workbook/CSV changes, then
   `node --experimental-strip-types scripts/opportunities/database-cli.ts prepare /absolute/path/review-working.json`.
   This also validates JSON shape, taxonomy, company identity, workflow data,
   uniqueness, publication consistency and the sanitized public projection.
5. Review the generated SQL and snapshot. Apply to staging first, compare changed
   records and repeat parity/security checks. Have the owner approve the exact
   change before applying that import to production via the normal database process.
   The entire upsert is a transaction; a failed constraint rolls it back.
6. Reload the site. The next server request uses the updated public snapshot.
   Existing open browser tabs receive updates on reload/navigation, not live push.

### Closing versus withdrawing

The existing model derives Closed from a **real fixed deadline**; it does not have
a separate manual status column. Preserve that convention. If the employer's
verified deadline has passed, leave the public factual record: detail pages and
saves show Closed, while discovery excludes it. If the employer closes early or
withdraws a listing without a confirmed deadline, set `publish=false`, use Hold,
and record the observation privately. Do **not** invent a past deadline to obtain
a Closed badge. That withdrawal removes the public detail/search/saved resolution.
Adding a manual closure field later requires an explicit domain change, not a
hidden database-only status that the UI ignores.

## Rendering, failure and rollback

The adapter uses a public, read-only scalar JSON RPC so the collection arrives as
one consistent PostgreSQL snapshot without the Data API's row pagination cap.
Runtime validation rejects malformed, duplicate or private payloads. Ranking stays
in the existing application functions. Metadata, routes, sitemap, server HTML and
the client provider share a request-scoped snapshot; no client-only data waterfall.
The Cloudflare wrapper uses request-local storage, not a persistent cache. Supabase
HTML/RSC/XML responses and upstream reads are no-store. No Next.js ISR assumptions.

In strict mode, missing configuration, timeout, redirects, bad data and unavailable
reads are observable failures. Logs contain only bounded safe reason codes, never
response bodies or credentials. The HTTP boundary returns a readable temporary
unavailable page with HTTP 503, noindex, no-store and Retry-After, rather than an
empty catalogue or a false 404. A valid empty database remains genuinely empty;
it does not trigger resurrection of old records.

`STEMTRACK_OPPORTUNITY_FAILURE_POLICY=static` is an explicit optional migration-window
fallback. It logs every fallback and uses the retained repository snapshot. Keep
it **off for parity tests**. It can resurrect withdrawn/edited data if the snapshot
is stale, so enable it only with an approved, reconciled snapshot and paused writes.
The recommended post-cutover policy is strict temporary-unavailable handling.

To roll back deliberately: freeze editorial writes, export and reconcile every
change/withdrawal since the seed, prepare a validated static snapshot containing
those changes, and have the owner approve switching the source back to `static`
through normal Git deployment controls. Do not delete/reset the database or change
IDs. Keep the previous Worker version and a database backup for comparison. A
rollback using the original seed is safe only while the dataset is still frozen.

## Final production cutover and second batch

Do not merge or switch production until the hosted staging checks above pass.
After separate approval, create/identify the production project, back it up,
repeat the same migrations/import/security/ID/field checks, and configure production
with **production-only** public-read values. Let the approved main-branch Git build
handle release. Confirm live SSR, saves, sitemap, public reads and denied writes.

The next opportunity batch should use that same private review → validated staging
import → owner approval → production publish process. Do not mix it into this
migration. The current code can represent every existing opportunity type, but
the system is **not ready to accept a production second batch until hosted setup,
security, parity and cutover are complete**.

## Reference and validation limits

Local tests execute real PostgreSQL SQL/RLS through development-only PGlite, with
a small loopback Data API test double for HTTP/browser testing. They are not the
Supabase gateway/PostgREST stack. Hosted key routing, actual grants inherited from
the project, environment scoping, TLS and latency remain staging acceptance gates.

- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase API security](https://supabase.com/docs/guides/api/securing-your-api)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Version-controlled migrations](https://supabase.com/docs/guides/local-development/database-migrations)
- [Cloudflare fetch behavior](https://developers.cloudflare.com/workers/runtime-apis/fetch/)

The old `supabase-opportunity-schema-plan.md` is historical design material; this
guide and the tested migration are the implementation source of truth. No second
batch is needed to exercise the schema: synthetic test rows cover empty types and
are never committed to the real dataset or uploaded remotely.
