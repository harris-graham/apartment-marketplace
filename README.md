# APART SHOP

Real-estate back-office and public listing site: provinces, offices, sites, apartments (with photos), customers, agents and sales. The UI is in French; prices are integers in Ariary (MGA).

## Stack

| Concern    | Choice                                                                     |
| ---------- | -------------------------------------------------------------------------- |
| App        | Next.js 16 (App Router, React Server Components, Server Actions), React 19 |
| Language   | TypeScript (strict)                                                        |
| Database   | PostgreSQL 17 + Drizzle ORM, versioned SQL migrations                      |
| Auth       | Better Auth (email + password), roles `ADMIN` and `AGENT`                  |
| Validation | Zod, one schema per entity, shared by forms and the server                 |
| UI         | Tailwind CSS 4, react-hook-form                                            |
| Images     | S3-compatible storage (MinIO locally, R2/S3 in production)                 |
| Quality    | ESLint + eslint-plugin-boundaries, Prettier, Vitest, Playwright            |
| Delivery   | pnpm, Docker (standalone image), GitHub Actions                            |

## Architecture

```
src/
  app/                 routes only: (public) listing site, (admin)/admin back-office, login, API
  modules/<feature>/   province, office, site, customer, officer, apartment, sale
    schema.ts          Drizzle table + Zod schemas
    repository.ts      data access only
    service.ts         business rules, error translation, transactions
    actions.ts         Server Actions: auth -> validate -> service -> revalidate
    components/        feature UI
  shared/              db, auth + role guard, storage, env, ui kit, formatting
```

Import rules, enforced by `pnpm lint` (`eslint.config.mjs`):

| From         | May import                                             |
| ------------ | ------------------------------------------------------ |
| `shared`     | `shared`, any module's `schema`                        |
| `repository` | `shared`, any module's `schema`                        |
| `service`    | its own `repository`, any module's `service`           |
| `actions`    | its own `service`                                      |
| `components` | its own `actions` and `components`                     |
| `app`        | `app`, any module's `service`, `actions`, `components` |

A module never reads another module's repository, and pages never touch a repository. The acting officer always comes from the session, never from a form field.

Notable behaviours:

- Selling is one transaction: a conditional `UPDATE ... WHERE status = 'AVAILABLE'` plus a `UNIQUE(apartment_id)` constraint make a double sale impossible; the total comes from the apartment price.
- Agents can manage everything except officers, sales lists and deletions. Admins can do all of it. `/admin/*` is guarded by `proxy.ts` and again in every action.
- Sold apartments cannot be edited or deleted.
- The public site shows only available apartments, with filters, pagination, `sitemap.xml` and `robots.txt`.

## Quick start

Requires Node 22, pnpm 12 and Docker.

```bash
docker compose up -d          # PostgreSQL (port 5433) and MinIO (ports 9000/9001)
pnpm install
cp .env.example .env          # adjust BETTER_AUTH_SECRET
pnpm db:migrate
pnpm db:seed                  # admin user, provinces, demo offices, sites and apartments
pnpm storage:init             # creates the public-read image bucket
pnpm dev                      # http://localhost:3000
```

Back-office: `/login`, default admin `admin@example.com` / `change-me-now` (set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` before seeding to change it). The seed only inserts demo data into an empty database, so it is safe to re-run.

## Scripts

| Script                 | What it does                                 |
| ---------------------- | -------------------------------------------- |
| `pnpm dev`             | development server                           |
| `pnpm build` / `start` | production build and server                  |
| `pnpm lint`            | ESLint, zero warnings, module boundaries     |
| `pnpm typecheck`       | generates route types, then `tsc --noEmit`   |
| `pnpm test`            | Vitest unit tests                            |
| `pnpm test:coverage`   | same, with coverage thresholds on services   |
| `pnpm e2e`             | Playwright (needs a build, the DB and MinIO) |
| `pnpm db:generate`     | new migration from schema changes            |
| `pnpm db:migrate`      | apply migrations                             |
| `pnpm db:seed`         | admin user and demo data                     |
| `pnpm storage:init`    | create the image bucket and its read policy  |

## Full stack in Docker

```bash
docker compose --profile app up -d --build
```

A one-shot `setup` service migrates, seeds and creates the bucket, then `app` serves on http://localhost:3000. Plain `docker compose up -d` still starts only the database and MinIO for development. Override secrets (`BETTER_AUTH_SECRET`, `SEED_ADMIN_*`) through the environment before using this anywhere real.

## Testing and CI

- Unit tests cover every service with mocked repositories; `test:coverage` enforces 90% lines/functions and 80% branches on `src/modules/**/service.ts`.
- Playwright (`e2e/`) covers login, CRUD, selling with its invoice, the double-sale race, agent access limits, the public listing and an XSS check. Test data carries a per-run suffix.
- GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, coverage and build, then the E2E suite against Postgres and MinIO.

Next.js 16 differs from older versions; see `AGENTS.md` and `node_modules/next/dist/docs/` before changing framework code.

## Known limits

- Sales cannot be cancelled or edited.
- No password reset and no public contact form.
- French only; strings are inline, not extracted.
- Server Actions accept request bodies up to 6 MB, so photos are limited to 5 MB each (10 per apartment).
