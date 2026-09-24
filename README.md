# BAM: Bognor Arts & Music website

Phase 1 website for Bognor Arts & Music: a moderated What's On listing, venue and organisation
directories, membership applications, a member area, and news.

**Stack:** Next.js (App Router) · Payload CMS 3 (admin at `/admin`) · Postgres (Neon) · Vercel Blob · Resend · Vercel

See [`docs/plan.md`](docs/plan.md) for the full project plan.

## Local development

```bash
pnpm install
docker compose up -d          # local Postgres (or use any Postgres 14+)
cp .env.example .env          # set PAYLOAD_SECRET at minimum
pnpm dev                      # http://localhost:3000, admin at /admin
pnpm seed                     # optional: categories, tiers and sample content
```

In development the database schema is pushed automatically. When you change a collection's fields,
create a migration before deploying:

```bash
pnpm payload migrate:create describe-the-change
```

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm ci` | Run migrations, then production build (Vercel build command) |
| `pnpm seed` | Seed categories, membership tiers and **placeholder** sample content |
| `pnpm test:int` | Access-control and workflow integration tests (needs `DATABASE_URL`) |
| `pnpm typecheck` | TypeScript check |
| `pnpm generate:types` | Regenerate `src/payload-types.ts` after changing collections |

## Structure

```
src/
  access/        role checks: staff (users: admin/editor) vs members
  collections/   Events, Venues, Organisations, Posts, Pages, Media, Members,
                 MembershipTiers, MembershipApplications, taxonomies
  globals/       Site settings (email routing, footer), Navigation
  components/    front-end + admin components (ReviewQueue dashboard panel)
  lib/           recurrence (rrule), email helpers, revalidation, queries
  migrations/    database migrations (applied on deploy)
  seed/          seed script
  app/(frontend) public site routes
  app/(payload)  Payload admin + API
tests/int/       integration tests
```

## Roles

| Role | Signs in at | Can do |
|---|---|---|
| Administrator (`users`, role admin) | `/admin` | Everything incl. staff accounts & site settings |
| Editor (`users`, role editor) | `/admin` | All content, approvals, members. No staff/settings |
| Member (`members`) | `/members` (front end) | Submit events (per tier), see own submissions, edit own profile. **No `/admin`** |

## Deploying (Vercel)

1. Import the repo into BAM's Vercel team (framework: Next.js). `vercel.json` sets the build to `pnpm run ci`.
2. Storage → add **Neon Postgres** (London) and **Blob**, connected to the project.
3. Env vars: `PAYLOAD_SECRET`, `NEXT_PUBLIC_SITE_URL` (+ Resend vars when ready).
   Search engines are blocked until `SITE_INDEXING=true` is set in Production. Do this at launch, then redeploy.
4. Deploy. Migrations run automatically. Then visit `/admin` to create the first administrator.

## Continuous integration

`docs/ci-workflow.yml` runs typecheck + integration tests on every push. To enable it, copy it to `.github/workflows/ci.yml` (needs a token or login with the **workflow** permission, or add it via the GitHub web UI).
