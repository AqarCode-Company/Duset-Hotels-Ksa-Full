# Getting started

## Requirements

- Node.js 22.22.3 or newer. The repo pins it in `package.json` (`engines`) and
  `apps/dashboard/.nvmrc`.
- Chrome or Chromium for the unit tests (`CHROME_BIN` must point at it).

## Install

Run this once from the repository root. The dashboard is an npm workspace, so a
single install covers `apps/api`, `apps/web`, `apps/dashboard` and
`packages/shared`:

```bash
npm install
```

Do not run `npm install` inside `apps/dashboard`; the app has no lockfile of its
own and the root one is the source of truth.

## Run

```bash
npm run dev:api        # NestJS API on http://localhost:3000
npm run dev:web        # website on http://localhost:5173
npm run dev:dashboard  # dashboard on http://localhost:4200
```

`ng serve` proxies `/api` to `http://localhost:3000` and `/images` to
`http://localhost:5173`, so the dashboard can use the site's image paths during
development without CORS changes. Both proxies are in `proxy.conf.json`.

## Build

```bash
npm run build:dashboard          # from the repo root
npm run build --workspace @duset/dashboard   # the same thing
```

The bundle lands in `apps/dashboard/dist/dashboard`.

## Test

```bash
cd apps/dashboard
npm run test:ci     # karma, ChromeHeadless, single run
```

Without `CHROME_BIN` set, export it first:

```bash
CHROME_BIN=/usr/bin/google-chrome npm run test:ci
```

## Lint

There is no ESLint configuration in this app, so there is nothing to lint yet.
The repo's `npm run lint` only covers `apps/web`. Type checking happens during
`ng build` and `ng test`.
