# Duset Hotel Suites — repo guide

Monorepo for **Duset Hotel Suites** (71 luxury rooms, 24hrs service, Riyadh).
Content is sourced from <https://dusethotels.com> — the owner of this repo also owns that site.

## Repo layout

```
apps/web/        @duset/web        Vue 3 + Vite guest website (the original app)
apps/api/        @duset/api        NestJS service (Prisma + PostgreSQL behind PrismaModule)
apps/dashboard/                    placeholder — the Angular admin dashboard mounts here
packages/shared/ @duset/shared     TypeScript contracts shared by all three
docs/migration.md                  what moved where in the monorepo restructure
```

npm workspaces (`apps/*`, `packages/*`), one root `package.json`, one root
`package-lock.json`. Environment files live in `apps/api` (`apps/api/.env.example`).
Never add a second lockfile.

## Commands (from the repo root)

| Command | What it does |
| --- | --- |
| `npm install` | install every workspace |
| `npm run dev:web` / `build:web` / `test:web` | website dev server / build / unit tests |
| `npm run check:i18n` | i18n message compiler check |
| `npm run dev:api` / `build:api` | API watch mode / build |
| `npm run build` | build every workspace (`--workspaces --if-present`) |
| `npm run type-check` | type-check every workspace |
| `npm run lint` / `format` | ESLint / Prettier for the website |

Per-workspace form: `npm run <script> -w @duset/web`.

## apps/web — the website

- **Frontend**: Vue 3.5 + Composition API (`<script setup>`) + TypeScript
- **Styling**: TailwindCSS 3 (`apps/web/tailwind.config.js`, content: `apps/web/index.html`, `apps/web/src/**/*`)
- **Routing**: Vue Router 4, hash-free history, per-route `meta.title`/`meta.description`
- **State**: none needed (favorites store was removed) — content lives in `apps/web/src/data/` and `apps/web/src/constants/site.ts`
- **Testing**: Vitest + Vue Test Utils (`npm run test:unit -w @duset/web`)
- **Build**: Vite 7 — `npm run build -w @duset/web` runs `vue-tsc` then `vite build`
- **Lint/Format**: ESLint 9 + Prettier

### Website structure

```
apps/web/
├── index.html                 # shell, pre-paint lang/dir
├── src/
│   ├── App.vue                # shell + onErrorCaptured fallback + locale↔title sync
│   ├── assets/main.css        # Tailwind layers + CSS variables + RTL/Arabic rules
│   ├── components/
│   │   ├── common/            # SectionHeading, LegalDocument, CookieConsent, ScrollToTop, WhatsAppChat
│   │   ├── layout/            # NavBar.vue (top contact bar + drawer + EN/ع toggle), SiteFooter.vue
│   │   └── sections/          # HeroSection (auto-advancing slider), RoomsSection, ServicesSection,
│   │                          # FacilitiesSection, HowItWorksSection, TestimonialsSection,
│   │                          # FaqSection, AttractionsGrid
│   ├── constants/site.ts      # SINGLE SOURCE OF TRUTH: name, phones, email, address, socials,
│   │                          # bookingUrl, mapsUrl, whatsapp, copyright
│   ├── constants/routes.ts    # ROUTES constants
│   ├── data/                  # amenities.ts, attractions.ts, gallery.ts (structure only)
│   ├── features/rooms/        # types, data/rooms.ts (structure only; text via i18n), RoomCard
│   ├── features/booking/      # booking.store.ts, types.ts, data/pricing.ts
│   ├── features/auth/         # useAuth.ts
│   ├── i18n/                  # index.ts (setLocale/applyLocaleToDocument) + locales/{en,ar}/*.json
│   ├── layouts/               # DefaultLayout.vue (flex column, footer pinned, mounts widgets), DashboardLayout.vue
│   ├── pages/                 # Home, About, Rooms, RoomDetail, Amenities, Gallery, Attractions,
│   │                          # Contact, Faq, PrivacyPolicy, RefundPolicy, Terms, NotFound, booking/, dashboard/
│   ├── router/index.ts        # lazy routes (home static) + afterEach sets title/description via i18n
│   └── composables/useTheme.ts# light/dark toggle, storage key: duset-theme
└── check-i18n.mjs             # i18n message compiler check
```

## Internationalization

- Locales: `en`, `ar` (full RTL). Strings never inline in components — use `$t`/`tm` with keys in
  `apps/web/src/i18n/locales/<lang>/<namespace>.json` (namespaces: common, nav, footer, home, about, rooms,
  amenities, gallery, attractions, contact, faq, legal, ui, auth, booking, dashboard).
- Language toggle cycles `en` ↔ `ar`, persisted as `duset-lang` in localStorage; `<html lang/dir>` set pre-paint.
- Structured content (arrays of objects) via `tm()` + `computed`; plain strings via `t()`.
- **Never use a raw `|` or bare `@` in locale strings** (vue-i18n plural separator / linked-format tokens).
  Escape literal emails as `you{'@'}example.com`. `npm run check:i18n` verifies every message compiles.
- Arabic font: Cairo (loaded in `apps/web/index.html`); `html[lang="ar"]` swaps body/display font; `[dir="rtl"]`
  zeroes letter-spacing and mirrors `.icon-flip` icons.
- Route meta title/description come from `ui.meta.*` and update on language toggle (App.vue watcher) and navigation.
- Test suite enforces en/ar key parity and data↔locale integrity (`apps/web/src/components/__tests__/content.spec.ts`).

## Auth, booking & guest dashboard (website)

- `useAuth` (`apps/web/src/features/auth/useAuth.ts`) — reactive auth state persisted in `duset-auth`; demo account
  `demo@duset.com` / `demo123` (any valid email + 6+ char password works); avatar in navbar opens Sign In/Register
  modal (`AuthModal.vue`); dashboard routes are nested under `/dashboard` with `meta: { layout: 'dashboard', requiresAuth: true }`
  and an auth guard that bounces anonymous visitors to `/?auth=required` (opens the modal automatically).
- `useBookingStore` (`apps/web/src/features/booking/booking.store.ts`) — module-level reactive store persisted in
  `duset-bookings` / `duset-payments` / `duset-prefs`; seeds 3 demo bookings + 1 Visa card on first run;
  SAR pricing with VAT 15% and promo codes (`DUSET10`, `DUSET15`).
- Dashboard pages live in `apps/web/src/pages/dashboard/`; chrome (dark sidebar, notifications bell, user menu) in
  `apps/web/src/layouts/DashboardLayout.vue`; booking flow in `apps/web/src/pages/booking/`; shared booking widget in
  `apps/web/src/components/booking/BookingWidget.vue`.
- `App.vue` switches between `DefaultLayout` and `DashboardLayout` via `route.meta.layout`.
- This guest dashboard is **not** the admin dashboard: that one is an Angular app and lives in `apps/dashboard`.

## apps/api — the API

- NestJS, TypeScript, ESM. Global prefix `/api`; Swagger UI at `/docs`.
- `GET /api/health` returns `{ status, uptime }` and must keep working with no database.
- Global `ValidationPipe` (`whitelist`, `transform`): request DTOs are `class-validator` classes in the API.
- **Data layer is isolated**: `apps/api/src/prisma/PrismaModule` + `PrismaService` only. No Prisma types in
  controllers, no Prisma imports in `packages/shared`, no raw SQL outside a repository module. The datasource is
  PostgreSQL today; the isolation is what makes swapping it cheap.
- `apps/api/prisma/schema.prisma` holds the schema; run `npm run prisma:generate -w @duset/api` after editing it
  (`build` and `dev` do it for you).

## packages/shared — contracts

- TypeScript source only, dependency-free (no runtime code, no decorators).
- `Room`, `Booking`, `Guest`, `AuthUser` mirror what the website stores today; the DTO types cover auth
  (login, register), rooms (list, detail) and bookings (create, list, cancel).
- Keep it in sync with `apps/web/src/features/*/types.ts`: change the website type and the shared contract together.
- `apps/web/src` imports its API contracts (auth user, bookings) from `@duset/shared`; keep the website types and the shared contract in sync.

## Brand & Content Rules

- **Brand name**: "Duset Hotel Suites" (never "Harthouse"; it was fully removed).
- **Booking** always links to the IPMS engine: `https://live.ipms247.com/booking/roomlist-aldusetsuites-be`
  (room-level: `roomwisedata.php?...&roomtypeunkid=<id>` in `apps/web/src/features/rooms/data/rooms.ts`).
- **Contact data** must come from `apps/web/src/constants/site.ts` — do not hardcode phone/email/address elsewhere.
- **Images** are local, in `apps/web/public/images/uploads/...`, downloaded from dusethotels.com. Keep them local; do not hotlink (except Google Maps embeds).
- Room slugs intentionally match the live site's URLs (e.g. `excutive-two-bed-room`).
- The live site is trilingual (EN/AR/ES); this SPA is English-first with Arabic room names and FAQ answers where the source provides them.

## Conventions

- Use Tailwind utilities + the design tokens in `main.css` (`--accent` emerald, `--primary` charcoal, `container-shell`, `eyebrow`, `display-title`, `link-underline`).
- Eyebrow/title markup pattern: `<p class="eyebrow">` then `<h1|h2 class="display-title text-h1|h2">`.
- Accents on fixed-dark scrims use `.text-on-dark-accent`; accents on theme-inverting `bg-primary` sections use `.text-inverse-accent` / `.eyebrow-inverse`.
- All pages start at `pt-[68px] md:pt-[104px]` (fixed header: 68px bar, +36px contact strip on md+).
- External links: `target="_blank" rel="noopener noreferrer"`.
- No fake forms: the only newsletter form is UX-only; booking is external by design.
- Floating widgets (cookie banner, scroll-to-top, WhatsApp chat) live in `DefaultLayout.vue` — do not mount them per-page.
- Footer “Powered by” text is `footer.poweredBy` + `SITE.poweredBy` (RealEstate-Global).
- Cookie consent: never bypass `localStorage`/`sessionStorage`/cookie written by `CookieConsent.vue`; it also gates the 3s delayed banner for new visitors.
