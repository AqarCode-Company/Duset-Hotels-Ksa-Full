# Architecture

## Shape

Angular 18 with standalone components. No NgModules. The app boots from
`src/main.ts` through `app.config.ts`, which registers the router, animations,
PrimeNG, `HttpClient` and a global error handler.

```
main.ts → app.config.ts → app.routes.ts
                            ├── /dashboard  → features/dashboard
                            ├── /rooms      → features/rooms/rooms-list
                            └── /rooms/:slug → features/rooms/room-detail
```

Every page is lazy loaded. `**` redirects to `/dashboard`, and there is no auth
guard: the API has no auth endpoints yet.

## Layers

- `core/api/catalog.service.ts` — the only place that talks to the API. It wraps
  `GET /api/rooms`, `/api/rooms/:slug`, `/api/amenities`, `/api/attractions` and
  `/api/gallery`, and maps each response to the payload type from
  `@duset/shared`.
- `features/` — one folder per page. Each page holds its own state in signals
  (`loading` / `ready` / `error` / `not-found`) and renders the four states.
- `shared/layout/` — header, sidebar and footer of the shell.
- `shared/ui/` — small presentational pieces such as the tooltip.
- `services/`, `store/`, `guards/`, `interceptors/`, `models/`, `utils/` — the
  parked modules (properties, tenants, leases, work orders, financials,
  notifications, realtime, auth). They are kept as the style reference and are
  not imported by the routed pages.

## State

Pages use Angular signals. There is no store in the boot path: the NgRx stores
in `store/` belong to parked features and are not registered in
`app.config.ts`, and the HTTP interceptors are not registered either, so no
request is rewritten or faked.

## Styling

Tailwind CSS with CSS variables for colour. The variables live in
`src/styles.css` and mirror `apps/web/src/assets/main.css`; the Tailwind theme
maps them to `bg-canvas`, `text-ink`, `border-line` and friends. PrimeNG uses a
custom preset that reads the same variables.

## Known gaps

- No auth, no role checks, no session handling.
- No WebSocket; `environment.wsUrl` exists only because the parked realtime
  service reads it.
- The parked features still import each other; they compile only as long as
  nothing routes to them.
