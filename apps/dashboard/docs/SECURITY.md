# Security

## What is true today

- **No authentication.** The API has no auth endpoints, so the dashboard opens
  on `/dashboard` without a login. There is no token, no cookie, no session.
- **No authorization.** Every page that is routed is readable by anyone who can
  reach the app.
- **No stored credentials.** The app keeps nothing sensitive in
  `localStorage` except the theme preference (`theme`: `light` or `dark`).
- **Read-only.** The dashboard issues `GET` requests only. It cannot change
  content.
- **No request rewriting.** The HTTP interceptors in `src/app/interceptors/`
  are not registered, so nothing injects headers or fakes responses.

The parked modules in `services/`, `store/`, `guards/` and `features/auth/`
contain the shapes a login would use (a guard, an auth service, a token
interceptor). None of it runs. Do not wire the guard up until the API has an
auth endpoint, and do not ship a client-side check in place of one.

## Before this goes behind real data

1. Add auth to the API, then the login page and the guard.
2. Keep tokens out of `localStorage`; prefer an httpOnly cookie set by the API.
3. Add role checks on the server for every staff action. A client-side guard is
   a redirect, not a permission.
4. Serve over HTTPS and set a Content-Security-Policy. The app loads fonts from
   `fonts.googleapis.com`; everything else is same-origin.
5. Keep the API's own validation as the boundary: the dashboard's forms must not
   be the only check.

## Reporting

This app is part of a private repository. Report issues to the repository
maintainers rather than in a public tracker.
