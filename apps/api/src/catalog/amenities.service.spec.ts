import { describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { AmenitiesService } from './amenities.service.js'

describe('AmenitiesService', () => {
  it('lists amenities in position order', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'a1',
        slug: 'freeWifi',
        nameEn: 'Free Wifi',
        nameAr: 'واي فاي مجاني',
        icon: '/images/uploads/amenities-icons/Free-Wifi.webp',
        isCore: true,
        position: 1,
        createdAt: new Date(0),
        updatedAt: new Date(0),
      },
    ])
    const service = new AmenitiesService({ amenity: { findMany } } as unknown as PrismaService)

    const amenities = await service.findAll()

    expect(findMany).toHaveBeenCalledWith({ orderBy: { position: 'asc' } })
    expect(amenities).toEqual([
      {
        slug: 'freeWifi',
        nameEn: 'Free Wifi',
        nameAr: 'واي فاي مجاني',
        icon: '/images/uploads/amenities-icons/Free-Wifi.webp',
        isCore: true,
        position: 1,
      },
    ])
  })

  it('returns an empty list when there are no amenities', async () => {
    const service = new AmenitiesService({
      amenity: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PrismaService)

    await expect(service.findAll()).resolves.toEqual([])
  })
})
