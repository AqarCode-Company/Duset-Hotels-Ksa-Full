# Monorepo migration

This branch moves the repo from a single-package Vue app at the root to an npm
workspaces monorepo. Nothing in the website's source changed: the app was moved
with `git mv`, so file history follows it.

## What moved where

| Before (repo root) | After |
| --- | --- |
| `index.html` | `apps/web/index.html` |
| `src/` | `apps/web/src/` |
| `public/` | `apps/web/public/` |
| `vite.config.ts` | `apps/web/vite.config.ts` |
| `vitest.config.ts` | `apps/web/vitest.config.ts` |
| `tsconfig.json` | `apps/web/tsconfig.json` |
| `tsconfig.app.json` | `apps/web/tsconfig.app.json` |
| `tsconfig.node.json` | `apps/web/tsconfig.node.json` |
| `tsconfig.vitest.json` | `apps/web/tsconfig.vitest.json` |
| `postcss.config.js` | `apps/web/postcss.config.js` |
| `tailwind.config.js` | `apps/web/tailwind.config.js` |
| `eslint.config.ts` | `apps/web/eslint.config.ts` |
| `.prettierrc.json` | `apps/web/.prettierrc.json` |
| `.editorconfig` | `apps/web/.editorconfig` |
| `env.d.ts` | `apps/web/env.d.ts` |
| `check-i18n.mjs` | `apps/web/check-i18n.mjs` |
| `package.json` | `apps/web/package.json` (renamed `@duset/web`, `private: true`) |
| `package-lock.json` | deleted — one lockfile now lives at the repo root |
| `.gitignore` | stays at the root, extended for `node_modules`, `dist`, `.env` |
| `.gitattributes` | unchanged at the root |
| `README.md`, `AGENTS.md` | stay at the root, rewritten for the new layout |

## What is new

| Path | What it is |
| --- | --- |
| `package.json` | root workspace manifest (`apps/*`, `packages/*`), `private: true`, workspace scripts |
| `package-lock.json` | the single lockfile for every workspace |
| `apps/api/.env.example` | the API's variable names only: `DATABASE_URL`, `PORT`, `CORS_ORIGIN` (comma-separated allowlist; empty means same-origin only), `ENABLE_SWAGGER` (mounts `/docs`; ignored when `NODE_ENV=production`) and `NODE_ENV`. Copy it to `apps/api/.env`, the file Prisma and the API both read |
| `apps/api/` | new NestJS service (`@duset/api`): `/api/health`, Swagger at `/docs`, Prisma + PostgreSQL behind `PrismaModule` |
| `apps/dashboard/` | placeholder, one README |
| `packages/shared/` | `@duset/shared`: TypeScript contracts (`Room`, `Booking`, `Guest`, `AuthUser`) and auth/rooms/bookings DTO types |
| `docs/migration.md` | this file |

## The one remaining manual step: the Angular dashboard

`apps/dashboard` is a placeholder on purpose. When the Angular admin dashboard is
ready, scaffold it in place so the workspace picks it up:

```bash
cd apps
rm dashboard/README.md          # ng new refuses a non-empty folder
npx @angular/cli@latest new dashboard --skip-git --style=scss
```

That writes `apps/dashboard/package.json` next to the placeholder README (put a
short README back afterwards if you want one). Then:

1. `npm install` at the repo root — the new `apps/dashboard` package is picked up
   by the `apps/*` workspace glob and joins the single root lockfile.
2. Add `dev:dashboard` and `build:dashboard` scripts to the root `package.json`
   next to `dev:web` / `dev:api`.
3. If the dashboard talks to the API, point it at `/api` and import types from
   `@duset/shared` instead of redeclaring them.

Nothing else in this branch depends on that step.
