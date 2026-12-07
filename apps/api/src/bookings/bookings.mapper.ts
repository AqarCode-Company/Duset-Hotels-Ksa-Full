import type { Booking as BookingRow } from '@prisma/client'
import type { Booking } from '@duset/shared'

/** `@db.Date` columns come back as UTC midnight, so the ISO date is exact. */
const isoDate = (date: Date): string => date.toISOString().slice(0, 10)

/** Major units for the website, which formats 395 as "SAR 395". */
const toMajor = (minor: number): number => minor / 100

export const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  roomId: row.roomId,
  checkIn: isoDate(row.checkIn),
  checkOut: isoDate(row.checkOut),
  adults: row.adults,
  children: row.children,
  guestName: row.guestName,
  email: row.email,
  phone: row.phone,
  arrivalTime: row.arrivalTime,
  requests: row.requests,
  promo: row.promo,
  nights: row.nights,
  ratePerNight: toMajor(row.ratePerNightMinor),
  subtotal: toMajor(row.subtotalMinor),
  discount: toMajor(row.discountMinor),
  vat: toMajor(row.vatMinor),
  total: toMajor(row.totalMinor),
  status: row.status === 'CANCELLED' ? 'cancelled' : 'confirmed',
  createdAt: row.createdAt.getTime(),
})
