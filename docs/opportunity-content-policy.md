# Opportunity content and exclusion policy

## Scope

Opportunity review happens at listing level. An employer profile is never a blanket approval or rejection: a suitable technical placement and an unsuitable role can exist within the same organisation.

Every future imported record should retain its original title, employer, business unit, location, description, source URL and verification date. The review decision must be traceable to evidence on that record.

## Implemented review fields

- `businessUnit?: string` — the named division, practice, laboratory or operating unit.
- `roleFamily?: string` — a controlled role grouping such as engineering, research, data, healthcare, operations or technical consulting.
- `contentFlags?: string[]` — review signals such as ambiguous-employer-scope, prohibited-role-family, missing-source or insufficient-detail.
- `reviewStatus` — Approved, Hold, Needs verification, Draft or Rejected.
- `contentPolicyStatus` — Clear, Needs review or Excluded.
- `publish` and `verified` — independent release and source-verification decisions.

## Review sequence

1. Preserve the source record and source URL.
2. Classify the listing from its actual responsibilities, business unit and requirements.
3. Apply exclusion rules to the listing, not the employer name alone.
4. Send ambiguous records to manual review; do not infer approval from adjacent listings.
5. Record the reason for approval, exclusion or escalation and the review date.
6. Re-review when the source changes or becomes stale.

## Established listing-level exclusions

Preserve the owner's existing editorial policy. Do not promote roles primarily
in conventional interest-based lending/credit, investment banking, fixed income,
interest-rate products, trading/quant trading, quantitative finance, conventional
asset/portfolio management, hedge funds, conventional private equity/investment
analysis, or engineering/data/software specifically supporting those activities.
Also exclude gambling/betting and related software/analytics, alcohol-focused
production/sales employment, and weapons/missiles/arms/direct weapons engineering.
Civil/commercial aerospace and a valid unrelated technical unit are not excluded
merely because the employer has another business area. Mixed umbrella programmes
including excluded tracks remain held unless a separate eligible requisition can
be verified. Keep these internal review rules out of ordinary public UI.

## Neutrality safeguards

- Do not infer suitability from prestige, employer size or featured status.
- Do not treat one approved business unit as approval for every unit.
- Do not hide a valid technical listing because an employer also operates in an excluded area.
- Do not publish a listing when its role family or responsibilities are too vague to review.
- Keep matching separate from review: a listing must first be approved, then ranked against user preferences.

## Implementation boundary

The XLSX/CSV importer enforces these fields at the public repository boundary.
For an explicit owner request to find and add/publish, the agent may now perform
source research and editorial review through `docs/prompt-opportunity-workflow.md`.
That workflow preserves the same review gate; it does not grant general scraping,
schema/access changes, job applications, deployment or scheduled-run authority.
Research-only requests remain read-only. Ambiguous listings are skipped rather
than requiring the owner to review each candidate.
