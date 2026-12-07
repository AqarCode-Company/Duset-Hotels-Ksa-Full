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
- Config: copy `apps/api/.env.example` to `apps/api/.env` — that single file holds `DATABASE_URL`, `PORT`, `CORS_ORIGIN`, `ENABLE_SWAGGER`, `NODE_ENV`, `JWT_SECRET`, `JWT_TTL`, the `COOKIE_*` settings and the one-time `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and Prisma reads it too.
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

## Auth

The session is an **httpOnly cookie** (`duset_session`) the API sets on sign-in.
Scripts on the page cannot read it, and no token is returned in a response body.

| Route | Returns |
| --- | --- |
| `POST /api/auth/register` | `201 { user, csrfToken }` and sets the cookie. Always creates a guest |
| `POST /api/auth/login` | `200 { user, csrfToken, signedInAt }` and sets the cookie |
| `POST /api/auth/logout` | `204` and clears the cookie (no session or CSRF token needed) |
| `GET /api/auth/me` | `{ user, csrfToken }` for the cookie's session |
| `POST /api/auth/change-password` | `{ currentPassword, newPassword }` → `200 { user, csrfToken }`; every older session ends |
| `POST /api/auth/change-email` | `{ currentPassword, newEmail }` → `200 { user }`; `409` if the email is taken |

- **CSRF.** A cookie rides along on requests another site triggers, so every
  state-changing request (anything but GET/HEAD/OPTIONS) must send the session's
  token in `X-CSRF-Token`. The token is an HMAC of the session token; the apps
  get it from sign-in or `/auth/me` and keep it in memory. The `Origin` is
  checked on every route that takes a password or sets or clears the cookie: it
  must be on `CORS_ORIGIN`, or - when no allowlist is set - on the host the
  request was addressed to, so a form on another site cannot plant or clear a
  session. There is no `Authorization: Bearer` support: nothing needs it, and a
  header token is the thing this change removes from `localStorage`.
- **Attempt limit.** Login, registration, change-password and change-email count
  attempts per address and email (ten per quarter hour) and answer `429` past
  that, so a password cannot be guessed and scrypt cannot be used to burn the
  server. A second count caps every password attempt from one address at thirty
  per quarter hour, so changing the email in the body does not buy a fresh
  budget. A successful sign-in clears the per-account count. `TRUST_PROXY`
  (default `1`) says how many proxies sit in front of the API, so behind Vercel
  the address is the visitor's and not the proxy's; set it to `0` when the API
  is reached directly.
- **CORS.** `CORS_ORIGIN` is the allowlist of origins allowed to call with
  credentials (`*` is ignored). Leave it empty and put the apps behind a
  same-origin rewrite (`/api` on the app's own host) and no CORS is needed.
- Passwords are hashed with scrypt from `node:crypto` (`scrypt$N$r$p$salt$hash`),
  so there is no native module to build. `login` compares against a dummy hash
  when the email is unknown, so a wrong email and a wrong password cost the same.
- Tokens are HS256 JWTs carrying the user id and a fingerprint of the password
  hash. The guard re-reads the user on every request, so a deleted account or a
  changed password stops working immediately.
- Roles: public registration only ever creates `guest` accounts. The first staff
  account comes from `npm run admin:create` (below); there is no email allowlist.
- Config in `apps/api/.env`:
  - `JWT_SECRET` — required, at least 32 characters. The service refuses to boot
    without it: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
  - `JWT_TTL` — session lifetime, default `7d`.
  - `COOKIE_SECURE` — default on in production. `COOKIE_SAMESITE` — `lax`
    (default), `strict` or `none` (needs Secure). `COOKIE_DOMAIN` — optional,
    for sharing the cookie across subdomains.

### First staff account

```
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='at least 12 characters' npm run admin:create -w @duset/api
```

Creates one `STAFF` account from those two variables (`ADMIN_NAME` is optional).
It is idempotent: if the staff account exists nothing changes and the password is
not touched. It refuses to turn an existing guest into staff, has no default
password, and never prints the password. After the first sign-in, change the
email or password from the dashboard's **Account** page.

## Bookings

| Route | Returns |
| --- | --- |
| `POST /api/bookings` | `201 { booking: Booking }`; needs the session cookie and CSRF token |
| `GET /api/bookings?scope=mine` | `{ bookings: Booking[] }` for the signed-in guest |
| `GET /api/bookings?scope=all` | `{ bookings: Booking[] }` for staff only, otherwise 403 |
| `GET /api/bookings/:id` | `{ booking: Booking }`; the owner or staff, otherwise 404 |
| `POST /api/bookings/:id/cancel` | `200 { booking: Booking }`; idempotent |

- The API prices every stay itself; the client sends no amounts. It reproduces
  `apps/web/src/features/booking/data/pricing.ts`: VAT 15%, promo `DUSET10` 10%
  and `DUSET15` 15%, rounding in SAR and then converting to halalas. Amounts come
  back as integers in halalas, like the catalog.
- Checks: `checkOut` after `checkIn`, no past dates, at most 365 nights, a real
  calendar date (`2026-02-31` is rejected), and no overlap with a `CONFIRMED`
  booking on the same room → `409`.
- The reference (`DUS-XXXXXX`) is generated server-side from an alphabet without
  `I`, `L`, `O`, `0` and `1`, and is retried on collision.
- `BookingStatus` is `CONFIRMED` or `CANCELLED`; cancelling sets `cancelledAt` and
  frees the dates again.
- `apps/api/src/bookings/bookings.integration.spec.ts` runs against the real
  database, skips itself when `DATABASE_URL` is unset, and deletes what it created.

The website still keeps its bookings in `localStorage`; pointing it at these
routes is a separate change.
