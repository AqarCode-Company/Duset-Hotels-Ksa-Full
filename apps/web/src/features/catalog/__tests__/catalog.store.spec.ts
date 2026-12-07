import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomCatalogItem } from '@duset/shared'

vi.mock('@/services/api/catalog', () => ({
  fetchRooms: vi.fn(),
  fetchAmenities: vi.fn(),
  fetchAttractions: vi.fn(),
  fetchGallery: vi.fn(),
  fetchRoom: vi.fn(),
}))

import { fetchAmenities, fetchAttractions, fetchGallery, fetchRoom, fetchRooms } from '@/services/api/catalog'
import { ApiError } from '@/services/api/client'
import { catalog, loadRoom, loadRooms } from '../catalog.store'

const room = { id: 'deluxe-room', slug: 'deluxe-room', nameEn: 'Deluxe Room' } as RoomCatalogItem
const mocked = {
  fetchRooms: vi.mocked(fetchRooms),
  fetchAmenities: vi.mocked(fetchAmenities),
  fetchAttractions: vi.mocked(fetchAttractions),
  fetchGallery: vi.mocked(fetchGallery),
  fetchRoom: vi.mocked(fetchRoom),
}

beforeEach(() => {
  vi.clearAllMocks()
  catalog.rooms.status = 'idle'
  catalog.rooms.error = ''
  catalog.rooms.data = []
  catalog.room.status = 'idle'
  catalog.room.error = ''
  catalog.room.data = null
})

describe('catalog store', () => {
  it('moves a resource from idle to ready with the API payload', async () => {
    mocked.fetchRooms.mockResolvedValue([room])

    const pending = loadRooms()
    expect(catalog.rooms.status).toBe('loading')
    await pending

    expect(catalog.rooms.status).toBe('ready')
    expect(catalog.rooms.data).toEqual([room])
    expect(catalog.rooms.error).toBe('')
  })

  it('keeps the failure visible instead of falling back to old content', async () => {
    mocked.fetchRooms.mockRejectedValue(new ApiError('Could not reach the API', 0))

    await loadRooms()

    expect(catalog.rooms.status).toBe('error')
    expect(catalog.rooms.error).toBe('Could not reach the API')
    expect(catalog.rooms.data).toEqual([])
  })

  it('recovers on retry after a failure', async () => {
    mocked.fetchRooms.mockRejectedValueOnce(new ApiError('Request failed with status 500', 500))
    await loadRooms()
    expect(catalog.rooms.status).toBe('error')

    mocked.fetchRooms.mockResolvedValueOnce([room])
    await loadRooms(true)

    expect(catalog.rooms.status).toBe('ready')
    expect(catalog.rooms.data).toEqual([room])
  })

  it('treats an empty list as ready, so the page can show the empty state', async () => {
    mocked.fetchRooms.mockResolvedValue([])

    await loadRooms()

    expect(catalog.rooms.status).toBe('ready')
    expect(catalog.rooms.data).toEqual([])
  })

  it('loads one room by slug and reuses it for the same slug', async () => {
    mocked.fetchRoom.mockResolvedValue(room)

    await loadRoom('deluxe-room')
    expect(catalog.room.data).toEqual(room)

    await loadRoom('deluxe-room')
    expect(mocked.fetchRoom).toHaveBeenCalledTimes(1)
  })
})
