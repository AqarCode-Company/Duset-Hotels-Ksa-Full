/** Mirrors apps/web/src/features/booking/types.ts. */
export type BookingStatus = 'confirmed' | 'cancelled'

export interface Booking {
  id: string
  roomId: string
  /** ISO date, yyyy-mm-dd. */
  checkIn: string
  /** ISO date, yyyy-mm-dd. */
  checkOut: string
  adults: number
  children: number
  guestName: string
  email: string
  phone: string
  /** Local arrival time, HH:mm. */
  arrivalTime: string
  requests: string
  promo: string | null
  nights: number
  ratePerNight: number
  subtotal: number
  discount: number
  vat: number
  total: number
  status: BookingStatus
  /** Epoch milliseconds, as stored by the website. */
  createdAt: number
}

export interface PaymentCard {
  id: string
  brand: 'visa' | 'mastercard'
  last4: string
  expMonth: string
  expYear: string
  nameOnCard: string
  isDefault: boolean
}
