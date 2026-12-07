/**
 * End-to-end check of the catalog against a seeded database.
 *
 * It talks to Postgres through the same PrismaService the API uses, so it needs
 * no running HTTP server. Without DATABASE_URL (a fresh checkout, CI) it skips
 * instead of failing.
 */
import { existsSync } from 'node:fs'
import { config as loadEnv } from 'dotenv'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { AmenitiesService } from './amenities.service.js'
import { AttractionsService } from './attractions.service.js'
import { GalleryService } from './gallery.service.js'
import { RoomsService } from './rooms.service.js'

if (!process.env.DATABASE_URL && existsSync('.env')) {
  loadEnv()
}

const hasDatabase = Boolean(process.env.DATABASE_URL)

describe.skipIf(!hasDatabase)('catalog against the seeded database', () => {
  const prisma = new PrismaService()
  const rooms = new RoomsService(prisma)
  const amenities = new AmenitiesService(prisma)
  const attractions = new AttractionsService(prisma)
  const gallery = new GalleryService(prisma)

  beforeAll(async () => {
    await prisma.connect()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('serves the four room types the site ships, in order', async () => {
    const list = await rooms.findAll()

    expect(list.map((room) => room.slug)).toEqual([
      'deluxe-room',
      'one-bed-room-apartment',
      'excutive-two-bed-room',
      'deluxe-two-bed-room',
    ])
    expect(list[0]).toMatchObject({
      id: 'deluxe-room',
      nameEn: 'Deluxe Room',
      nameAr: 'غرفة ديلوكس',
      pricePerNightMinor: 39500,
      currency: 'SAR',
    })
    expect(list[0].gallery).toHaveLength(5)
    expect(list[0].amenities).toHaveLength(8)
  })

  it('serves one room by its real slug, typo included', async () => {
    const room = await rooms.findBySlug('excutive-two-bed-room')

    expect(room.id).toBe('executive-two-bed-room')
    expect(room.pricePerNightMinor).toBe(64000)
  })

  it('404s an unknown room slug', async () => {
    await expect(rooms.findBySlug('not-a-room')).rejects.toBeInstanceOf(NotFoundException)
  })

  it('serves every amenity, with the core set flagged', async () => {
    const list = await amenities.findAll()

    expect(list).toHaveLength(20)
    expect(list.filter((item) => item.isCore)).toHaveLength(8)
    expect(list[0].slug).toBe('freeWifi')
  })

  it('serves every attraction, with the Maps link where the site has one', async () => {
    const list = await attractions.findAll()

    expect(list).toHaveLength(9)
    expect(list.find((item) => item.slug === 'dumasaqqs')?.mapsUrl).toBeNull()
    expect(list.find((item) => item.slug === 'cenomiMall')?.mapsUrl).toContain('maps.app.goo.gl')
  })

  it('serves every gallery section with its images', async () => {
    const list = await gallery.findAll()

    expect(list).toHaveLength(5)
    expect(list.map((section) => section.slug)).toEqual([
      'interior-exterior',
      'deluxe-room',
      'one-bed-room-apartment',
      'executive-two-bed-room',
      'deluxe-two-bed-room',
    ])
    expect(list.reduce((total, section) => total + section.images.length, 0)).toBe(30)
  })
})
