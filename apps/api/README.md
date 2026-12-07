# @duset/api

NestJS API for Duset Hotel Suites.

```bash
npm run dev:api     # from the repo root: prisma generate + nest start --watch
npm run build:api   # prisma generate + nest build
```

Inside `apps/api`: `npm run start:dev` (watch), `npm run start` (nest start),
`npm run start:prod` (node dist/main), `npm run build`, `npm run lint`,
`npm run test`, `npm run type-check`, `npm run prisma:generate`,
`npm run prisma:migrate`. Node 22.22.3 or newer is required.

- Prefix: every route is under `/api` (`GET /api/health` → `{ status, uptime }`).
- Docs: Swagger UI at `/docs`.
- Config: copy `apps/api/.env.example` to `apps/api/.env` — that single file holds `DATABASE_URL`, `PORT`, `CORS_ORIGIN`, `ENABLE_SWAGGER` and `NODE_ENV`, and Prisma reads it too.
- Data layer: Prisma + PostgreSQL, isolated in `src/prisma` (`PrismaModule` / `PrismaService`).
  Nothing Prisma-specific is exposed to controllers or `@duset/shared`.
- The service starts without a database: the Prisma client connects lazily on the
  first query, so `/api/health` answers on a fresh checkout with no `DATABASE_URL`.

Prisma is pinned to 6.x on purpose: Prisma 7 requires driver adapters plus a
`prisma.config.ts` and no longer accepts `url = env("DATABASE_URL")` in
`schema.prisma`. Moving to 7 is a separate change.
