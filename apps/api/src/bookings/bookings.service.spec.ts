import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import type { AuthenticatedUser } from '../auth/auth.types.js'
import { BookingsService } from './bookings.service.js'

const deluxe = {
  id: 'deluxe-room',
  pricePerNightMinor: 39500,
  currency: 'SAR',
}

type BookingRow = Record<string, unknown> & {
  id: string
  roomId: string
  userId: string | null
  status: 'CONFIRMED' | 'CANCELLED'
  checkIn: Date
  checkOut: Date
}

/** In-memory stand-in for the Prisma calls the service makes. */
const fakePrisma = () => {
  const bookings: BookingRow[] = []
  return {
    bookings,
    room: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === deluxe.id ? deluxe : null,
    },
    booking: {
      findFirst: async ({
        where,
      }: {
        where: { roomId: string; status: string; checkIn: { lt: Date }; checkOut: { gt: Date } }
      }) =>
        bookings.find(
          (row) =>
            row.roomId === where.roomId &&
            row.status === where.status &&
            row.checkIn < where.checkIn.lt &&
            row.checkOut > where.checkOut.gt,
        ) ?? null,
      create: async ({ data }: { data: Record<string, unknown> & { id: string } }) => {
        if (bookings.some((row) => row.id === data.id)) {
          throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
            code: 'P2002',
            clientVersion: 'test',
          })
        }
        const row: BookingRow = {
          children: 0,
          requests: '',
          promo: null,
          currency: 'SAR',
          status: 'CONFIRMED',
          cancelledAt: null,
          createdAt: new Date('2026-12-01T10:00:00Z'),
          updatedAt: new Date('2026-12-01T10:00:00Z'),
          ...data,
        } as unknown as BookingRow
        bookings.push(row)
        return row
      },
      findMany: async ({ where }: { where?: { userId?: string } }) =>
        where?.userId ? bookings.filter((row) => row.userId === where.userId) : [...bookings],
      findUnique: async ({ where }: { where: { id: string } }) =>
        bookings.find((row) => row.id === where.id) ?? null,
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = bookings.find((entry) => entry.id === where.id)
        if (!row) throw new Error('missing row')
        Object.assign(row, data)
        return row
      },
    },
  }
}

const guest: AuthenticatedUser = {
  id: 'user-guest',
  name: 'Noura',
  email: 'noura@example.com',
  phone: '+966500000000',
  memberSince: 1,
  role: 'guest',
}

const staff: AuthenticatedUser = { ...guest, id: 'user-staff', email: 'manager@duset.com', role: 'staff' }

const request = (overrides: Record<string, unknown> = {}) => ({
  roomId: deluxe.id,
  checkIn: '2026-12-20',
  checkOut: '2026-12-23',
  adults: 2,
  children: 0,
  guestName: 'Noura Al-Harbi',
  email: 'Noura@Example.com',
  phone: '+966500000000',
  arrivalTime: '14:00',
  requests: 'High floor',
  promo: null,
  ...overrides,
})

describe('BookingsService', () => {
  let prisma: ReturnType<typeof fakePrisma>
  let service: BookingsService

  beforeEach(() => {
    prisma = fakePrisma()
    service = new BookingsService(prisma as unknown as PrismaService)
  })

  it('books a stay and computes every amount from the room row', async () => {
    const booking = await service.create(guest, request({ promo: 'DUSET10' }))

    expect(booking.id).toMatch(/^DUS-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/)
    expect(booking).toMatchObject({
      roomId: 'deluxe-room',
      checkIn: '2026-12-20',
      checkOut: '2026-12-23',
      nights: 3,
      ratePerNight: 395,
      subtotal: 1185,
      discount: 119,
      vat: 160,
      total: 1226,
      status: 'confirmed',
      email: 'noura@example.com',
      promo: 'DUSET10',
    })
    // Stored in halalas, never a float.
    expect(prisma.bookings[0]).toMatchObject({ totalMinor: 122600, userId: 'user-guest' })
  })

  it('refuses dates that are already taken for that room', async () => {
    await service.create(guest, request())

    await expect(
      service.create(guest, request({ checkIn: '2026-12-22', checkOut: '2026-12-24' })),
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('allows the next guest to arrive on the day the previous one leaves', async () => {
    await service.create(guest, request())

    const next = await service.create(guest, request({ checkIn: '2026-12-23', checkOut: '2026-12-25' }))
    expect(next.nights).toBe(2)
  })

  it('lets a cancelled stay free its dates again', async () => {
    const booking = await service.create(guest, request())
    await service.cancel(guest, booking.id)

    const rebooked = await service.create(guest, request())
    expect(rebooked.checkIn).toBe('2026-12-20')
  })

  it('rejects dates that are in the past, backwards or not real', async () => {
    await expect(service.create(guest, request({ checkIn: '2020-01-01', checkOut: '2020-01-03' }))).rejects.toBeInstanceOf(
      BadRequestException,
    )
    await expect(
      service.create(guest, request({ checkIn: '2026-12-23', checkOut: '2026-12-20' })),
    ).rejects.toBeInstanceOf(BadRequestException)
    await expect(
      service.create(guest, request({ checkIn: '2026-02-31', checkOut: '2026-03-02' })),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('rejects an unknown room', async () => {
    await expect(service.create(guest, request({ roomId: 'no-such-room' }))).rejects.toBeInstanceOf(NotFoundException)
  })

  it('hides another guest\'s booking behind a 404, and shows it to staff', async () => {
    const booking = await service.create(guest, request())
    const otherGuest: AuthenticatedUser = { ...guest, id: 'user-other' }

    await expect(service.findOne(otherGuest, booking.id)).rejects.toBeInstanceOf(NotFoundException)
    await expect(service.findOne(staff, booking.id)).resolves.toMatchObject({ id: booking.id })
  })

  it('lists only your own bookings, and everything for staff', async () => {
    await service.create(guest, request())
    await service.create({ ...guest, id: 'user-other' }, request({ checkIn: '2027-01-10', checkOut: '2027-01-12' }))

    await expect(service.listForUser('user-guest')).resolves.toHaveLength(1)
    await expect(service.listAll()).resolves.toHaveLength(2)
    expect(() => service.assertCanListAll(guest)).toThrow(ForbiddenException)
    expect(() => service.assertCanListAll(staff)).not.toThrow()
  })

  it('cancels once and stays cancelled', async () => {
    const booking = await service.create(guest, request())

    const cancelled = await service.cancel(guest, booking.id)
    expect(cancelled.status).toBe('cancelled')

    const again = await service.cancel(guest, booking.id)
    expect(again.status).toBe('cancelled')
    expect(prisma.bookings[0]?.cancelledAt).toBeInstanceOf(Date)
  })
})
