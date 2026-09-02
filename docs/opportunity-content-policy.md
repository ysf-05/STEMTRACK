# Opportunity content and exclusion policy

## Scope

Opportunity review happens at listing level. An employer profile is never a blanket approval or rejection: a suitable technical placement and an unsuitable role can exist within the same organisation.

Every future imported record should retain its original title, employer, business unit, location, description, source URL and verification date. The review decision must be traceable to evidence on that record.

## Suggested fields

The existing opportunity shape can be extended before any ingestion work begins:

- `businessUnit?: string` — the named division, practice, laboratory or operating unit.
- `roleFamily?: string` — a controlled role grouping such as engineering, research, data, healthcare, operations or technical consulting.
- `contentFlags?: string[]` — review signals such as ambiguous-employer-scope, prohibited-role-family, missing-source or insufficient-detail.
- `reviewStatus?: 'unreviewed' | 'approved' | 'excluded' | 'needs-review'` — the editorial state of the individual listing.

## Review sequence

1. Preserve the source record and source URL.
2. Classify the listing from its actual responsibilities, business unit and requirements.
3. Apply exclusion rules to the listing, not the employer name alone.
4. Send ambiguous records to manual review; do not infer approval from adjacent listings.
5. Record the reason for approval, exclusion or escalation and the review date.
6. Re-review when the source changes or becomes stale.

## Neutrality safeguards

- Do not infer suitability from prestige, employer size or featured status.
- Do not treat one approved business unit as approval for every unit.
- Do not hide a valid technical listing because an employer also operates in an excluded area.
- Do not publish a listing when its role family or responsibilities are too vague to review.
- Keep matching separate from review: a listing must first be approved, then ranked against user preferences.

## Implementation boundary

This document defines the future review model only. It does not authorise scraping, automated ingestion, database changes or publication of real listings.
