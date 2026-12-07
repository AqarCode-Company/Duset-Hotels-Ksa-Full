import { beforeEach, describe, expect, it, vi } from 'vitest'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const account = { name: 'Noura', email: 'noura@example.com', phone: '', memberSince: 1 }

describe('useAuth', () => {
  beforeEach(() => {
    vi.resetModules()
    window.localStorage.clear()
  })

  it('stores the token the API returns and keeps the account', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ user: account, token: 'jwt-1', signedInAt: 123 }, 200),
    )
    vi.stubGlobal('fetch', fetchMock)
    const { useAuth } = await import('../useAuth')

    const auth = useAuth()
    await expect(auth.signIn('Noura@Example.com', 'secret123')).resolves.toEqual({ ok: true })

    expect(auth.user.value?.email).toBe('noura@example.com')
    expect(auth.token.value).toBe('jwt-1')
    expect(auth.isAuthenticated.value).toBe(true)
    expect(JSON.parse(window.localStorage.getItem('duset-auth') ?? '{}').token).toBe('jwt-1')
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({ method: 'POST' }))
  })

  it('reports a refused sign-in instead of signing anyone in', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ message: 'Invalid email or password' }, 401)),
    )
    const { useAuth } = await import('../useAuth')

    const auth = useAuth()
    await expect(auth.signIn('noura@example.com', 'wrong-password')).resolves.toEqual({
      ok: false,
      reason: 'invalid-credentials',
    })
    expect(auth.isAuthenticated.value).toBe(false)
    expect(window.localStorage.getItem('duset-auth')).toBeNull()
  })

  it('reports an email the API already knows', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ message: 'An account with that email already exists' }, 409)),
    )
    const { useAuth } = await import('../useAuth')

    await expect(useAuth().register('Noura', 'noura@example.com', 'secret123')).resolves.toEqual({
      ok: false,
      reason: 'email-taken',
    })
  })

  it('drops a stored session the API no longer accepts', async () => {
    window.localStorage.setItem(
      'duset-auth',
      JSON.stringify({ user: account, token: 'stale', signedInAt: 1 }),
    )
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ message: 'Unauthorized' }, 401)))
    const { useAuth } = await import('../useAuth')

    const auth = useAuth()
    expect(auth.isAuthenticated.value).toBe(true)
    await auth.refreshSession()
    expect(auth.isAuthenticated.value).toBe(false)
    expect(window.localStorage.getItem('duset-auth')).toBeNull()
  })

  it('does not resurrect a session signed out while the refresh was in flight', async () => {
    window.localStorage.setItem(
      'duset-auth',
      JSON.stringify({ user: account, token: 'jwt-1', signedInAt: 1 }),
    )
    let release: (response: Response) => void = () => {}
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((resolve) => {
        release = resolve
      })),
    )
    const { useAuth } = await import('../useAuth')

    const auth = useAuth()
    const pending = auth.refreshSession()
    auth.signOut()
    release(jsonResponse({ user: { ...account, name: 'Noura A.' } }))
    await pending

    expect(auth.isAuthenticated.value).toBe(false)
    expect(window.localStorage.getItem('duset-auth')).toBeNull()
  })

  it('tells the account caches when the session ends', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ user: account, token: 'jwt-1', signedInAt: 123 }, 200),
    )
    vi.stubGlobal('fetch', fetchMock)
    const { useAuth, onSessionEnd } = await import('../useAuth')

    let ended = 0
    const off = onSessionEnd(() => {
      ended += 1
    })
    const auth = useAuth()
    await auth.signIn('noura@example.com', 'secret123')
    auth.signOut()
    off()

    expect(ended).toBe(1)
  })

  it('validates locally before it calls the API', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const { useAuth } = await import('../useAuth')

    const auth = useAuth()
    await expect(auth.signIn('not-an-email', 'secret123')).resolves.toEqual({
      ok: false,
      reason: 'invalid-email',
    })
    await expect(auth.signIn('noura@example.com', '123')).resolves.toEqual({
      ok: false,
      reason: 'weak-password',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
