# Opportunity import operations

## Purpose

STEMTRACK reads approved real opportunities from a generated local dataset. The spreadsheet is the reviewed source, the importer is the only writer of generated files, and UI components read through `OpportunityRepository`. This keeps the current release local while allowing a future Supabase repository to replace the adapter without rewriting the UI.

## Supported inputs

- `.xlsx`: the complete seven-sheet workbook contract.
- `.csv`: an export of the `Opportunities` sheet using the same row normalisation and validation logic.

Arrays are separated only on semicolons. `location_details` is a semicolon-separated set of `City|Country|Region` records. Blank work format remains blank. `Unknown` pay remains unknown in review data and displays as “Not stated”. Excel serial dates and ISO dates are normalised to `YYYY-MM-DD`.

## Commands

Validate without writing:

```sh
pnpm validate:opportunities data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx
```

Dry-run the importer:

```sh
pnpm import:opportunities data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx
```

Validate and replace generated outputs:

```sh
pnpm import:opportunities data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx --write
```

An alternate destination can be supplied with `--output-dir=path`.

## Generated files

- `data/generated/opportunities.json`: all valid review records, including held records. Never import this file into public UI code.
- `data/generated/public-opportunities.json`: sanitised records that passed every publication gate. The repository reads only this file.
- `data/generated/opportunity-import-meta.json`: source hash, import time, counts, and diagnostics.
- `data/generated/employer-source-registry.json`: future collector routing data from the Employers sheet.

Generated files carry a warning and must not be edited by hand. Change the reviewed source and rerun the importer.

## Publication rule

A real record is public only when all of these are true:

1. `publish === true`
2. `verified === true`
3. `reviewStatus === "Approved"`
4. `contentPolicyStatus === "Clear"`
5. `applicationUrl` and `sourceUrl` are complete HTTPS URLs
6. `isDemo === false`

The rule is implemented once in `isPublishableOpportunity`. The public projection, repository, verification label, Apply action, sitemap, metadata, search, related modules, and My Track all inherit this boundary.

## Identity and duplicates

The primary source identity is `company_id + source_platform + source_job_id`. When the source has no job ID, the documented fallback is `company_id + opportunity_title + location_display_text + application_url`. The normalized value is stored as `sourceIdentityKey`, while `sourceIdentityStrategy` records whether the primary or fallback route was used. IDs and slug suffixes are SHA-256-derived from that identity, so repeated imports of the same source do not create unrelated records.

Duplicate identities are blocking validation errors. The generated ID and slug are also checked for uniqueness.

## Review lifecycle initialization

The current workbook has date-level history, not event-level timestamps. The importer therefore initializes lifecycle fields conservatively:

- `firstSeenAt` uses the reviewed `date_added` source day at `00:00:00.000Z`.
- `lastSeenAt` uses the reviewed `last_verified` source day at `00:00:00.000Z`.
- `reviewedAt` uses that same source day only when a review decision exists; Draft and Needs verification records omit it.
- `lastImportedAt` records the actual importer run timestamp.

Midnight is a precision convention for a known source day, not a claim about the exact event time. No earlier history is inferred. A future database collector should preserve these initial values, update `lastSeenAt` only after observing the listing again, update `lastImportedAt` on each ingestion, and update `reviewedAt` only when an editorial decision is made.

`contentFlagCodes` is the controlled machine-readable review vocabulary. The current codes are `mixed_excluded_business_area`, `requires_manual_policy_review`, `ambiguous_role_scope`, and `sponsorship_unclear`. Human review context remains in `contentFlags` and `internalNotes`; only codes should drive automated policy queues.

## Public-copy boundary

The review artifact preserves source-derived editorial wording for provenance. `toPublicOpportunity` is the sole public transformation: it removes collector and workflow fields, drops process-only instructions, and converts supported source-note phrases into direct applicant-facing facts. The public JSON and repository use the explicit `PublicOpportunity` model; importer output uses `PrivateReviewOpportunity`.

## Validation failures

Diagnostics include severity, sheet, spreadsheet row, column, supplied value, error, and allowed controlled values where relevant. Missing sheets or columns, unresolved companies, taxonomy drift, invalid dates, insecure URLs, malformed location details, duplicate identities, and contradictory publish flags block writes.

Warnings do not block a valid import. Current warnings represent source facts that remain intentionally blank or records using the documented fallback identity.

## Deadline behavior

- `Fixed` requires a real deadline and derives Open, Closing soon, or Closed.
- `Rolling` displays Rolling and carries no deadline date.
- `Not stated` displays Deadline not stated and carries no deadline date.

Missing dates are never silently converted to Rolling.

## Verification checklist

After a write, run:

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

Run the production-like preview and browser audits before release. Do not connect or publish a new source until the review fields and official URLs have been checked.
