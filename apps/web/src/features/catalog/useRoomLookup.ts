/**
 * Room lookups for pages that hold a booking (dashboard, confirmation) and only
 * need the room's name or image by id. Falls back to the id when the catalog
 * has not loaded, which keeps those pages readable instead of blank.
 */
import { useLocalized } from '@/i18n/localized'
import { catalog } from './catalog.store'

export const useRoomLookup = () => {
  const { pick } = useLocalized()

  const roomById = (id: string) => catalog.rooms.data.find((room) => room.id === id)

  return {
    roomById,
    roomName: (id: string) => {
      const room = roomById(id)
      return room ? pick(room.nameEn, room.nameAr) : id
    },
    roomImage: (id: string) => roomById(id)?.image ?? '',
  }
}
