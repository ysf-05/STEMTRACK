# STEMTRACK

Responsive STEM career discovery product built with Vinext/Next conventions, React, TypeScript and Tailwind. Includes searchable directories, structured company profiles, global search and device-local personalisation.

Run `pnpm install`, then `pnpm dev`; build with `pnpm build`. Product UI is in `components/site.tsx`; typed datasets live in `data/companies.ts` and `data/content.ts`; shared contracts are in `data/types.ts`; routes and metadata are in `app/`. These data modules form a clean repository boundary that can later be replaced with Supabase queries without changing the UI components. All opportunity data is demo content and must be verified before publication.
