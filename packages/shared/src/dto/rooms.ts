import type { Room } from '../domain/room.js'

export interface ListRoomsResponse {
  rooms: Room[]
}

export interface GetRoomRequest {
  /** Room slug as it appears in the site URL (e.g. "excutive-two-bed-room"). */
  slug: string
}

export interface GetRoomResponse {
  room: Room
}
