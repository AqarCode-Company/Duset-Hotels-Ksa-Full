# API integration

The dashboard reads the catalog API in `apps/api`. Every request goes through
`src/app/core/api/catalog.service.ts`; no other file calls `HttpClient` for
content. Request and response shapes are the types in `@duset/shared`
(`packages/shared/src/domain/catalog.ts` and `dto/`), so the website and the
dashboard cannot drift apart.

## Base URL

`environment.apiUrl`, which is `/api`. In development `ng serve` proxies that to
`http://localhost:3000` (see `proxy.conf.json`); a deployed build is served from
the same origin as the API.

## Endpoints in use

| Endpoint | Response | Used by |
| --- | --- | --- |
| `GET /api/rooms` | `{ rooms: RoomCatalogItem[] }` | Rooms list, overview counts |
| `GET /api/rooms/:slug` | `{ room: RoomCatalogItem }` | Room detail |
| `GET /api/amenities` | `{ amenities: Amenity[] }` | Overview counts |
| `GET /api/attractions` | `{ attractions: Attraction[] }` | Overview counts |
| `GET /api/gallery` | `{ categories: GalleryCategory[] }` | Overview counts |

`GET /api/health` exists for uptime checks and is not used by the app.

## RoomCatalogItem

```ts
{
  id: string
  slug: string                 // site URL slug, e.g. "excutive-two-bed-room"
  image: string                // path relative to the site root
  gallery: string[]
  nameEn: string; nameAr: string
  taglineEn: string; taglineAr: string
  descriptionEn: string; descriptionAr: string
  tagsEn: string[]; tagsAr: string[]
  pricePerNightMinor: number   // halalas; 47500 = 475 SAR
  currency: string             // "SAR"
  position: number
  amenities: Amenity[]         // full objects, not ids
}
```

Two details worth knowing:

- **Slugs keep a typo.** `excutive-two-bed-room` is spelled that way on purpose
  so existing site URLs keep working. Never "fix" it in the dashboard.
- **Money is an integer in halalas.** Divide by 100 to display. VAT and promo
  codes are booking rules in `apps/web/src/features/booking/data/pricing.ts`,
  not catalog content, so the dashboard shows the nightly rate only.

## Amenities

`Amenity` is `{ slug, nameEn, nameAr, icon, isCore, position }`. The `icon` path
is relative to the site root. All rooms carry the same eight core amenities; the
other twelve exist only on the site's amenities page with `isCore: false`.

## Errors

The API answers with the usual Nest error body (`{ statusCode, message }`).
`404` means no room has that slug, and the detail page shows a "Room not found"
state. Anything else, or no connection at all (`status: 0`), shows the error
state with a retry. `core/api/describe-error.ts` turns a failure into the
sentence the page shows.

## Images

`image`, `gallery[]` and amenity `icon` are paths into the website's
`public/` folder (`/images/uploads/...`). The dashboard does not copy them: in
development `/images` is proxied to the web dev server, and in production both
apps are served from one origin.

## Adding an endpoint

1. Add or reuse the payload types in `packages/shared`.
2. Add the method to `CatalogService` and type the response.
3. Give the page loading, empty, error and ready states. Do not add fixture data.
