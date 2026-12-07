# Security

## What is true today

- **Sign-in required.** Every routed page except `/sign-in` is behind
  `guards/session.guard.ts`, which asks `GET /api/auth/me` whether the browser
  holds a live session before the page renders.
- **The session is a cookie, not a token.** Signing in is
  `POST /api/auth/login` with email and password; the API sets an httpOnly,
  Secure, SameSite=Lax cookie (`duset_session`, `Path=/api`). Nothing in the app
  can read it, and no bearer token is stored anywhere.
- **Authorization is the API's.** The API decides what a session may read and
  change, from the account's role (`staff` or `guest`). The route guard is a
  redirect, not a permission, and it is never the only check.
- **CSRF.** `core/api/session.interceptor.ts` sends the session's CSRF token on
  requests that change something, and ends the session locally when the API
  rejects the cookie.
- **What the app keeps.** In `localStorage`: the account's public fields
  (`duset.auth.user`, so the header is right before `/auth/me` answers) and the
  theme preference. The CSRF token stays in memory. A legacy `duset.auth.token`
  key is removed on sight.
- **Writes.** Three: cancelling a reservation
  (`POST /api/bookings/:id/cancel`), changing the email you sign in with
  (`POST /api/auth/change-email`) and changing the password
  (`POST /api/auth/change-password`). The last two require the current password,
  so a browser left open cannot be used to take the account over. Everything
  else the dashboard does is a `GET`.
- **No faked responses.** One interceptor is registered, the session one above.
  The scaffold's request interceptors in `interceptors/` are not, so no request
  is rewritten or answered from a mock.
- **Parked mock auth.** `features/auth/login`, `forgot-password`,
  `reset-password`, `guards/auth.guard.ts` and `services/auth.service.ts` come
  from the uploaded scaffold. They are not routed, not imported by the shell and
  not wired to anything.

## Still to do

1. Serve over HTTPS (the Vercel deployment does) and add a
   Content-Security-Policy for the app itself. The app loads fonts from
   `fonts.googleapis.com`; everything else is same-origin.
2. Add server-side role checks to each new staff endpoint as it lands. A
   client-side guard is a redirect, not a permission.
3. Keep the API's own validation as the boundary: the dashboard's forms must not
   be the only check.
4. Delete the parked mock auth pages once nothing refers to them.

## Reporting

This app is part of a private repository. Report issues to the repository
maintainers rather than in a public tracker.
