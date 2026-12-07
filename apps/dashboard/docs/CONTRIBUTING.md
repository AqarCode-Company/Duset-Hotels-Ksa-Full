# Contributing

## Before you push

Run these from `apps/dashboard`:

```bash
npm run build      # ng build; also type-checks the app
npm run test:ci    # karma, headless, single run
```

`test:ci` needs `CHROME_BIN`:

```bash
CHROME_BIN=/usr/bin/google-chrome npm run test:ci
```

There is no ESLint configuration in this app, so there is no lint step. Do not
add a `lint` script that runs nothing.

From the repository root, the full set is:

```bash
npm run build --workspaces --if-present
npm run type-check --workspaces --if-present
```

## What a change should look like

- One concern per pull request.
- Pages keep four states: loading, empty, error with retry, ready. A page that
  can only be "ready" is hiding a failure.
- No fixture data. If the API does not serve it, the page does not show it.
- API calls go through `core/api/catalog.service.ts`. Components do not call
  `HttpClient` directly.
- Types come from `@duset/shared`. Do not redeclare a payload shape here.
- Tokens, fonts and radii follow `docs/STYLING_GUIDE.md`. Do not introduce a hex
  colour or a second typeface.

## Adding a page back

A parked page (tenants, leases, work orders, financial analytics, reporting,
map, notifications, settings) comes back when three things exist:

1. the API endpoint and its payload type in `packages/shared`,
2. a method on `CatalogService` (or a new service) that reads it,
3. the route in `app.routes.ts` and the item in the sidebar.

Until then it stays out of both. Keep the source so the style reference
survives.

## Commits

Short imperative subject, then what changed and why. Mention the API endpoint a
page reads, and say plainly when something is parked rather than wired.
