# Duset Hotel Suites — dashboard

Staff dashboard for the Duset Hotel Suites site. Angular 18, standalone
components, Tailwind for layout and PrimeNG for a few controls. It reads the
hotel's content from the API in `apps/api` and shares the payload types with the
website through `@duset/shared`.

## What it does today

- **Overview** (`/dashboard`): counts of rooms, amenities, attractions and
  gallery photos, read from the API.
- **Rooms** (`/rooms`): the room catalog from `GET /api/rooms`, with search,
  loading, empty and error states.
- **Room detail** (`/rooms/:slug`): one room from `GET /api/rooms/:slug` with
  its gallery, tags, amenities and nightly rate.

Nothing is mocked. Every request goes to the API; when it is down the pages show
an error state with a retry instead of placeholder data.

## What is parked

Tenants, leases, work orders, financial analytics, reporting, map, notifications,
settings and the auth pages have no endpoint yet. Their source is kept under
`src/app/features/`, `src/app/services/` and `src/app/store/` as the style
reference, but they are not routed and not in the sidebar. There is no auth API,
so the shell opens on the dashboard without a login.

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
