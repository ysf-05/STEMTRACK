# Supabase opportunity schema plan

Historical proposal, superseded by `supabase-opportunities-v1.md` and the versioned
migration in the first implementation branch. The current implementation tests all
controlled types synthetically; it does not import a second real batch.

## Status and boundary

**READY FOR SECOND-BATCH SCHEMA VALIDATION**

This document is a future migration plan, not a Supabase implementation. The application remains on its local generated repository. No project, table, policy, storage bucket, function, secret, collector, or deployment is created by this sprint.

The first reviewed batch has 31 private records and 30 public records. It has zero approved real records for five controlled opportunity types: Industrial placement, Research placement, Work experience, Insight / spring programme, and Scholarship / fellowship. A second reviewed batch must exercise those types before the schema is approved for implementation.

## Proposed tables

### `opportunities`

Stores normalized factual and lifecycle state. Proposed columns:

- `id text primary key` — retain the existing deterministic `opp-…` identifier.
- `source_identity_key text not null` and `source_identity_strategy text not null`.
- `company_id text not null`, `company_name text not null`, `title text not null`, `slug text not null`.
- Factual scalar fields matching `OpportunityCore`, with controlled fields represented as text plus database checks.
- Structured arrays (`industries`, `stem_fields`, `education_stages`, `undergraduate_years`, `locations`, `programme_details`, `eligibility_notes`, `language_requirements`, `tags`) as `text[] not null default '{}'`.
- `location_details jsonb not null default '[]'` with application validation for `{city?, country, region}`.
- `source_platform`, `source_job_id`, `business_unit`, `role_family`, `source_url`, and `application_url`.
- `first_seen_at timestamptz not null`, `last_seen_at timestamptz not null`, `last_imported_at timestamptz not null`, `reviewed_at timestamptz null`.
- `verified boolean not null`, `publish boolean not null`, `featured boolean not null`, `is_demo boolean not null default false`.
- `content_policy_status text not null`, `review_status text not null`.
- `created_at timestamptz not null default now()` and `updated_at timestamptz not null default now()`.

### `opportunity_review_notes`

Private editorial history: `id uuid primary key`, `opportunity_id text not null references opportunities(id) on delete cascade`, `content_flags text[]`, `content_flag_codes text[]`, `internal_notes text`, `review_status text`, `content_policy_status text`, `reviewed_at timestamptz`, `reviewed_by uuid`, and immutable audit timestamps. Append review events instead of overwriting their evidence.

### `opportunity_source_observations`

Optional collector history after the second-batch design review: source snapshot identity/hash, observed timestamps, source status, and normalized payload reference. This table must not become a public API.

## Constraints

- Unique `source_identity_key`; unique `slug`; unique `(source_platform, source_job_id)` when `source_job_id is not null`.
- Check `source_identity_strategy in ('source-job-id', 'fallback-fingerprint')`.
- Check every controlled taxonomy field against the application vocabulary, including `content_flag_codes`.
- Check HTTPS for non-null `source_url` and `application_url`.
- Check `deadline_type = 'Fixed'` requires `deadline`, while Rolling and Not stated require it to be null.
- Check `publish = true` requires `verified = true`, `review_status = 'Approved'`, `content_policy_status = 'Clear'`, `is_demo = false`, and both official URLs.
- Check `first_seen_at <= last_seen_at` and `first_seen_at <= last_imported_at`; do not require `last_seen_at <= last_imported_at` because source and import clocks can differ.
- Reject empty required arrays where the workbook contract requires at least one value.

## Indexes

- Unique B-tree indexes for identity key and slug.
- Partial unique index on `(source_platform, source_job_id)` where the job ID is present.
- B-tree indexes on `company_id`, `deadline`, `last_seen_at`, `review_status`, and `content_policy_status`.
- Partial index for the public gate (`publish`, `verified`) where review and policy are approved/clear.
- GIN indexes for `stem_fields`, `industries`, `education_stages`, `locations`, and `opportunity_type` only after query plans demonstrate benefit.
- Optional full-text search vector for title, company, summary, and tags; keep ranking separate from editorial approval.

## Public projection and security model

Expose a read-only public view or RPC that selects only `PublicOpportunity` fields and repeats the complete publication predicate. Collector identity, lifecycle timestamps, review notes, policy fields, flags, and reviewer identifiers must never be selected. Public-copy sanitization should run before persistence to a public projection or in an audited publication function—not ad hoc in clients.

RLS-compatible policy plan:

1. Anonymous and signed-in end users receive `select` only on the public view/RPC; no direct table access.
2. Editorial users receive least-privilege review access through a server-side role and audited actions.
3. Collector service credentials may insert observations and upsert factual records but cannot approve or publish.
4. Only the editorial publication path may change `review_status`, `content_policy_status`, `publish`, or `reviewed_at`.
5. Service-role credentials remain server-only and are never exposed to the browser bundle.

Before implementation, validate exact roles, JWT claims, denial tests, view security behavior, and whether a security-definer function is actually necessary. Default to invoker-safe views and explicit grants.

## Migration and validation sequence

1. Import a second reviewed batch covering the five absent opportunity types without changing the taxonomy merely to fit the sample.
2. Re-run identity collision, fallback, timestamp, flag-code, and public-leakage tests across both batches.
3. Compare real query needs against the proposed indexes and remove speculative indexes.
4. Create the schema in a non-production Supabase project only after explicit authorization.
5. Backfill private records first, compare deterministic IDs and public projections byte-for-byte where practical, then switch the repository adapter behind feature-level verification.
6. Verify RLS with anonymous, authenticated-user, editorial, and collector test identities before any deployment decision.
