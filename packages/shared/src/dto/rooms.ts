import type { RoomCatalogItem } from '../domain/catalog.js'

export interface ListRoomsResponse {
  rooms: RoomCatalogItem[]
}

export interface GetRoomRequest {
  /** Room slug as it appears in the site URL (e.g. "excutive-two-bed-room"). */
  slug: string
}

export interface GetRoomResponse {
  room: RoomCatalogItem
}
