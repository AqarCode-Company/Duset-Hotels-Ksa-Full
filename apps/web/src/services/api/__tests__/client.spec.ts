import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiBaseUrl, apiGet, apiUrl } from '../client'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

afterEach(() => {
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
})
