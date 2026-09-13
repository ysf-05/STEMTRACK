# Supabase Opportunities V1 — owner’s migration plan

Design only, 13 September 2026. **Nothing is connected or migrated. No credentials
are needed for this sprint.** The site continues reading the existing repository.

## 1. What Supabase would do

Supabase would give STEMTRACK a database for opportunity facts and the private
review process behind them. You could update an opportunity without regenerating
a source-code file. It would not find jobs automatically, verify eligibility,
create accounts for visitors, or guarantee that employer listings stay open.

## 2. What moves, and what stays

Move the opportunity collection first: its source references, eligibility,
deadlines, location, pay information and publishing decisions. This is the
time-sensitive collection with a repeatable importer and stable IDs already.

Keep Careers, Industries, editorial Company profiles, Insights, taxonomy and site
configuration in code initially. Their content changes less often and benefits
from editorial review. Keep visitor preferences and saved items in browser storage.
Do not change existing opportunity IDs/slugs: that protects bookmarks, links,
search-engine URLs and saved opportunities.

## 3. Proposed initial tables

These names and columns are a proposed design, not an executed migration.

| Table | Purpose | Read access |
| --- | --- | --- |
| private.opportunity_reviews | Complete working record, source identity, timestamps, notes, flags and publishing decision; id is the existing text ID | Authorized editorial/import process only |
| public.opportunities | Approved, sanitized public projection, with the same ID and unique slug; only facts needed by the website | Public read only; no anonymous writes |

Two tables are enough for V1. Source/review metadata stays on the private row;
there is no need for an employer database, event platform or separate taxonomy
service yet. A company_id text field references the existing editorial Company
ID; validate it against the repository rather than inventing a database foreign
key to a Company table that does not exist.

Store identity/title/type/date/URL/publication fields as constrained columns.
Keep controlled multi-value fields as arrays and structured location details as
JSON initially. Preserve all eligibility and explanatory lists without flattening
them into prose. Use unique constraints on public slug and private
source_identity_key. Store calendar deadlines as dates, lifecycle observations
as timestamps, and unknown values as null/empty arrays rather than invented facts.
The detailed field mapping is in opportunity-domain-and-freshness.md.

## 4. How publishing would work

1. Import or edit a private working row. Drafts and held records are not visible.
2. An authorized reviewer checks the official source, application route,
   eligibility and content policy, and records the review time.
3. A controlled server-side publishing operation applies the existing validation
   and public-copy rules. It writes an explicit allowlist of factual fields to
   the public table in the same transaction as the review decision.
4. Holding, rejecting or unpublishing a row removes its public projection in the
   same transaction. Private notes never travel with it.
5. Clear any cached public snapshot after the transaction succeeds. A failed
   transaction must leave the last consistent publication state intact.

This avoids accidentally exposing review columns through an unrestricted
SELECT *. A public record with a passed deadline may remain on its detail page
and in someone's saved list, clearly marked Closed, while being excluded from
recommendations. Withdrawal or loss of publication approval is different: remove
the public projection so it cannot be found by ID, slug, search or saved-item lookup.

## 5. Security expectations

Enable Row Level Security on exposed tables. Give anonymous/public readers SELECT
only on public opportunity rows; give them no INSERT, UPDATE or DELETE access.
Keep the private schema outside the exposed API and deny anonymous access even
if an ID is known. RLS controls rows, not the accidental inclusion of sensitive
columns: separating the public table is deliberate. Avoid views initially; if
introduced later, review their permission behavior and security_invoker setting.
[Supabase RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security)

Use a publishable key for the site's read-only public query, even when that query
runs on the server. Secret/service-role keys bypass ordinary RLS protections and
must never reach browser code, serialized page props, logs or Git. Reserve an
administrative secret for the separate authorized import/publishing process.
[Supabase API key guidance](https://supabase.com/docs/guides/getting-started/api-keys)

Owner access can use the Supabase dashboard and a tightly controlled importer.
This does not require STEMTRACK visitor accounts or a custom admin application.
Before launch, test anonymous attempts to read every private field and held ID,
and attempts to write/delete public rows. All must fail.

## 6. Safely copying the current records

Freeze an export with source commit and checksum. At this audit there are 31 review
rows and 30 public projections, including one now-closed public record; re-count
on migration day. Back up both datasets. Create staging tables first and load
private records using the original text IDs and source identity keys.

Run the same validator, projection and copy sanitization as today. Publish only
approved/verified/policy-clear records with valid official URLs. Compare the full
public projection field-by-field with the frozen repository snapshot, not merely
the count. Check all IDs/slugs, source/application URLs, locations and unknown
values. Confirm the held AstraZeneca record has no public row or route.
Use idempotent upserts by canonical ID and reject conflicting unique source keys.
Never generate replacement IDs during migration.

## 7. How the website would switch

The implemented entry point is lib/opportunities/source.server.ts. It already
returns asynchronously, although today it only loads local JSON. Its future
adapter would make an HTTPS public-read request, validate/map database rows into
PublicOpportunity records, and return createOpportunityRepository(records).

The page renderer supplies those public records to server-rendered pages and a
client data provider. Search, listing filters and My Track consume that snapshot;
they do not open a database connection. Metadata, route existence and sitemap
use the same server loader. Context-specific relationship functions remain pure,
so they do not care where records originated.

At the future switch, introduce one server-only source-selection setting:
repository by default, Supabase only when explicitly enabled. Fetch a consistent
snapshot once per request and use bounded caching with explicit invalidation on
publication changes. Keep unknown-vs-failed reads distinct: a database outage
must not silently convert every detail page into a 404 or publish an empty sitemap.
Define timeout/error handling and cache policy in staging before production.
Do not silently resurrect withdrawn records from an old fallback dataset.

## 8. Staging and production

Use separate Supabase projects and separately scoped keys. A Cloudflare feature
preview must connect only to staging. Do not let a preview write production data
or use production administrative credentials. Keep production traffic on the
repository until staging parity, security and browser checks pass and the owner
explicitly approves the switch.

Preserve server-rendered titles/descriptions, canonicals, sitemap routes and the
current route-rendering strategy. This sprint adds no client fetch waterfall;
the current Vinext build already classifies the catchall as dynamic.

## 9. Future environment variables

No variables are added or required now. Proposed future application names:

| Variable | Where it would be used |
| --- | --- |
| STEMTRACK_OPPORTUNITY_SOURCE | Server only: repository or supabase, default repository |
| SUPABASE_URL | Server adapter: staging/production project URL |
| SUPABASE_PUBLISHABLE_KEY | Server public-read adapter; RLS still required |
| SUPABASE_SECRET_KEY | Separate privileged importer/publisher only; not the site runtime |

Store future values in environment-specific secret/configuration storage.
Never use a NEXT_PUBLIC prefix for secrets. The owner supplies credentials only
when the actual migration is approved, not for this readiness work.

## 10. Rollback

Before the switch, retain the validated repository snapshot and deployment
reference. If database reads fail, an authorized rollback switches the server
setting to the repository and uses normal Git deployment controls. Check for
withdrawals or edits made since the snapshot first; reconcile them into the
fallback so rollback cannot republish something deliberately removed.

During the first migration window, pause editorial writes. After that window,
require a fresh validated export before rollback. Do not delete the database or
rewrite IDs. Record the reason, source version and restored public record count.

## 11. Exact prerequisites for the real migration

- Owner approval of this two-table scope, hosting region, operating cost and access owners.
- Separate staging and production projects created in the later migration task.
- Versioned schema and grants/RLS reviewed; anonymous read/write denial tests pass.
- Backup/export checksums and canonical ID/source-key conflict policy agreed.
- Frozen-data parity: 31 review / 30 public at this baseline, updated on migration day.
- Controlled publishing/unpublishing transaction and cache invalidation proven.
- Public server adapter tested for timeouts, missing rows, outage and withdrawal.
- Browser regression, private-leak checks, metadata/sitemap parity and rollback rehearsal.
- Correct environment-scoped keys, with no administrative key in website bundles.
- Explicit approval of production cutover; no direct promotion from a feature preview.

## 12. What not to build yet

No visitor login, application tracker, saved-item cloud sync, automated scraping,
LLM ranking, continuous freshness monitoring, custom admin portal or migration
of the entire editorial site. No database/runtime dependency is installed in
this sprint. SQL is intentionally not supplied: an executable migration should
follow approval of the public/private contract and be tested in staging.
