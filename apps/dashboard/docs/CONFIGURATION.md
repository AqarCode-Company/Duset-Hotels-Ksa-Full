# Configuration

## Environment files

`src/environments/environment.ts` (development) and `environment.prod.ts`
(production) both hold three values:

```ts
export const environment = {
  production: false,
  apiUrl: '/api',
  wsUrl: '/ws',   // read only by the parked realtime service
};
```

`apiUrl` is relative on purpose: the dev server proxies it, and a deployed build
is served from the same origin as the API. There is no API host to configure.

`wsUrl` is dead config. The API has no WebSocket endpoint; the value exists only
because `services/realtime.service.ts` (parked) reads it.

## Dev server proxy

`proxy.conf.json`, wired into the `serve` target in `angular.json`:

```json
{
  "/api":    { "target": "http://localhost:3000", "secure": false },
  "/images": { "target": "http://localhost:5173", "secure": false }
}
```

`/api` is the Nest API. `/images` is the website's dev server, which serves the
catalog photos the API points at. Start `npm run dev:web` as well if the room
photos matter while you work.

## Angular workspace

`angular.json` has one project, `dashboard`:

- `build` → `@angular-devkit/build-angular:application`, output `dist/dashboard`
- `serve` → dev server on the default port, with the proxy above
- `test` → karma with `karma.conf.js` and the `ChromeHeadlessCI` launcher

## Tailwind and PrimeNG

`tailwind.config.js` maps the CSS variables to utility names and sets the font
roles (Manrope sans, DM Sans display). `postcss.config.js` runs Tailwind and
autoprefixer. PrimeNG is registered in `app.config.ts` with a preset that reads
the same variables, so a token change moves both.

## Node

The repo requires Node 22.22.3 or newer (`engines` in the root `package.json`,
`.nvmrc` and `.node-version` here).
## Deployment routing and caching

`vercel.json` serves the app from `dist/dashboard/browser`:

- `/api/:path*` is rewritten to the deployed API, so the browser calls it
  same-origin and the session cookie is first-party.
- A request for a build file that is not there (`/chunk-NOPE.js`) is rewritten
  to the API's 404. Files that do exist are served from the filesystem before
  any rewrite runs, so only the misses reach this rule. It names each prefix the
  build emits (`chunk-`, `main-`, `polyfills-`, `styles-`, `media/`, `logos/`),
  so a new kind of asset needs a line here. Without the rule the fallback
  answers index.html with a 200, and a browser refuses to run HTML as a module
  ("Expected a JavaScript-or-Wasm module script but the server responded with a
  MIME type of `text/html`"). That is the error a chunk left over from an older
  build produced, so a stale chunk has to fail loudly.
- Everything else falls back to `/index.html`, so a deep link or a refresh loads
  the app.
- `index.html` revalidates on every load. The content-hashed bundles (`chunk-*`,
  `main-*`, `polyfills-*`, `styles-*`) and everything under `media/` are cached
  for a year as immutable.
