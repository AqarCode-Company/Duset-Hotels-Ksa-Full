# Architecture

## Shape

Angular 18 with standalone components. No NgModules. The app boots from
`src/main.ts` through `app.config.ts`, which registers the router, animations,
PrimeNG, `HttpClient` and a global error handler.

```
main.ts → app.config.ts → app.routes.ts
                            ├── /sign-in      → features/auth/sign-in
                            ├── /dashboard    → features/dashboard
                            ├── /rooms        → features/rooms/rooms-list
                            ├── /rooms/:slug  → features/rooms/room-detail
                            ├── /bookings     → features/bookings/bookings-list
                            ├── /bookings/:id → features/bookings/booking-detail
                            └── /account      → features/account
```

Every page is lazy loaded. `**` redirects to `/dashboard`. Every route except
`/sign-in` is behind `guards/session.guard.ts`, which confirms the session
cookie with `GET /api/auth/me` before the page renders.

## Layers

- `core/api/` — the only place that talks to the API. `catalog.service.ts`
  wraps `GET /api/rooms`, `/api/rooms/:slug`, `/api/amenities`,
  `/api/attractions` and `/api/gallery`; `bookings.service.ts` reads the hotel's
  reservations and cancels one; `auth.service.ts` signs in, reads the signed-in
  account and changes its email and password; `session.interceptor.ts` sends the
  CSRF token and ends the session when the API rejects the cookie. Each service
  maps its response to the payload type from `@duset/shared`.
- `features/` — one folder per page. Each page holds its own state in signals
  (`loading` / `ready` / `error` / `not-found`) and renders the four states.
- `shared/layout/` — header, sidebar and footer of the shell.
- `shared/ui/` — small presentational pieces such as the tooltip.
- `services/`, `store/`, `interceptors/`, `models/`, `utils/`, and the
  scaffold's own `guards/auth.guard.ts` — the parked modules (properties,
  tenants, leases, work orders, financials, notifications, realtime, mock auth).
  They are kept as the style reference and are not imported by the routed pages.

## State

Pages use Angular signals. There is no store in the boot path: the NgRx stores
in `store/` belong to parked features and are not registered in
`app.config.ts`. One HTTP interceptor is registered,
`core/api/session.interceptor.ts`; the scaffold's interceptors in
`interceptors/` are not, so no request is rewritten or answered from a mock.

## Styling

Tailwind CSS with CSS variables for colour. The variables live in
`src/styles.css` and mirror `apps/web/src/assets/main.css`; the Tailwind theme
maps them to `bg-canvas`, `text-ink`, `border-line` and friends. PrimeNG uses a
custom preset that reads the same variables.

## Known gaps

- The scaffold's mock auth pages (`features/auth/login`, `forgot-password`,
  `reset-password`) are still in the tree and unrouted; the sign-in that runs is
  `features/auth/sign-in`.
- No WebSocket; `environment.wsUrl` exists only because the parked realtime
  service reads it.
- The parked features still import each other; they compile only as long as
  nothing routes to them.
