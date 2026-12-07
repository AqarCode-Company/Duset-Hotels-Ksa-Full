# Duset Hotel Suites

Monorepo for **Duset Hotel Suites** — 71 luxury rooms with 24hrs service in the
heart of Riyadh, Saudi Arabia. The guest website is live-quality content rebuilt
from `dusethotels.com`; the API and the admin dashboard are being added next to it.

## Layout

```
apps/
├── web/          @duset/web        Vue 3 + Vite guest website (the original app)
├── api/          @duset/api        NestJS service: /api/health, Swagger at /docs (opt-in), Prisma + PostgreSQL
└── dashboard/                      placeholder — the Angular admin dashboard mounts here
packages/
└── shared/       @duset/shared     TypeScript contracts (Room, Booking, Guest, AuthUser) + DTO types
docs/
└── migration.md                    what moved where in the monorepo restructure
```

npm workspaces: `apps/*` and `packages/*`. One `package.json` at the root, one
`package-lock.json` at the root. Environment files live in `apps/api` (see
Environment below).

## Requirements

- Node.js 22.22.3 or newer (the API toolchain requires it)
- npm 10 or newer

## Install

```bash
npm install          # from the repo root — installs every workspace, writes one lockfile
```

## Commands

All of these run from the repo root.

| Command | What it does |
| --- | --- |
| `npm run dev:web` | Vite dev server for the website (`apps/web`) |
| `npm run build:web` | `vue-tsc` type-check + production build of the website |
| `npm run test:web` | Vitest unit tests for the website |
| `npm run check:i18n` | Verifies every i18n message compiles (pipes/linked-format bugs) |
| `npm run dev:api` | NestJS watch mode (`apps/api`), listens on `PORT` (default 3000) |
| `npm run build:api` | `prisma generate` + `nest build` for the API |
| `npm run build` | Build every workspace that has a build script (web, api, shared) |
| `npm run type-check` | Type-check every workspace that has a type-check script |
| `npm run test` | Alias for `npm run test:web` |
| `npm run lint` | ESLint (`--fix`) for the website |
| `npm run format` | Prettier for the website's `src/` |

The same commands also work per workspace, e.g. `npm run build -w @duset/web` or
`npm run test:unit -w @duset/web`.

## Environment

Every API variable lives in `apps/api/.env`. Copy `apps/api/.env.example` to
`apps/api/.env` and fill it in — Prisma and the API both read that file, so
`npm run prisma:migrate -w @duset/api` works on the first try.

| Variable | Meaning |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string for Prisma (migrations, studio) and the app |
| `PORT` | HTTP port; 3000 when unset or empty |
| `CORS_ORIGIN` | Comma-separated allowlist of the browser origins allowed to call the API with credentials; empty means same-origin only |
| `ENABLE_SWAGGER` | `true` serves the Swagger UI at `/docs` (ignored when `NODE_ENV` is `production`); off by default |
| `NODE_ENV` | `development` by default; `production` keeps the Swagger UI off |

The website needs no environment variables.

---

# apps/web — the guest website

Production-ready Vue 3 SPA for **Duset Hotel Suites**. Rebuilt from
`dusethotels.com` — brand, content, images and links are all sourced from the live site.

## Tech Stack

- **Vue 3** (Composition API, `<script setup>`) + **TypeScript**
- **TailwindCSS 3** + PostCSS + Autoprefixer
- **Vue Router** with lazy-loaded routes and per-route SEO meta (via `ui.meta.*` i18n keys)
- **Vue I18n** (`apps/web/src/i18n`) — full English/Arabic (RTL) support, toggle `EN` / `ع` in the navbar
- **Vite 7** build, **vitest** unit tests (locale parity + content integrity)
- **lucide-vue-next** icon set (note: pinned version is deprecated upstream — migrate to `@lucide/vue` when convenient)

## Website commands (inside `apps/web`)

```bash
npm run dev        # dev server
npm run build      # type-check + production build
npm run preview    # preview production build
npm run test:unit  # run unit tests
npm run type-check # vue-tsc
npm run lint       # eslint --fix
npm run check:i18n # verify every i18n message compiles (pipes/linked-format bugs)
```

## Internationalization (EN / AR)

All user-facing strings live in `apps/web/src/i18n/locales/{en,ar}/<namespace>.json`
— never inline in templates.
Namespaces: `common` (brand + actions), `nav`, `footer`, `home`, `about`, `rooms`, `amenities`, `gallery`,
`attractions`, `contact`, `faq`, `legal` (full privacy/refund/terms documents), `ui` (cookie consent, WhatsApp
chat, scroll-top, 404, error boundary, route meta). Components use `useI18n()` and `$t()` / `tm()`; structured
arrays (faqs, rooms, services…) are read via `tm()`.

Language toggle (`EN` / `ع`) is in the navbar and mobile drawer. Choice persists in `localStorage`
(`duset-lang`); `<html lang/dir>` is set pre-paint in `apps/web/index.html` and by `setLocale()` (Arabic →
`dir="rtl"`, Cairo font, RTL-mirrored directional icons via `.icon-flip`).

**Gotcha:** `\|` is the plural separator in vue-i18n message strings — never put a raw pipe in locale values
(use `·`). A raw pipe silently truncates the string after it.

## Interactive widgets & features

- `apps/web/src/components/common/CookieConsent.vue` — bottom-center banner, fade/slide-up after 3s if no stored
  consent. Consent is written to `localStorage` (`duset-cookie-consent`) **and** a cookie
  (`duset_cookie_consent`) **and** `sessionStorage`.
- `apps/web/src/components/common/ScrollToTop.vue` — appears after 320px with an SVG scroll-progress ring,
  smooth-scrolls to top.
- `apps/web/src/components/common/WhatsAppChat.vue` — floating WhatsApp button (bottom-right) with expandable
  chat card, online indicator, quick-action chips, compose bar opening wa.me deep links.
- `apps/web/src/components/booking/BookingWidget.vue` — home hero booking bar (room + dates + guests → `/booking`).
- **In-repo booking engine** (`/booking`) — 3 steps (room & dates → guest details → review), SAR pricing
  with VAT 15%, promo codes (`DUSET10`, `DUSET15`), validation, localStorage persistence.
- **Auth** (`/`) — avatar in navbar toggles a responsive Sign In / Register modal (demo: `demo@duset.com` / `demo123`),
  routes into the dashboard.
- **Dashboard** (`/dashboard/*`, auth-guarded) — dark sidebar layout (swipe-in drawer on mobile) with
  Overview (stats, loyalty tier progress, next-stay card), My Bookings (tabbed, cancellable), Booking detail
  (ICS export), Payments (saved cards, add/remove/default), Profile (edit, preferences, language, reset demo data).
  This is the **guest** dashboard inside the website, not the admin dashboard that will live in `apps/dashboard`.
- Footer pins to the bottom of the viewport/body at all screen sizes (flex column layout).

## Website structure

```
apps/web/
├── index.html                 # shell, pre-paint lang/dir, Cairo font
├── src/
│   ├── App.vue / main.ts      # app shell + entry
│   ├── assets/main.css        # Tailwind layers + Duset design tokens (emerald + charcoal)
│   ├── components/
│   │   ├── common/            # SectionHeading, LegalDocument, CookieConsent, ScrollToTop, WhatsAppChat
│   │   ├── layout/            # NavBar (with top contact bar), SiteFooter
│   │   └── sections/          # Hero (slider), RoomsSection, ServicesSection, FacilitiesSection,
│   │                          # HowItWorks (booking), Testimonials, FaqSection, AttractionsGrid
│   ├── constants/             # site.ts (brand, contacts, socials, booking URLs), routes.ts
│   ├── data/                  # faqs, amenities, attractions, testimonials, gallery, legal (policies)
│   ├── features/rooms/        # room types, data (4 room types w/ live booking deep-links), RoomCard
│   ├── features/booking/      # booking store, types, pricing
│   ├── features/auth/         # useAuth (account hint in localStorage; the session is an httpOnly cookie)
│   ├── layouts/               # DefaultLayout.vue, DashboardLayout.vue
│   ├── pages/                 # Home, About, Rooms, RoomDetail, Amenities, Gallery, Attractions,
│   │                          # Contact, FAQ, Privacy/Refund/Terms, NotFound, booking/, dashboard/
│   ├── router/                # all routes + SEO meta
│   └── composables/useTheme.ts# light/dark (localStorage: duset-theme)
├── public/images/             # local images (no hotlinking)
├── check-i18n.mjs             # i18n message compiler check
└── vite.config.ts / vitest.config.ts / tsconfig*.json / eslint.config.ts
```

## Content & Data Sources

Everything on the site is real content pulled from <https://dusethotels.com>:

- **Book Now** → <https://live.ipms247.com/booking/roomlist-aldusetsuites-be> (per-room deep links on room pages)
- **Contact**: 00966112261111 · 00966502261111 · duset.hotel@gmail.com
- **Address**: 12473, Saudi Arabia, Riyadh, Nuzha District, Prince Muqrin Bin Abdelaziz St, No 3216
- **Social**: Facebook · Instagram ([@duset.hotel](https://www.instagram.com/duset.hotel/)) · Tripadvisor (5.0, 2000+ reviews) · WhatsApp wa.me/+966112261111
- **Images**: downloaded locally into `apps/web/public/images/uploads/...` from dusethotels.com

## Notes

- `Dumasaqqs` attraction image on the live site 404s; a local Duset Hotel Suites exterior is used instead — replace with your own Diriyah photo in `apps/web/src/data/attractions.ts`.
- Booking is handled by the hotel's IPMS engine (Yanolja Cloud Solution); no booking form is faked in-app.

---

# apps/api — the API

NestJS (latest stable major, TypeScript, ESM) with:

- `GET /api/health` → `{ "status": "ok", "uptime": 12 }`
- Swagger UI at `/docs`, served only when `ENABLE_SWAGGER=true` and `NODE_ENV` is not `production`
- global prefix `/api`, `helmet`, CORS limited to the `CORS_ORIGIN` allowlist (no CORS headers at all when it is unset)
- `ValidationPipe` (`whitelist`, `transform`) applied globally — DTOs use `class-validator` / `class-transformer`
- Prisma + PostgreSQL behind `PrismaModule` / `PrismaService` (`apps/api/prisma/schema.prisma`)
- boots without a database: the Prisma client connects lazily on first query

```bash
npm run dev:api      # watch mode
npm run build:api    # prisma generate + nest build
node apps/api/dist/main.js   # production start
```

See `apps/api/README.md`.

# apps/dashboard — placeholder

The Angular admin dashboard will be mounted in `apps/dashboard`. See
`apps/dashboard/README.md` and the manual step in `docs/migration.md`.

# packages/shared — contracts

`@duset/shared` holds the shapes the website, the API and the dashboard agree on:
`Room`, `Booking`, `Guest`, `AuthUser`, plus request/response types for auth
(login, register), rooms (list, detail) and bookings (create, list, cancel).
TypeScript source only, no dependencies, no build step. See `packages/shared/README.md`.

# Docs

- `docs/migration.md` — exactly what moved where, and the one manual step for the Angular dashboard.
- `AGENTS.md` — rules and conventions for anyone (human or agent) working in this repo.
