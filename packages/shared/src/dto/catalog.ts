import type { Amenity, Attraction, GalleryCategory } from '../domain/catalog.js'

export interface ListAmenitiesResponse {
  amenities: Amenity[]
}

export interface ListAttractionsResponse {
  attractions: Attraction[]
}

export interface ListGalleryResponse {
  categories: GalleryCategory[]
}
