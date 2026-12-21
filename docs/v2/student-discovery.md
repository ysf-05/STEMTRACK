# Student discovery and daily practice

## Try it

- Open Discover and choose Signal Lab. Match the dashed wave by counting peaks, matching their height and lining them up horizontally. Arrow keys work on each slider. A correct daily answer earns one streak day. Practice is unlimited.
- On Tracker, select a role category or apply a search. Counts use all matching roles before the category selection. Roles without a confident classification stay in the total.
- Select Save search. My Track compares current results with the IDs present when you saved or last marked them as seen. A match can be an updated listing. The list refreshes when the page loads.

## Storage and limits

Ten saved searches, their result IDs and a daily streak live in browser storage. Removing a search leaves bookmarked roles in place. Clearing site data removes local progress. There is no email, account, background polling or leaderboard. The wave target changes at midnight UTC and rotates through 140 combinations.

## Catalogue changes

The PhysicsX internships board and Figma feed use the existing Greenhouse adapter. Inspect [PhysicsX internships](https://job-boards.eu.greenhouse.io/earlycareers-px) and [Figma early careers](https://www.figma.com/careers/early-career/) when reviewing board ownership or programme changes. All existing role-level review and closure checks still apply.

The first candidate batch in a sync reads all review records. Later batches retrieve the membership and content hashes in one database snapshot and request full bodies only for new or changed records. The importer still validates every projection and compares the full baseline under lock before writing. The cache ends with the run. No database migration is needed.

Measure organisation egress separately from HTTP request counts. The website cache is per Cloudflare location. The scheduled sync still reads source history over Postgres. Check both after changing the registry or cadence.

## Reproduce locally

Run from the repository root with dependencies installed and Chrome available. Use a separate shell for the development server.

```sh
pnpm dev --port 3412
```

```sh
BASE_URL=http://localhost:3412 node tests/student-lab-playwright.mjs
BASE_URL=http://localhost:3412 node tests/tracker-redesign-playwright.mjs
node scripts/opportunities/local-backfill.mjs sync local physicsx-internships figma
```

The final command contacts the two boards and writes only to the local catalogue. Repeat it with the same local database to check deduplication. Keep generated reports and source responses out of Git.
