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
      credentials: 'include',
    }))
  })

  it('sends a new reservation to the API and keeps what the server priced', async () => {
    signIn()
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? jsonResponse({ booking: booking() }, 201)
        : jsonResponse({ bookings: [booking()] }),
    )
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

  it('asks the API for the whole list after creating the first booking', async () => {
    signIn()
    const created = booking({ id: 'DUS-NEW001' })
    const older = booking({ id: 'DUS-OLD001', checkIn: '2026-11-02', checkOut: '2026-11-04' })
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? jsonResponse({ booking: created }, 201)
        : jsonResponse({ bookings: [created, older] }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')

    const store = useBookingStore()
    await store.createBooking({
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
    })

    expect(fetchMock).toHaveBeenCalledWith('/api/bookings?scope=mine', expect.anything())
    expect(store.status.value).toBe('ready')
    expect(store.bookings.value.map((item) => item.id)).toEqual(['DUS-NEW001', 'DUS-OLD001'])
  })

  it('drops the previous guest reservations when the session ends', async () => {
    signIn()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ bookings: [booking()] })))
    const { useBookingStore } = await import('../booking.store')
    const { useAuth } = await import('../../auth/useAuth')

    const store = useBookingStore()
    const auth = useAuth()
    await store.load()
    expect(store.bookings.value).toHaveLength(1)

    auth.signOut()

    expect(store.bookings.value).toHaveLength(0)
    expect(store.status.value).toBe('idle')
    expect(store.getBooking('DUS-TK4598')).toBeUndefined()
  })

  it('never shows a cached reservation to the next account on the same browser', async () => {
    signIn()
    const sara = { name: 'Sara', email: 'sara@example.com', phone: '', memberSince: 2 }
    // The browser decides which account a request belongs to by its cookie;
    // here that is whoever signed in last.
    let cookieOwner = 'noura'
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/api/auth/login')) {
        cookieOwner = 'sara'
        return jsonResponse({ user: sara, csrfToken: 'csrf-2', signedInAt: 2 })
      }
      if (url.includes('/api/bookings?scope=mine')) {
        return jsonResponse({
          bookings:
            cookieOwner === 'sara'
              ? [booking({ id: 'DUS-SARA01', email: 'sara@example.com' })]
              : [booking()],
        })
      }
      return jsonResponse({ booking: booking() })
    })
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')
    const { useAuth } = await import('../../auth/useAuth')

    const store = useBookingStore()
    await store.load()
    expect(store.getBooking('DUS-TK4598')).toBeDefined()

    await useAuth().signIn('sara@example.com', 'secret123')

    expect(store.getBooking('DUS-TK4598')).toBeUndefined()
    await store.load()
    expect(store.bookings.value.map((item) => item.id)).toEqual(['DUS-SARA01'])
  })

  it('does not answer a booking lookup from cache without a session', async () => {
    signIn()
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ bookings: [booking()] }))
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')
    const { useAuth } = await import('../../auth/useAuth')

    const store = useBookingStore()
    await store.load()
    useAuth().signOut()

    await expect(store.loadBooking('DUS-TK4598')).resolves.toBeNull()
  })

  it('signs the guest out when the API rejects the session', async () => {
    signIn()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ message: 'Unauthorized' }, 401)))
    const { useBookingStore } = await import('../booking.store')
    const { useAuth } = await import('../../auth/useAuth')

    const store = useBookingStore()
    const auth = useAuth()
    await store.load()

    expect(auth.isAuthenticated.value).toBe(false)
    expect(window.localStorage.getItem('duset-auth')).toBeNull()
    expect(store.bookings.value).toHaveLength(0)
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

  it('keeps a cancellation that a later list reply still reports as confirmed', async () => {
    signIn()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ bookings: [booking()] }))
      .mockResolvedValueOnce(jsonResponse({ booking: booking({ status: 'cancelled' }) }))
      .mockResolvedValueOnce(jsonResponse({ bookings: [booking()] }))
    vi.stubGlobal('fetch', fetchMock)
    const { useBookingStore } = await import('../booking.store')

    const store = useBookingStore()
    await store.load()
    await store.cancelBooking('DUS-TK4598')
    await store.load(true)

    expect(store.getBooking('DUS-TK4598')?.status).toBe('cancelled')
  })

  it('ignores a booking reply that arrives after the session ended', async () => {
    signIn()
    let release: (response: Response) => void = () => {}
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) =>
        url.endsWith('/api/auth/logout')
          ? Promise.resolve(new Response(null, { status: 204 }))
          : init?.method === 'POST'
          ? new Promise<Response>((resolve) => {
              release = resolve
            })
          : Promise.resolve(jsonResponse({ bookings: [] })),
      ),
    )
    const { useBookingStore } = await import('../booking.store')
    const { useAuth } = await import('../../auth/useAuth')

    const store = useBookingStore()
    const pending = store.createBooking({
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
    })
    useAuth().signOut()
    release(jsonResponse({ booking: booking() }, 201))
    await pending

    expect(store.bookings.value).toHaveLength(0)
    expect(store.getBooking('DUS-TK4598')).toBeUndefined()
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
