# @duset/api

NestJS API for Duset Hotel Suites.

```bash
npm run dev:api     # from the repo root: nest start --watch
npm run build:api   # prisma generate + nest build
```

- Prefix: every route is under `/api` (`GET /api/health` → `{ status, uptime }`).
- Docs: Swagger UI at `/docs`.
- Config: `PORT`, `CORS_ORIGIN`, `DATABASE_URL` from `apps/api/.env` or the repo-root `.env` (see `.env.example`).
- Data layer: Prisma + PostgreSQL, isolated in `src/prisma` (`PrismaModule` / `PrismaService`).
  Nothing Prisma-specific is exposed to controllers or `@duset/shared`.
- The service starts without a database: the Prisma client connects lazily on the
  first query, so `/api/health` answers on a fresh checkout with no `DATABASE_URL`.

Prisma is pinned to 6.x on purpose: Prisma 7 requires driver adapters plus a
`prisma.config.ts` and no longer accepts `url = env("DATABASE_URL")` in
`schema.prisma`. Moving to 7 is a separate change.
