# Baseline audit — 13 September 2026

Before edits: local branch `fix/product-trust-relevance-saves-v1`, clean.
Latest fetched origin/main: `df09e9591628038bd47346ad355eab5afdb45f56` (PR #3).
New branch: `refactor/opportunity-data-readiness-v1`, created directly from origin/main.
The old feature checkout and latest main had identical source trees.

All six previous features are present in main: opportunity card/detail Save,
My Track saved opportunities, canonical company ownership, thresholded career
matching, and corrected Methodology/About copy. Preserve them, do not reimplement.
53 tests, validator, TypeScript, lint and production build passed before edits.
Fresh live tests passed ownership, relevance, keyboard save/unsave, refresh,
cross-route/cross-tab persistence, stale/private-ID exclusion and trust/SEO copy.
HTTPS now responds normally. The earlier Fortinet blocked-page certificate was
a network access limitation, not evidence of a STEMTRACK code regression.

Remaining findings: components import a public static array through
data/opportunities.ts. A two-method repository exists but clients bypass it;
future async fetching needs a server boundary and public snapshot injection.
Homepage and Insight recommendation selectors do not yet exclude closed records.
One public record, Clinical Study Administrator, closed on 12 September 2026.
Existing relationship selectors correctly omit it. This is an expiry-coverage gap,
not a regression in the previous matching fix. Directory, detail, search and saved
public records may retain closed entries with their derived status.

Cloudflare preview uses versions upload, production script is unchanged,
preview_urls is true. No Supabase/network/database work or deployment is needed.
