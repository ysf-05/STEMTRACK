# Opportunity schema review

## Decision

**READY TO FREEZE before Supabase: NO.**

Schema version 1 is ready for this local production release and all 31 source rows fit it without loss of public facts. It should not yet be treated as the immutable database contract.

## 1. Did every workbook record fit cleanly?

Yes for import and UI use. The model represents source identity, editorial state, publication state, taxonomy, detailed geography, concise display geography, optional work format, three deadline modes, pay, eligibility, application/source provenance, verification dates and private review notes. The held AstraZeneca row fits without weakening the gate.

## 2. Genuinely useful fields

- `deadlineType` fixes the previous missing-date/rolling ambiguity.
- `locationDisplayText` plus `locationDetails` handles umbrella records without flooding cards.
- `sourcePlatform`, `sourceJobId`, `sourceUrl`, `applicationUrl`, and `lastVerified` preserve collector-ready provenance.
- `reviewStatus`, `contentPolicyStatus`, `publish`, and `verified` keep independent trust decisions explicit.
- `businessUnit`, `roleFamily`, `contentFlags`, and `internalNotes` are necessary for vacancy-level policy review.
- `sourceOpportunityLabel`, `startDateText`, `durationText`, salary, language, and visa fields materially improve details without inventing structure the source does not provide.

## 3. Redundant fields

- `companyName` duplicates resolved company data, but is valuable for source audits and detecting a workbook/company mismatch.
- `verified` overlaps partly with `reviewStatus`, but represents source checking rather than editorial approval and should remain independent.
- `publish` overlaps partly with the derived gate, but remains a deliberate release switch and should remain.
- `locationDisplayText` duplicates geography presentation, but is necessary for accurate umbrella wording such as “21 US locations”.

No redundant field should be removed before this release.

## 4. Values needing special handling

- Excel serial dates require deterministic UTC-free calendar conversion.
- Blank work format must remain blank.
- Not stated deadlines must not become Rolling.
- Commas occur inside titles and locations, so only semicolons split lists.
- `location_details` needs a dedicated pipe parser.
- Two records require the fallback identity because `source_job_id` is blank.
- The AstraZeneca umbrella listing must remain whole and held; the importer must not synthesize safe subrecords.
- Doctoral eligibility exists in source notes but cannot enter the current V1 stage taxonomy.

## 5. Recommended changes before Supabase

Add these database-facing fields before freezing the Supabase schema:

1. A persisted `sourceIdentityKey` (or separately stored normalized identity columns) plus a unique constraint. The current SHA-derived ID is stable, but the fallback identity itself is not inspectable in the record.
2. Workflow timestamps: `firstSeenAt`, `lastSeenAt`, `lastImportedAt`, and `reviewedAt`. `dateAdded` and `lastVerified` are not enough for later collectors and stale-record transitions.
3. A controlled `contentFlagCode[]` or review-event table. Free-text flags are suitable for the local release but weak for reporting and policy migrations.
4. A private/public storage boundary enforced at the database policy layer so `internalNotes` and review-only records cannot be selected by public clients.
5. Explicit uniqueness and indexing decisions for `(companyId, sourcePlatform, sourceJobId)` and the fallback identity.

These are additive workflow/provenance changes. They do not require UI rewrites because components already use the repository interface.

## 6. Freeze recommendation

Do not freeze the Supabase table yet. Freeze the public TypeScript model and repository behavior for this release, then add the five database-facing provisions above and review them once against a second source batch. After that, schema freeze is reasonable.

