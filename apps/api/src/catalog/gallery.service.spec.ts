import { describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { GalleryService } from './gallery.service.js'

describe('GalleryService', () => {
  it('lists sections in position order with images sorted by position', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'g1',
        slug: 'interior-exterior',
        nameEn: 'Interior & Exterior',
        nameAr: 'من الداخل والخارج',
        position: 1,
        createdAt: new Date(0),
        updatedAt: new Date(0),
        images: [
          { id: 'i2', categoryId: 'g1', url: '/images/uploads/538/b.webp', position: 2 },
          { id: 'i1', categoryId: 'g1', url: '/images/uploads/538/a.webp', position: 1 },
        ],
      },
    ])
    const service = new GalleryService({
      galleryCategory: { findMany },
    } as unknown as PrismaService)

    const categories = await service.findAll()

    expect(findMany).toHaveBeenCalledWith({
      orderBy: { position: 'asc' },
      include: { images: true },
    })
    expect(categories).toHaveLength(1)
    expect(categories[0].slug).toBe('interior-exterior')
    expect(categories[0].images).toEqual([
      { url: '/images/uploads/538/a.webp', position: 1 },
      { url: '/images/uploads/538/b.webp', position: 2 },
    ])
  })

  it('returns an empty list when there are no sections', async () => {
    const service = new GalleryService({
      galleryCategory: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PrismaService)

    await expect(service.findAll()).resolves.toEqual([])
  })
})
