/**
 * Catalog endpoints. Each function returns just the payload the site renders,
 * typed by the shared contracts in @duset/shared.
 */
import type {
  Amenity,
  Attraction,
  GalleryCategory,
  GetRoomResponse,
  ListAmenitiesResponse,
  ListAttractionsResponse,
  ListGalleryResponse,
  ListRoomsResponse,
  RoomCatalogItem,
} from '@duset/shared'
import { apiGet } from './client'

type Options = { signal?: AbortSignal }

export const fetchRooms = async (options: Options = {}): Promise<RoomCatalogItem[]> =>
  (await apiGet<ListRoomsResponse>('/rooms', options)).rooms

export const fetchRoom = async (slug: string, options: Options = {}): Promise<RoomCatalogItem> =>
  (await apiGet<GetRoomResponse>(`/rooms/${encodeURIComponent(slug)}`, options)).room

export const fetchAmenities = async (options: Options = {}): Promise<Amenity[]> =>
  (await apiGet<ListAmenitiesResponse>('/amenities', options)).amenities

export const fetchAttractions = async (options: Options = {}): Promise<Attraction[]> =>
  (await apiGet<ListAttractionsResponse>('/attractions', options)).attractions

export const fetchGallery = async (options: Options = {}): Promise<GalleryCategory[]> =>
  (await apiGet<ListGalleryResponse>('/gallery', options)).categories
