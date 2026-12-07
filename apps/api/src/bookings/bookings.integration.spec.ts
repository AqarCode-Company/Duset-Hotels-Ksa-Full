/**
 * Auth and bookings against the real database.
 *
 * Like the catalog integration spec it talks to Postgres through PrismaService,
 * so it needs no HTTP server, and it skips itself when DATABASE_URL is unset.
 * Every row it creates is removed again at the end.
 */
import { existsSync } from 'node:fs'
import { config as loadEnv } from 'dotenv'
import { JwtService } from '@nestjs/jwt'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { AuthService } from '../auth/auth.service.js'
import type { AuthConfig } from '../auth/auth.config.js'
import { PasswordService } from '../auth/password.service.js'
import type { AuthenticatedUser } from '../auth/auth.types.js'
import { BookingsService } from './bookings.service.js'

if (!process.env.DATABASE_URL && existsSync('.env')) {
  loadEnv()
}

const hasDatabase = Boolean(process.env.DATABASE_URL)
const stamp = Date.now()
const guestEmail = `integration-guest-${stamp}@example.test`
const staffEmail = `integration-staff-${stamp}@example.test`
const password = 'integration-password'

describe.skipIf(!hasDatabase)('auth and bookings against the database', () => {
  const prisma = new PrismaService()
  const passwords = new PasswordService()
  const jwt = new JwtService({ secret: 'integration-secret-that-is-long-enough', signOptions: { expiresIn: '1h' } })
  const config: AuthConfig = {
    jwtSecret: 'integration-secret-that-is-long-enough',
    tokenTtl: '1h',
    cookie: { name: 'duset_session', secure: false, sameSite: 'lax', domain: null },
    allowedOrigins: [],
  }
  const auth = new AuthService(prisma, passwords, jwt, config)
  const bookings = new BookingsService(prisma)

  let guest: AuthenticatedUser
  let staff: AuthenticatedUser
  const createdBookingIds: string[] = []

  beforeAll(async () => {
    await prisma.connect()

    const registeredGuest = await auth.register({ name: 'Integration Guest', email: guestEmail, password })
    const registeredStaff = await auth.register({ name: 'Integration Staff', email: staffEmail, password })
    // Registration only makes guests; staff accounts are made out of band.
    await prisma.user.update({ where: { email: staffEmail }, data: { role: 'STAFF' } })

    const guestRow = await prisma.user.findUniqueOrThrow({ where: { email: guestEmail } })
    const staffRow = await prisma.user.findUniqueOrThrow({ where: { email: staffEmail } })
    guest = await auth.findAuthenticatedUser(guestRow.id)
    staff = await auth.findAuthenticatedUser(staffRow.id)

    expect(registeredGuest.user.role).toBe('guest')
    expect(registeredStaff.user.role).toBe('guest')
    expect(staff.role).toBe('staff')
  })

  afterAll(async () => {
    if (createdBookingIds.length > 0) {
      await prisma.booking.deleteMany({ where: { id: { in: createdBookingIds } } })
    }
    await prisma.user.deleteMany({ where: { email: { in: [guestEmail, staffEmail] } } })
    await prisma.$disconnect()
  })

  it('signs in with the password it stored', async () => {
    const result = await auth.login({ email: guestEmail, password })

    expect(result.user.email).toBe(guestEmail)
    expect(result.user.role).toBe('guest')
    await expect(jwt.verifyAsync(result.token)).resolves.toMatchObject({ sub: guest.id })
  })

  it('refuses the wrong password', async () => {
    await expect(auth.login({ email: guestEmail, password: 'nope-nope' })).rejects.toThrow('Invalid email or password')
  })

  it('books a room, prices it and keeps the reference unique', async () => {
    const booking = await bookings.create(guest, {
      roomId: 'deluxe-room',
      checkIn: '2027-06-01',
      checkOut: '2027-06-04',
      adults: 2,
      children: 1,
      guestName: 'Integration Guest',
      email: guestEmail,
      phone: '+966500000000',
      arrivalTime: '15:30',
      requests: 'Quiet room',
      promo: 'DUSET10',
    })
    createdBookingIds.push(booking.id)

    expect(booking.id).toMatch(/^DUS-/)
    expect(booking).toMatchObject({ nights: 3, ratePerNight: 395, subtotal: 1185, discount: 119, vat: 160, total: 1226 })

    const row = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })
    expect(row.totalMinor).toBe(122600)
    expect(row.checkIn.toISOString().slice(0, 10)).toBe('2027-06-01')
  })

  it('refuses a second stay that overlaps the first', async () => {
    await expect(
      bookings.create(guest, {
        roomId: 'deluxe-room',
        checkIn: '2027-06-03',
        checkOut: '2027-06-05',
        adults: 1,
        guestName: 'Integration Guest',
        email: guestEmail,
        phone: '+966500000000',
        arrivalTime: '12:00',
        requests: '',
        promo: null,
      }),
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('lists the stay for its guest and for staff, then cancels it', async () => {
    const mine = await bookings.listForUser(guest.id)
    expect(mine.some((booking) => booking.id === createdBookingIds[0])).toBe(true)

    const all = await bookings.listAll()
    expect(all.some((booking) => booking.id === createdBookingIds[0])).toBe(true)

    const cancelled = await bookings.cancel(staff, createdBookingIds[0] as string)
    expect(cancelled.status).toBe('cancelled')

    const row = await prisma.booking.findUniqueOrThrow({ where: { id: createdBookingIds[0] as string } })
    expect(row.cancelledAt).toBeInstanceOf(Date)
  })

  it('frees the dates again once the stay is cancelled', async () => {
    const rebooked = await bookings.create(guest, {
      roomId: 'deluxe-room',
      checkIn: '2027-06-01',
      checkOut: '2027-06-02',
      adults: 1,
      guestName: 'Integration Guest',
      email: guestEmail,
      phone: '+966500000000',
      arrivalTime: '12:00',
      requests: '',
      promo: null,
    })
    createdBookingIds.push(rebooked.id)

    expect(rebooked.status).toBe('confirmed')
  })
})
