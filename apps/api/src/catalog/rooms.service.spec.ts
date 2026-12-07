import { NotFoundException } from '@nestjs/common'
import { describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { RoomsService } from './rooms.service.js'

const amenity = (slug: string, position: number) => ({
  id: `amenity-${slug}`,
  slug,
  nameEn: slug,
  nameAr: slug,
  icon: `/icons/${slug}.webp`,
  isCore: true,
  position,
  createdAt: new Date(0),
  updatedAt: new Date(0),
})

const roomRow = (overrides: Record<string, unknown> = {}) => ({
  id: 'deluxe-room',
  slug: 'deluxe-room',
  nameEn: 'Deluxe Room',
  nameAr: 'غرفة ديلوكس',
  taglineEn: 'King bed · business ready',
  taglineAr: 'سرير كينج',
  descriptionEn: 'Deluxe room description.',
  descriptionAr: 'وصف الغرفة.',
  tagsEn: ['King Bed'],
  tagsAr: ['سرير كينج'],
  image: '/images/uploads/538/hero.webp',
  gallery: ['/images/uploads/538/one.webp'],
  pricePerNightMinor: 39500,
  currency: 'SAR',
  position: 1,
  createdAt: new Date(0),
  updatedAt: new Date(0),
  amenities: [
    { roomId: 'deluxe-room', amenityId: 'amenity-wifi', amenity: amenity('wifi', 2) },
    { roomId: 'deluxe-room', amenityId: 'amenity-parking', amenity: amenity('parking', 1) },
  ],
  ...overrides,
})

const serviceWith = (prisma: Record<string, unknown>) =>
  new RoomsService(prisma as unknown as PrismaService)

describe('RoomsService', () => {
  it('lists rooms in position order with amenities sorted by position', async () => {
    const findMany = vi.fn().mockResolvedValue([roomRow()])
    const service = serviceWith({ room: { findMany } })

    const rooms = await service.findAll()

    expect(findMany).toHaveBeenCalledWith({
      orderBy: { position: 'asc' },
      include: { amenities: { include: { amenity: true } } },
    })
    expect(rooms).toHaveLength(1)
    expect(rooms[0]).toMatchObject({
      id: 'deluxe-room',
      slug: 'deluxe-room',
      nameEn: 'Deluxe Room',
      nameAr: 'غرفة ديلوكس',
      pricePerNightMinor: 39500,
      currency: 'SAR',
      gallery: ['/images/uploads/538/one.webp'],
    })
    expect(rooms[0].amenities.map((item) => item.slug)).toEqual(['parking', 'wifi'])
  })

  it('returns one room by slug', async () => {
    const findUnique = vi.fn().mockResolvedValue(roomRow())
    const service = serviceWith({ room: { findUnique } })

    const room = await service.findBySlug('deluxe-room')

    expect(findUnique).toHaveBeenCalledWith({
      where: { slug: 'deluxe-room' },
      include: { amenities: { include: { amenity: true } } },
    })
    expect(room.slug).toBe('deluxe-room')
  })

  it('throws a 404 for an unknown slug', async () => {
    const service = serviceWith({ room: { findUnique: vi.fn().mockResolvedValue(null) } })

    await expect(service.findBySlug('no-such-room')).rejects.toBeInstanceOf(NotFoundException)
    await expect(service.findBySlug('no-such-room')).rejects.toThrow('Room "no-such-room" not found')
  })
})
