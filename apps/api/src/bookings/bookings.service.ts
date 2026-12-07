import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { Booking } from '@duset/shared'
import { PrismaService } from '../prisma/prisma.service.js'
import type { AuthenticatedUser } from '../auth/auth.types.js'
import { generateBookingReference } from './booking-reference.js'
import type { CreateBookingDto } from './bookings.dto.js'
import { toBooking } from './bookings.mapper.js'
import { priceStay } from './bookings.pricing.js'

/** A stay is [checkIn, checkOut); 365 nights is the longest bookable online. */
const MAX_NIGHTS = 365
const REFERENCE_ATTEMPTS = 5

const startOfTodayUtc = (): Date => {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
}

const parseDate = (value: string, field: string): Date => {
  const date = new Date(`${value}T00:00:00.000Z`)
  // A round trip catches 2026-02-31 and friends, which Date happily rolls over.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(`${field} is not a real date`)
  }
  return date
}

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Books one room for one stay.
   *
   * The room, the nights and every amount are worked out here: the request only
   * says who, which room and which dates.
   */
  async create(user: AuthenticatedUser, dto: CreateBookingDto): Promise<Booking> {
    const checkIn = parseDate(dto.checkIn, 'checkIn')
    const checkOut = parseDate(dto.checkOut, 'checkOut')

    if (checkOut.getTime() <= checkIn.getTime()) {
      throw new BadRequestException('checkOut must be after checkIn')
    }
    if (checkIn.getTime() < startOfTodayUtc().getTime()) {
      throw new BadRequestException('checkIn cannot be in the past')
    }

    const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000)
    if (nights > MAX_NIGHTS) {
      throw new BadRequestException(`A stay cannot be longer than ${MAX_NIGHTS} nights`)
    }

    const room = await this.prisma.room.findUnique({ where: { id: dto.roomId } })
    if (!room) {
      throw new NotFoundException(`Room "${dto.roomId}" not found`)
    }

    // Overlap: an existing stay that starts before this one ends and ends after
    // it starts. Checkout day is free for the next guest, hence the strict side.
    const clash = await this.prisma.booking.findFirst({
      where: {
        roomId: room.id,
        status: 'CONFIRMED',
        checkIn: { lt: checkOut },
        checkOut: { gt: checkIn },
      },
      select: { id: true },
    })
    if (clash) {
      throw new ConflictException('Those dates are already booked for this room')
    }

    const price = priceStay(room.pricePerNightMinor, nights, dto.promo)

    for (let attempt = 0; attempt < REFERENCE_ATTEMPTS; attempt += 1) {
      try {
        const row = await this.prisma.booking.create({
          data: {
            id: generateBookingReference(),
            roomId: room.id,
            userId: user.id,
            checkIn,
            checkOut,
            nights: price.nights,
            adults: dto.adults,
            children: dto.children ?? 0,
            guestName: dto.guestName.trim(),
            email: dto.email.trim().toLowerCase(),
            phone: dto.phone.trim(),
            arrivalTime: dto.arrivalTime,
            requests: (dto.requests ?? '').trim(),
            promo: dto.promo?.trim().toUpperCase() || null,
            ratePerNightMinor: price.ratePerNightMinor,
            subtotalMinor: price.subtotalMinor,
            discountMinor: price.discountMinor,
            vatMinor: price.vatMinor,
            totalMinor: price.totalMinor,
            currency: room.currency,
          },
        })
        return toBooking(row)
      } catch (error) {
        // Two guests booking at once can draw the same reference; draw again.
        if (!isUniqueViolation(error) || attempt === REFERENCE_ATTEMPTS - 1) {
          if (isUniqueViolation(error)) {
            throw new ServiceUnavailableException('Could not allocate a booking reference, try again')
          }
          throw error
        }
      }
    }

    throw new ServiceUnavailableException('Could not allocate a booking reference, try again')
  }

  /** The signed-in guest's own reservations, newest stay first. */
  async listForUser(userId: string): Promise<Booking[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      orderBy: [{ checkIn: 'desc' }, { createdAt: 'desc' }],
    })
    return rows.map(toBooking)
  }

  /** Every reservation, for staff only. */
  async listAll(): Promise<Booking[]> {
    const rows = await this.prisma.booking.findMany({
      orderBy: [{ checkIn: 'desc' }, { createdAt: 'desc' }],
    })
    return rows.map(toBooking)
  }

  async findOne(user: AuthenticatedUser, id: string): Promise<Booking> {
    const row = await this.prisma.booking.findUnique({ where: { id } })
    // A guest asking for someone else's booking gets the same answer as for one
    // that does not exist, so the endpoint cannot be used to probe references.
    if (!row || !this.canSee(user, row.userId)) {
      throw new NotFoundException(`Booking "${id}" not found`)
    }
    return toBooking(row)
  }

  /** Cancels a stay. Cancelling an already cancelled booking is a no-op. */
  async cancel(user: AuthenticatedUser, id: string): Promise<Booking> {
    const row = await this.prisma.booking.findUnique({ where: { id } })
    if (!row || !this.canSee(user, row.userId)) {
      throw new NotFoundException(`Booking "${id}" not found`)
    }

    if (row.status === 'CANCELLED') {
      return toBooking(row)
    }

    const updated = await this.prisma.booking.update({
      where: { id: row.id },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    })
    return toBooking(updated)
  }

  /** Staff see every reservation; a guest sees the ones on their account. */
  assertCanListAll(user: AuthenticatedUser): void {
    if (user.role !== 'staff') {
      throw new ForbiddenException('Only staff can list every booking')
    }
  }

  private canSee(user: AuthenticatedUser, ownerId: string | null): boolean {
    return user.role === 'staff' || ownerId === user.id
  }
}
