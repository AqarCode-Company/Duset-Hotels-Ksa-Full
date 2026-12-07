import { beforeEach, describe, expect, it, vi } from 'vitest'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const booking = (overrides: Record<string, unknown> = {}) => ({
  id: 'DUS-TK4598',
  roomId: 'executive-two-bed-room',
  checkIn: '2027-01-05',
  checkOut: '2027-01-08',
  adults: 2,
  children: 0,
  guestName: 'Noura',
  email: 'noura@example.com',
  phone: '+966500000000',
  arrivalTime: '14:00',
  requests: '',
  promo: 'DUSET10',
  nights: 3,
  ratePerNight: 640,
  subtotal: 1920,
  discount: 192,
  vat: 259,
  total: 1987,
  status: 'confirmed',
  createdAt: 1,
  ...overrides,
})

const signIn = () => {
  window.localStorage.setItem(
    'duset-auth',
    JSON.stringify({
      user: { name: 'Noura', email: 'noura@example.com', phone: '', memberSince: 1 },
      token: 'jwt-1',
      signedInAt: 1,
    }),
  )
}

describe('useBookingStore', () => {
  beforeEach(() => {
    vi.resetModules()
    window.localStorage.clear()
  })

  it('loads the signed-in guest reservations from the API', async () => {
    signIn()
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ bookings: [booking()] }))
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')

    const store = useBookingStore()
    await store.load()

    expect(store.status.value).toBe('ready')
    expect(store.bookings.value.map((item) => item.id)).toEqual(['DUS-TK4598'])
    expect(fetchMock).toHaveBeenCalledWith('/api/bookings?scope=mine', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer jwt-1' }),
    }))
  })

  it('sends a new reservation to the API and keeps what the server priced', async () => {
    signIn()
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ booking: booking() }, 201))
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')

    const store = useBookingStore()
    const created = await store.createBooking({
      roomId: 'executive-two-bed-room',
      checkIn: '2027-01-05',
      checkOut: '2027-01-08',
      adults: 2,
      children: 0,
      guestName: 'Noura',
      email: 'noura@example.com',
      phone: '+966500000000',
      arrivalTime: '14:00',
      requests: '',
      promo: 'DUSET10',
    })

    expect(created.total).toBe(1987)
    expect(store.getBooking('DUS-TK4598')?.status).toBe('confirmed')
    expect(fetchMock).toHaveBeenCalledWith('/api/bookings', expect.objectContaining({ method: 'POST' }))
  })

  it('surfaces the API error when the dates are taken', async () => {
    signIn()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ message: 'Those dates are already booked for this room' }, 409)),
    )
    const { useBookingStore } = await import('../booking.store')

    await expect(
      useBookingStore().createBooking({
        roomId: 'executive-two-bed-room',
        checkIn: '2027-01-05',
        checkOut: '2027-01-08',
        adults: 2,
        children: 0,
        guestName: 'Noura',
        email: 'noura@example.com',
        phone: '+966500000000',
        arrivalTime: '14:00',
        requests: '',
        promo: null,
      }),
    ).rejects.toThrow('Those dates are already booked for this room')
  })

  it('replaces a cancelled reservation with the API copy', async () => {
    signIn()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ bookings: [booking()] }))
      .mockResolvedValueOnce(jsonResponse({ booking: booking({ status: 'cancelled' }) }))
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')

    const store = useBookingStore()
    await store.load()
    await store.cancelBooking('DUS-TK4598')

    expect(store.getBooking('DUS-TK4598')?.status).toBe('cancelled')
    expect(fetchMock).toHaveBeenLastCalledWith('/api/bookings/DUS-TK4598/cancel', expect.objectContaining({ method: 'POST' }))
  })

  it('refuses to create a reservation without a session', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')

    await expect(
      useBookingStore().createBooking({
        roomId: 'executive-two-bed-room',
        checkIn: '2027-01-05',
        checkOut: '2027-01-08',
        adults: 2,
        children: 0,
        guestName: 'Noura',
        email: 'noura@example.com',
        phone: '+966500000000',
        arrivalTime: '14:00',
        requests: '',
        promo: null,
      }),
    ).rejects.toThrow()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
