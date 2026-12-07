import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiBaseUrl, apiGet, apiRequest, apiUrl, setCsrfToken } from '../client'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

afterEach(() => {
  setCsrfToken(null)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('api client', () => {
  it('builds the API URL from VITE_API_URL, ignoring a trailing slash', () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000/')
    expect(apiBaseUrl()).toBe('http://localhost:3000')
    expect(apiUrl('/rooms')).toBe('http://localhost:3000/api/rooms')
  })

  it('uses the site origin when VITE_API_URL is empty', () => {
    vi.stubEnv('VITE_API_URL', '')
    expect(apiUrl('rooms/deluxe-room')).toBe('/api/rooms/deluxe-room')
  })

  it('returns the parsed JSON body', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ rooms: [{ id: 'deluxe-room' }] }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiGet('/rooms')).resolves.toEqual({ rooms: [{ id: 'deluxe-room' }] })
    expect(fetchMock).toHaveBeenCalledWith('/api/rooms', {
      headers: { Accept: 'application/json' },
      signal: undefined,
      credentials: 'include',
    })
  })

  it('throws ApiError with the status and the API message when the API answers with an error', async () => {
    vi.stubEnv('VITE_API_URL', '')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ message: 'Room not found' }, 404)))

    const error = await apiGet('/rooms/nope').catch((thrown: unknown) => thrown)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(404)
    expect((error as ApiError).message).toBe('Room not found')
  })

  it('throws ApiError with status 0 when the API cannot be reached', async () => {
    vi.stubEnv('VITE_API_URL', '')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await apiGet('/rooms').catch((thrown: unknown) => thrown)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(0)
    expect((error as ApiError).message).toBe('Could not reach the API')
  })

  it('sends the CSRF token on changes but not on reads', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    setCsrfToken('csrf-1')

    await apiGet('/rooms')
    await apiRequest('/bookings', { method: 'POST', body: { roomId: 'x' } })

    const read = fetchMock.mock.calls[0]![1] as RequestInit
    const write = fetchMock.mock.calls[1]![1] as RequestInit
    expect((read.headers as Record<string, string>)['X-CSRF-Token']).toBeUndefined()
    expect((write.headers as Record<string, string>)['X-CSRF-Token']).toBe('csrf-1')
  })

  it('fetches a CSRF token from /auth/me and retries once when a fresh page is refused', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: 'CSRF token missing or invalid' }, 403))
      .mockResolvedValueOnce(jsonResponse({ user: {}, csrfToken: 'csrf-fresh' }))
      .mockResolvedValueOnce(jsonResponse({ booking: { id: 'DUS-1' } }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest('/bookings', { method: 'POST', body: {} })).resolves.toEqual({ booking: { id: 'DUS-1' } })

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual(['/api/bookings', '/api/auth/me', '/api/bookings'])
    const retry = fetchMock.mock.calls[2]![1] as RequestInit
    expect((retry.headers as Record<string, string>)['X-CSRF-Token']).toBe('csrf-fresh')
  })

  it('does not retry other refusals', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ message: 'Staff only' }, 403))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest('/bookings', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 403 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
