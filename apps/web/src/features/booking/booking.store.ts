import { ref } from 'vue'
import type { Booking, CreateBookingRequest, PaymentCard } from '@duset/shared'
import { ApiError } from '@/services/api/client'
import * as bookingsApi from '@/services/api/bookings'
import { useAuth, onSessionEnd } from '@/features/auth/useAuth'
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
/** Email of the account these reservations belong to; null while the list is empty. */
const owner = ref<string | null>(null)
const cards = ref<PaymentCard[]>(read<PaymentCard[]>(PAYMENTS_KEY) ?? seedCards())

/** Drops everything the previous account's session left in memory. */
const clearCache = () => {
  bookings.value = []
  status.value = 'idle'
  error.value = ''
  owner.value = null
}

// The cache holds one account's reservations, so a sign-out (or a sign-in as
// someone else) must not leave them on screen for the next person.
onSessionEnd(clearCache)

const currentOwner = (): string | null => {
  const { user } = useAuth()
  return user.value?.email?.toLowerCase() ?? null
}

const persistCards = () => write(PAYMENTS_KEY, cards.value)

const describe = (cause: unknown, fallback: string) =>
  cause instanceof ApiError ? cause.message : fallback

export const promoCodes = Object.keys(PROMO_CODES)

export const useBookingStore = () => {
  const auth = useAuth()

  /** The id of the sign-in a request starts under; a reply is dropped if it changed. */
  const requireSession = (): string => {
    const session = auth.sessionId.value
    if (!session) throw new ApiError('Sign in to manage your bookings', 401)
    return session
  }

  /**
   * True when what is in memory belongs to the signed-in account. When another
   * account's reservations are still there, they are dropped first: a shared
   * browser must never show the previous guest's stays.
   */
  const ownsCache = () => {
    const key = currentOwner()
    if (!key) return false
    if (owner.value !== key) {
      clearCache()
      owner.value = key
      return false
    }
    return true
  }

  /** The API refused the session, so end the session instead of showing its error. */
  const endedSession = (cause: unknown): boolean => {
    if (cause instanceof ApiError && (cause.status === 401 || cause.status === 403)) {
      auth.signOut()
      return true
    }
    return false
  }

  /** Loads the signed-in guest's reservations. Safe to call from every page. */
  const load = async (force = false): Promise<void> => {
    const session = auth.sessionId.value
    if (!session) {
      clearCache()
      return
    }
    const owns = ownsCache()
    if (status.value === 'loading') return
    if (!force && owns && status.value === 'ready') return
    status.value = 'loading'
    error.value = ''
    try {
      const list = await bookingsApi.listBookings()
      // The session changed while the list was in flight; the answer is not ours.
      if (auth.sessionId.value !== session) return
      // A cancellation the guest just made is newer than a list reply that was
      // already in flight: cancellation is final, so it wins over 'confirmed'.
      bookings.value = list.map((item) => {
        const local = bookings.value.find((booking) => booking.id === item.id)
        return local?.status === 'cancelled' && item.status !== 'cancelled' ? local : item
      })
      owner.value = currentOwner()
      status.value = 'ready'
    } catch (cause) {
      if (auth.sessionId.value !== session) return
      if (endedSession(cause)) return
      error.value = describe(cause, 'Could not load your bookings')
      status.value = 'error'
    }
  }

  const refresh = () => load(true)

  const createBooking = async (input: CreateBookingRequest): Promise<Booking> => {
    const session = requireSession()
    const booking = await bookingsApi.createBooking(input)
    // A reply to a session that has already ended must not land in the cache
    // the next guest is filling.
    if (auth.sessionId.value !== session) return booking
    ownsCache()
    bookings.value = [booking, ...bookings.value.filter((item) => item.id !== booking.id)]
    owner.value = currentOwner()
    // A list that was never fetched would show this one stay as the whole
    // history, so ask the API for the guest's real list.
    if (status.value !== 'ready') await load(true)
    return booking
  }

  const cancelBooking = async (id: string): Promise<Booking> => {
    const session = requireSession()
    let updated: Booking
    try {
      updated = await bookingsApi.cancelBooking(id)
    } catch (cause) {
      endedSession(cause)
      throw cause
    }
    if (auth.sessionId.value !== session) return updated
    ownsCache()
    bookings.value = bookings.value.map((booking) => (booking.id === id ? updated : booking))
    return updated
  }

  /** Fetches one reservation the list may not have (a fresh page load). */
  const loadBooking = async (id: string): Promise<Booking | null> => {
    // Without a session there is nothing to show, cached or not.
    const session = auth.sessionId.value
    if (!session) return null
    ownsCache()
    const cached = bookings.value.find((booking) => booking.id === id)
    if (cached) return cached
    try {
      const booking = await bookingsApi.fetchBooking(id)
      if (auth.sessionId.value !== session) return null
      bookings.value = [booking, ...bookings.value.filter((item) => item.id !== booking.id)]
      return booking
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return null
      if (endedSession(cause)) return null
      throw cause
    }
  }

  const getBooking = (id: string) => {
    const key = currentOwner()
    return key && owner.value === key ? bookings.value.find((booking) => booking.id === id) : undefined
  }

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
