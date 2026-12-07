# Duset Hotel Suites — dashboard

Staff dashboard for the Duset Hotel Suites site. Angular 18, standalone
components, Tailwind for layout and PrimeNG for a few controls. It reads the
hotel's content from the API in `apps/api` and shares the payload types with the
website through `@duset/shared`.

## What it does today

- **Sign in** (`/sign-in`): email and password against `POST /api/auth/login`.
  The API answers with an httpOnly session cookie, and every other page needs it.
- **Overview** (`/dashboard`): counts of rooms, amenities, attractions and
  gallery photos, read from the API.
- **Rooms** (`/rooms`): the room catalog from `GET /api/rooms`, with search,
  loading, empty and error states.
- **Room detail** (`/rooms/:slug`): one room from `GET /api/rooms/:slug` with
  its gallery, tags, amenities and nightly rate.
- **Reservations** (`/bookings`, `/bookings/:id`): the hotel's bookings from
  `GET /api/bookings`, and the cancel action on one of them.
- **Account** (`/account`): change the email you sign in with, and the password.
  Both ask for the current password first.

Nothing is mocked. Every request goes to the API; when it is down the pages show
an error state with a retry instead of placeholder data.

## What is parked

Tenants, leases, work orders, financial analytics, reporting, map, notifications
and settings have no endpoint yet. Their source is kept under
`src/app/features/`, `src/app/services/` and `src/app/store/` as the style
reference, but they are not routed and not in the sidebar. The scaffold's mock
auth pages (`features/auth/login`, `forgot-password`, `reset-password`) are
parked the same way: the sign-in and account pages above are the ones that run.

## Running it

From the repository root:

```bash
npm install          # once, installs every workspace
npm run dev:api      # http://localhost:3000
npm run dev:web      # http://localhost:5173, serves the site's images
npm run dev:dashboard  # http://localhost:4200
```

`npm run build:dashboard` produces `apps/dashboard/dist/dashboard`.

## Design

Tokens, fonts and radii come from the website, not from this app:
`apps/web/src/assets/main.css` is the source. Manrope is the sans face and DM
Sans the display face. See `docs/STYLING_GUIDE.md`.

## Docs

- `docs/GETTING_STARTED.md` — running and building
- `docs/ARCHITECTURE.md` — how the app is put together
- `docs/API_INTEGRATION.md` — the endpoints and their payloads
- `docs/CONFIGURATION.md` — environment files and the dev proxy
- `docs/PROJECT_STRUCTURE.md` — the directory tree
- `docs/STYLING_GUIDE.md`, `docs/UI_COMPONENTS.md` — the visual language
- `docs/SECURITY.md` — what is and is not protected yet
- `docs/CONTRIBUTING.md` — the checks that exist
- `docs/LICENSES.md` — third-party licenses
