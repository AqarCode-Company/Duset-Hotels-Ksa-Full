import { ref } from 'vue'
import type { Booking, CreateBookingRequest, PaymentCard } from '@duset/shared'
import { ApiError } from '@/services/api/client'
import * as bookingsApi from '@/services/api/bookings'
import { useAuth } from '@/features/auth/useAuth'
import { nightsBetween, rateFor, PROMO_CODES } from './data/pricing'

const PAYMENTS_KEY = 'duset-payments'
const PREFS_KEY = 'duset-prefs'

const read = <T>(key: string): T | null => {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage blocked */
  }
}

export type BookingsStatus = 'idle' | 'loading' | 'ready' | 'error'

const seedCards = (): PaymentCard[] => [
  {
    id: 'card-demo-1',
    brand: 'visa',
    last4: '4242',
    expMonth: '08',
    expYear: '28',
    nameOnCard: 'DEMO GUEST',
    isDefault: true,
  },
]

/**
 * Reservations live on the API (apps/api), not in this browser: the API prices
 * every stay, generates the DUS-XXXXXX reference and keeps the record. Payment
 * cards and notification preferences are still local, because the API has no
 * routes for them yet.
 */
const bookings = ref<Booking[]>([])
const status = ref<BookingsStatus>('idle')
const error = ref('')
const cards = ref<PaymentCard[]>(read<PaymentCard[]>(PAYMENTS_KEY) ?? seedCards())

const persistCards = () => write(PAYMENTS_KEY, cards.value)

const describe = (cause: unknown, fallback: string) =>
  cause instanceof ApiError ? cause.message : fallback

export const promoCodes = Object.keys(PROMO_CODES)

export const useBookingStore = () => {
  const auth = useAuth()

  const requireToken = (): string => {
    const token = auth.token.value
    if (!token) throw new ApiError('Sign in to manage your bookings', 401)
    return token
  }

  /** Loads the signed-in guest's reservations. Safe to call from every page. */
  const load = async (force = false): Promise<void> => {
    if (!auth.token.value) {
      bookings.value = []
      status.value = 'idle'
      error.value = ''
      return
    }
    if (status.value === 'loading') return
    if (!force && status.value === 'ready') return
    status.value = 'loading'
    error.value = ''
    try {
      bookings.value = await bookingsApi.listBookings(auth.token.value)
      status.value = 'ready'
    } catch (cause) {
      error.value = describe(cause, 'Could not load your bookings')
      status.value = 'error'
    }
  }

  const refresh = () => load(true)

  const createBooking = async (input: CreateBookingRequest): Promise<Booking> => {
    const booking = await bookingsApi.createBooking(input, requireToken())
    bookings.value = [booking, ...bookings.value]
    status.value = 'ready'
    return booking
  }

  const cancelBooking = async (id: string): Promise<Booking> => {
    const updated = await bookingsApi.cancelBooking(id, requireToken())
    bookings.value = bookings.value.map((booking) => (booking.id === id ? updated : booking))
    return updated
  }

  /** Fetches one reservation the list may not have (a fresh page load). */
  const loadBooking = async (id: string): Promise<Booking | null> => {
    const cached = bookings.value.find((booking) => booking.id === id)
    if (cached) return cached
    if (!auth.token.value) return null
    try {
      const booking = await bookingsApi.fetchBooking(id, auth.token.value)
      bookings.value = [booking, ...bookings.value.filter((item) => item.id !== booking.id)]
      return booking
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return null
      throw cause
    }
  }

  const getBooking = (id: string) => bookings.value.find((booking) => booking.id === id)

  const upcomingBookings = () =>
    bookings.value
      .filter(
        (booking) =>
          booking.status === 'confirmed' && new Date(booking.checkOut).getTime() >= Date.now(),
      )
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))

  const pastBookings = () =>
    bookings.value
      .filter((booking) => new Date(booking.checkOut).getTime() < Date.now())
      .sort((a, b) => b.checkOut.localeCompare(a.checkOut))

  const nightsBooked = () =>
    bookings.value.filter((b) => b.status === 'confirmed').reduce((sum, b) => sum + b.nights, 0)

  const nearestUpcoming = () => upcomingBookings()[0] ?? null

  // Payments (local only until the API grows card routes)
  const addCard = (card: Omit<PaymentCard, 'id'>) => {
    const newCard: PaymentCard = { ...card, id: `card-${Date.now().toString(36)}` }
    const next = card.isDefault ? cards.value.map((c) => ({ ...c, isDefault: false })) : cards.value
    cards.value = [...next, newCard]
    persistCards()
    return newCard
  }

  const removeCard = (id: string) => {
    const remaining = cards.value.filter((card) => card.id !== id)
    if (remaining.length && !remaining.some((card) => card.isDefault)) {
      cards.value = remaining.map((card, index) => ({ ...card, isDefault: index === 0 }))
    } else {
      cards.value = remaining
    }
    persistCards()
  }

  const setDefaultCard = (id: string) => {
    cards.value = cards.value.map((card) => ({ ...card, isDefault: card.id === id }))
    persistCards()
  }

  // Preferences (local only)
  const readPrefs = () =>
    read<{ emailOffers: boolean; smsReminders: boolean }>(PREFS_KEY) ?? {
      emailOffers: true,
      smsReminders: false,
    }

  const writePrefs = (prefs: { emailOffers: boolean; smsReminders: boolean }) =>
    write(PREFS_KEY, prefs)

  /** Puts the local card and preference data back to how it shipped. */
  const resetLocalData = () => {
    cards.value = seedCards()
    persistCards()
    try {
      window.localStorage.removeItem(PREFS_KEY)
    } catch {
      /* storage blocked */
    }
  }

  return {
    bookings,
    status,
    error,
    cards,
    load,
    refresh,
    createBooking,
    cancelBooking,
    loadBooking,
    getBooking,
    upcomingBookings,
    pastBookings,
    nightsBooked,
    nearestUpcoming,
    addCard,
    removeCard,
    setDefaultCard,
    readPrefs,
    writePrefs,
    resetLocalData,
  }
}

export const defaultPricingFor = (roomId: string, checkIn: string, checkOut: string) => ({
  nights: nightsBetween(checkIn, checkOut),
  ratePerNight: rateFor(roomId),
})
