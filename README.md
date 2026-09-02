# STEMTRACK

Responsive STEM career-intelligence product built with Vinext/Next conventions, React, TypeScript and Tailwind. Opportunities, careers, industries, companies and Insights use distinct information architectures, connected by grouped search and device-local My Track recommendations.

Run `pnpm install`, then `pnpm dev`; build with `pnpm build`. `components/site.tsx` is now a small route dispatcher. Product-specific components live in named feature folders; structured datasets live in `data/`; search, filters, recommendations and preference persistence live in `lib/`; shared contracts are in `data/types.ts`.

Run `pnpm test`, `pnpm typecheck` and `pnpm lint` before release. All opportunity records remain clearly labelled demo content and must be replaced or verified before publication. Company websites are omitted unless an explicitly verified URL is stored.
