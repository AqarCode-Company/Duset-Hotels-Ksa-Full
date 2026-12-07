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

## Catalog

The API owns the catalog content the website used to ship in source. Every
route is read-only and returns bilingual fields as `<field>En` / `<field>Ar`,
with money as an integer in the currency's minor unit (halalas for SAR).

| Route | Returns |
| --- | --- |
| `GET /api/rooms` | `{ rooms: RoomCatalogItem[] }`, in display order |
| `GET /api/rooms/:slug` | `{ room: RoomCatalogItem }`, or 404 for an unknown slug |
| `GET /api/amenities` | `{ amenities: Amenity[] }`; `isCore` marks "every room includes" |
| `GET /api/attractions` | `{ attractions: Attraction[] }` with Maps links where the site has one |
| `GET /api/gallery` | `{ categories: GalleryCategory[] }` with ordered images |

Response types live in `@duset/shared` (`domain/catalog.ts`, `dto/rooms.ts`,
`dto/catalog.ts`).

Schema and data:

```bash
npm run prisma:migrate -w @duset/api   # apply migrations
npm run prisma:seed -w @duset/api      # load the site's current catalog
```

The seed is idempotent (upserts keyed on slug/id), and `prisma migrate reset`
runs it too via the `prisma.seed` entry in `apps/api/package.json`. It
transcribes `apps/web/src/data/*` and `apps/web/src/features/rooms/data/rooms.ts`
(plus the i18n text and the nightly rates in `features/booking/data/pricing.ts`),
so the API and the site carry the same rooms, prices, images and copy.

`apps/api/src/catalog/catalog.integration.spec.ts` checks the seeded data
against the real database and skips itself when `DATABASE_URL` is unset.

Prisma is pinned to 6.x on purpose: Prisma 7 requires driver adapters plus a
`prisma.config.ts` and no longer accepts `url = env("DATABASE_URL")` in
`schema.prisma`. Moving to 7 is a separate change.
