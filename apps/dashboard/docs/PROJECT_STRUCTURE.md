# Project structure

```
apps/dashboard/
├── public/
│   └── logos/duset-logo.webp     # same logo as the site header
├── src/
│   ├── app/
│   │   ├── app.component.*       # shell: header + sidebar + outlet + footer
│   │   ├── app.config.ts         # router, animations, PrimeNG, HttpClient, error handler
│   │   ├── app.routes.ts         # /dashboard, /rooms, /rooms/:slug
│   │   ├── core/
│   │   │   ├── api/catalog.service.ts     # the only API client
│   │   │   ├── api/describe-error.ts      # failure -> sentence
│   │   │   └── error-handler.ts
│   │   ├── features/
│   │   │   ├── dashboard/                 # routed: overview
│   │   │   ├── rooms/                     # routed: list + detail
│   │   │   ├── auth/                      # parked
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
│   │   ├── guards/                        # parked auth guard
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
orders, financial analytics, reporting, the map, notifications, settings and
auth. They have no API behind them, so they are out of routing and out of the
sidebar. Their source stays as the style reference: it shows the card, table,
chart and dialog patterns the hotel back office will need.

## Build output

`dist/dashboard/` (gitignored).
