import { describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { AttractionsService } from './attractions.service.js'

describe('AttractionsService', () => {
  it('lists attractions in position order and keeps a missing Maps link null', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'at1',
        slug: 'dumasaqqs',
        nameEn: 'Dumasaqqs',
        nameAr: 'الدرعية',
        image: '/images/uploads/538/3203_99duset_hotel_suites__47_.webp',
        mapsUrl: null,
        distanceEn: null,
        distanceAr: null,
        position: 1,
      },
    ])
    const service = new AttractionsService({
      attraction: { findMany },
    } as unknown as PrismaService)

    const attractions = await service.findAll()

    expect(findMany).toHaveBeenCalledWith({ orderBy: { position: 'asc' } })
    expect(attractions).toEqual([
      {
        slug: 'dumasaqqs',
        nameEn: 'Dumasaqqs',
        nameAr: 'الدرعية',
        image: '/images/uploads/538/3203_99duset_hotel_suites__47_.webp',
        mapsUrl: null,
        distanceEn: null,
        distanceAr: null,
        position: 1,
      },
    ])
  })

  it('returns an empty list when there are no attractions', async () => {
    const service = new AttractionsService({
      attraction: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PrismaService)

    await expect(service.findAll()).resolves.toEqual([])
  })
})
