/**
 * Catalog content the API serves: rooms, amenities, attractions and the gallery.
 *
 * Every user-facing string is bilingual and comes back as two fields,
 * `<field>En` / `<field>Ar`, matching the database columns one to one.
 * Money is always an integer in the currency's minor unit (halalas for SAR),
 * never a float.
 */
import type { Room } from './room.js'

/** A hotel amenity. `isCore` marks the set shown as "every room includes". */
export interface Amenity {
  slug: string
  nameEn: string
  nameAr: string
  /** Icon path, relative to the site root. */
  icon: string
  isCore: boolean
  position: number
}

/** A bookable room type with its content and included amenities. */
export interface RoomCatalogItem extends Room {
  nameEn: string
  nameAr: string
  taglineEn: string
  taglineAr: string
  descriptionEn: string
  descriptionAr: string
  tagsEn: string[]
  tagsAr: string[]
  /** Nightly rate in the currency's minor unit (halalas for SAR). */
  pricePerNightMinor: number
  /** ISO 4217 code, e.g. "SAR". */
  currency: string
  position: number
  amenities: Amenity[]
}

/** A nearby place shown on the attractions page. */
export interface Attraction {
  slug: string
  nameEn: string
  nameAr: string
  /** Image path, relative to the site root. */
  image: string
  /** Google Maps link, when the site has one for this place. */
  mapsUrl: string | null
  /** Distance from the hotel. Null until the hotel states one. */
  distanceEn: string | null
  distanceAr: string | null
  position: number
}

/** One image inside a gallery section. */
export interface GalleryImage {
  /** Image path, relative to the site root. */
  url: string
  position: number
}

/** A gallery section, e.g. interior/exterior or one per room type. */
export interface GalleryCategory {
  slug: string
  nameEn: string
  nameAr: string
  position: number
  images: GalleryImage[]
}
