/**
 * A bookable room type, as the website stores it today
 * (apps/web/src/features/rooms/types/room.types.ts + data/rooms.ts).
 *
 * Display text (name, description, tags) lives in the website's i18n files
 * (apps/web/src/i18n/locales/{en,ar}/rooms.json); it is not part of this
 * contract until the API owns room content.
 */
export interface Room {
  id: string
  slug: string
  /** Hero image path, relative to the site root. */
  image: string
  gallery: string[]
}
