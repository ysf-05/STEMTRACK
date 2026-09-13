# Opportunity domain and freshness contract

The existing schema remains unchanged. PublicOpportunity is a factual projection
of PrivateReviewOpportunity, not an importer row sent to the browser.

| Responsibility | Existing fields / rule |
| --- | --- |
| Public identity | id, slug, companyId, companyName; IDs/slugs must survive any migration |
| Public role facts | title, summary, description, sourceOpportunityLabel, opportunityType, roleFamily, businessUnit, programmeDetails |
| Public matching | industries, stemFields, educationStages, undergraduateYears, tags |
| Public geography | locations (controlled navigation regions), locationDetails (city/country/region), locationScope, locationDisplayText |
| Public timing | deadlineType, deadline, sourcePostedDate, startDateText, durationText, lastVerified, dateAdded |
| Public terms | paidStatus, salaryText, workFormat, eligibilityNotes, languageRequirements, visaNotes |
| Public trust / routing | sourceUrl, applicationUrl, verified, isDemo, featured, recordKind=public, publicProjection=true |
| Private source identity | sourcePlatform, sourceJobId, sourceIdentityKey, sourceIdentityStrategy |
| Private lifecycle | firstSeenAt, lastSeenAt, lastImportedAt, reviewedAt |
| Private governance | reviewStatus, publish, contentPolicyStatus, contentFlags, contentFlagCodes, internalNotes, recordKind=private-review |
| Derived, not independent facts | Open/Closing soon/Closed, display deadline/location, relevance score, recommendation reasons, review-age bands |

Public lastVerified describes the source review, while private reviewedAt tracks
the editorial decision; do not update either just because a job was imported.
dateAdded and firstSeenAt have distinct purposes. An empty undergraduateYears
array means the source did not establish a year, not that every year is eligible.
Unknown pay/work format/deadline remains unknown. No guesses are required.

## Current data flow

Offline workbook/importer → private review JSON + sanitized public JSON.
Previously, runtime UI imported data/opportunities.ts, a public-array compatibility
export. Now only source.server.ts imports the runtime JSON; it asynchronously
returns a source-independent repository snapshot. Site sends public records as
server-component props and through the root-layout OpportunityDataProvider for
client features, including search on 404 pages. React request caching reuses the
server snapshot within a render; it is not a cross-request freshness cache.
Metadata, route resolution and sitemap also load through source.server.ts.
The compatibility export remains only for offline tests/tools.

Repository methods: listPublic, listCurrent, findPublicBySlug and findPublicById.
The shared company, career, industry and opportunity relationship selectors keep
their distinct semantics and consume public records; database access is not mixed
into relevance scores. Company ownership uses canonical companyId, not names.

There is deliberately no giant query abstraction, database client or browser API.
Source replacement is isolated to an async server adapter; the small
public snapshot remains suitable for current client filtering. Pagination/search
can move server-side later if the catalog grows substantially, not preemptively.

## Publication and expiry rules

| State | Rule | Where visible |
| --- | --- | --- |
| Public | Approved/verified/policy-clear projection with official HTTPS URLs; recordKind/publicProjection checked | Directory, detail, search, saved resolution and sitemap |
| Open | Fixed known deadline more than 21 days away | Public and recommendations |
| Closing soon | Fixed known deadline within 21 days, through end of deadline day UTC | Public and recommendations |
| Closed | Fixed known deadline has passed, using end-of-day UTC | Still-public detail, directory/search and saved items with Closed status; never recommendations |
| Rolling | Explicit rolling deadline type | Public and recommendations, without an invented expiry |
| Deadline unknown | Not stated or absent date | Honest unknown status; do not invent Open/Closed certainty |
| Held/private/withdrawn | Fails public boundary or public projection removed | No public routes, recommendations, search or saved cards |

Existing opportunityStatus (lib/filters.ts) remains the single date classifier;
isCurrentPublicOpportunity (lib/opportunities/discovery.ts) composes that with
publication eligibility. Homepage and Insight recommendations now use that same
guard, matching Company/Career/Industry/Opportunity/My Track recommendations.
The source record is never mutated when a deadline passes.

## Future freshness job — not built

An approved job would revisit permitted official sources, retain source identity,
record observation timestamps, detect explicit closure/date changes and flag
material changes for review. Distinguish temporary HTTP errors from confirmed
withdrawal; never close a role after a guessed deadline or one transient failure.
Do not make a missing record public. Update lastSeenAt only on actual observation;
lastImportedAt on ingestion; reviewedAt/lastVerified only on review.

Use bounded retries, source-specific permissions/rate limits, an audit trail,
idempotent updates and alerts for stale or ambiguous records. Any unpublish must
remove the public projection and invalidate caches. Keep a human override and
rollback path. A job would need its own credentials and operating approval later;
there is no continuous monitoring in today's product.
