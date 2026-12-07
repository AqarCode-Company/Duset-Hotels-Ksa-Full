# Project structure

```
apps/dashboard/
├── public/
│   └── logos/duset-logo.webp     # same logo as the site header
├── src/
│   ├── app/
│   │   ├── app.component.*       # shell: header + sidebar + outlet + footer
│   │   ├── app.config.ts         # router, animations, PrimeNG, HttpClient, error handler
│   │   ├── app.routes.ts         # /sign-in, /dashboard, /rooms, /bookings, /account
│   │   ├── core/
│   │   │   ├── api/catalog.service.ts     # rooms, amenities, attractions, gallery
│   │   │   ├── api/bookings.service.ts    # reservations, and cancelling one
│   │   │   ├── api/auth.service.ts        # sign in, the account, email + password
│   │   │   ├── api/session.interceptor.ts # CSRF token; ends a rejected session
│   │   │   ├── api/describe-error.ts      # failure -> sentence
│   │   │   └── error-handler.ts
│   │   ├── features/
│   │   │   ├── auth/sign-in/              # routed: the sign-in page
│   │   │   ├── account/                   # routed: change email and password
│   │   │   ├── dashboard/                 # routed: overview
│   │   │   ├── rooms/                     # routed: list + detail
│   │   │   ├── bookings/                  # routed: list + detail
│   │   │   ├── auth/                      # parked: the scaffold's mock pages
│   │   │   ├── tenants/                   # parked
│   │   │   ├── work-orders/               # parked
│   │   │   ├── financial-analytics/       # parked
│   │   │   ├── reporting/                 # parked
│   │   │   ├── map/                       # parked
│   │   │   ├── notifications/             # parked
│   │   │   └── settings/                  # parked
│   │   ├── shared/
│   │   │   ├── layout/                    # header, sidebar, footer
│   │   │   └── ui/                        # tooltip and small pieces
│   │   ├── services/                      # parked services (property, tenant, lease, ...)
│   │   ├── store/                         # parked NgRx stores
│   │   ├── guards/                        # session guard (routed) + parked auth/admin guards
│   │   ├── interceptors/                  # parked request interceptors
│   │   ├── models/                        # parked models
│   │   └── utils/
│   ├── environments/
│   ├── index.html
│   ├── main.ts
│   └── styles.css                # tokens + component classes
├── docs/                         # this folder
├── angular.json
├── karma.conf.js
├── postcss.config.js
├── proxy.conf.json
├── tailwind.config.js
└── tsconfig*.json
```

## Parked, not deleted

The folders marked parked hold real, styled pages for tenants, leases, work
orders, financial analytics, reporting, the map, notifications and settings.
They have no API behind them, so they are out of routing and out of the sidebar.
Their source stays as the style reference: it shows the card, table, chart and
dialog patterns the hotel back office will need. `features/auth/login`,
`forgot-password` and `reset-password` are the scaffold's mock auth pages and are
parked the same way; the sign-in that runs is `features/auth/sign-in`.

## Build output

`dist/dashboard/` (gitignored).
