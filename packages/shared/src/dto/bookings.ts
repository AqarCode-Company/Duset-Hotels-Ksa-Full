import type { Booking } from '../domain/booking.js'

/** Same input the website's booking store takes (useBookingStore().createBooking). */
export interface CreateBookingRequest {
  roomId: string
  checkIn: string
  checkOut: string
  adults: number
  children: number
  guestName: string
  email: string
  phone: string
  arrivalTime: string
  requests: string
  promo: string | null
}

export interface CreateBookingResponse {
  booking: Booking
}

export interface ListBookingsResponse {
  bookings: Booking[]
}

/** One booking by its reference (`DUS-XXXXXX`). */
export interface GetBookingResponse {
  booking: Booking
}

export interface CancelBookingRequest {
  id: string
}

export interface CancelBookingResponse {
  booking: Booking
}
