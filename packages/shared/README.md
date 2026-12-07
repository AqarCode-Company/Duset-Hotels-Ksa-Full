# @duset/shared

TypeScript contracts shared by `apps/web`, `apps/api` and (later) `apps/dashboard`.

- Source only: consumers import the `.ts` files directly, `npm run build` is just
  `tsc --noEmit` for type checking.
- Dependency-free: types only, no runtime code, no validation decorators
  (the API keeps `class-validator` on its own DTO classes).

```
src/
├── domain/   Room, Booking, Guest, AuthUser — the shapes the apps store and send
└── dto/      request/response shapes for auth, rooms and bookings
```

The shapes are derived from what the website already uses:
`apps/web/src/features/rooms/types/room.types.ts` + `data/rooms.ts`,
`apps/web/src/features/booking/types.ts`, `apps/web/src/features/auth/useAuth.ts`.
