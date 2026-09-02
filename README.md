# STEMTRACK

Responsive STEM career-intelligence product built with Vinext/Next conventions, React, TypeScript and Tailwind. Opportunities, careers, industries, companies and Insights use distinct information architectures, connected by grouped search and device-local My Track recommendations.

Run `pnpm install`, then `pnpm dev`; build with `pnpm build`. `components/site.tsx` is now a small route dispatcher. Product-specific components live in named feature folders; structured datasets live in `data/`; search, filters, recommendations and preference persistence live in `lib/`; shared contracts are in `data/types.ts`.

Run `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm build` before release. For the browser audit, start the production worker and run `BASE_URL=<worker-url> pnpm test:playwright`; screenshots and reports are written to `artifacts/stemtrack-playwright` unless `AUDIT_DIR` is provided. All opportunity records remain clearly labelled demo content and must be replaced or verified before publication. Company websites are omitted unless an explicitly verified URL is stored.
