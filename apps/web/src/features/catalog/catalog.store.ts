/**
 * Catalog store: one shared copy of the content the API serves, so a page that
 * needs rooms, amenities, attractions or the gallery does not refetch what the
 * previous page already loaded.
 *
 * Each resource carries its own status. There is no fallback to the old
 * hardcoded content: while loading, the UI shows a loading state; when the
 * request fails, it shows the error and a retry; when the API returns an empty
 * list, it shows the empty state.
 */
import { reactive } from 'vue'
import type { Amenity, Attraction, GalleryCategory, RoomCatalogItem } from '@duset/shared'
import {
  fetchAmenities,
  fetchAttractions,
  fetchGallery,
  fetchRoom,
  fetchRooms,
} from '@/services/api/catalog'
import { ApiError } from '@/services/api/client'

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface ResourceState<T> {
  status: LoadStatus
  /** Human readable reason, empty unless status is 'error'. */
  error: string
  data: T
}

const resource = <T>(data: T): ResourceState<T> => ({ status: 'idle', error: '', data })

export const describeError = (error: unknown): string => {
  if (error instanceof ApiError) {
    return error.status > 0 ? `${error.message} (HTTP ${error.status})` : error.message
  }
  return error instanceof Error ? error.message : 'Unknown error'
}

export const catalog = reactive({
  rooms: resource<RoomCatalogItem[]>([]),
  amenities: resource<Amenity[]>([]),
  attractions: resource<Attraction[]>([]),
  gallery: resource<GalleryCategory[]>([]),
  room: resource<RoomCatalogItem | null>(null),
})

/** Slug of the room currently held in catalog.room, so a revisit can reuse it. */
let loadedRoomSlug = ''

const inFlight = new Map<string, Promise<void>>()

const loadResource = <T>(
  key: string,
  target: ResourceState<T>,
  fetcher: () => Promise<T>,
  force = false,
): Promise<void> => {
  const pending = inFlight.get(key)
  if (pending) return pending
  if (target.status === 'ready' && !force) return Promise.resolve()

  target.status = 'loading'
  target.error = ''
  const request = (async () => {
    try {
      target.data = await fetcher()
      target.status = 'ready'
    } catch (error) {
      target.error = describeError(error)
      target.status = 'error'
    } finally {
      inFlight.delete(key)
    }
  })()
  inFlight.set(key, request)
  return request
}

export const loadRooms = (force = false) =>
  loadResource('rooms', catalog.rooms, () => fetchRooms(), force)

export const loadAmenities = (force = false) =>
  loadResource('amenities', catalog.amenities, () => fetchAmenities(), force)

export const loadAttractions = (force = false) =>
  loadResource('attractions', catalog.attractions, () => fetchAttractions(), force)

export const loadGallery = (force = false) =>
  loadResource('gallery', catalog.gallery, () => fetchGallery(), force)

export const loadRoom = (slug: string, force = false): Promise<void> => {
  if (!force && loadedRoomSlug === slug && catalog.room.status === 'ready') return Promise.resolve()
  loadedRoomSlug = slug
  return loadResource('room', catalog.room, () => fetchRoom(slug), true)
}

/** Loads the four lists once; safe to call from every page that needs them. */
export const ensureCatalogLoaded = (): Promise<void[]> =>
  Promise.all([loadRooms(), loadAmenities(), loadAttractions(), loadGallery()])

export const useCatalog = () => ({
  catalog,
  loadRooms,
  loadAmenities,
  loadAttractions,
  loadGallery,
  loadRoom,
  ensureCatalogLoaded,
})
