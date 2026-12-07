import { HttpException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { Response } from 'express'
import { describe, expect, it } from 'vitest'
import { AttemptLimiter } from './attempt-limiter.js'
import type { AuthConfig } from './auth.config.js'
import { AuthController } from './auth.controller.js'
import type { AuthService } from './auth.service.js'
import { csrfMatches } from './session-cookie.js'

const secret = 'test-secret-that-is-long-enough-1234567890'
const jwt = new JwtService({ secret, signOptions: { expiresIn: '1h' } })

const config = (over: Partial<AuthConfig['cookie']> = {}): AuthConfig => ({
  jwtSecret: secret,
  tokenTtl: '1h',
  cookie: { name: 'duset_session', secure: true, sameSite: 'lax', domain: null, ...over },
  allowedOrigins: [],
})

const user = { name: 'A', email: 'a@example.test', phone: '', memberSince: 1, role: 'guest' as const }

const fakeResponse = () => {
  const calls: { set: unknown[][]; cleared: unknown[][] } = { set: [], cleared: [] }
  const res = {
    cookie: (...args: unknown[]) => void calls.set.push(args),
    clearCookie: (...args: unknown[]) => void calls.cleared.push(args),
  } as unknown as Response
  return { res, calls }
}

const request = (over: { ip?: string; origin?: string; host?: string; forwardedHost?: string } = {}) =>
  ({
    ip: over.ip ?? '203.0.113.9',
    headers: { origin: over.origin, host: over.host, 'x-forwarded-host': over.forwardedHost },
    socket: {},
  }) as never

const controllerFor = async (cfg: AuthConfig, limiter = new AttemptLimiter()) => {
  const token = await jwt.signAsync({ sub: 'user-1' })
  const service = {
    login: async () => ({ user, token, signedInAt: 5 }),
    register: async () => ({ user, token, signedInAt: 5 }),
  } as unknown as AuthService
  return { controller: new AuthController(service, jwt, limiter, cfg), token, limiter }
}

/** A controller whose sign-in always fails, so attempts are never reset by a success. */
const failingController = (cfg: AuthConfig) => {
  const service = {
    login: async () => {
      throw new UnauthorizedException('Invalid email or password')
    },
  } as unknown as AuthService
  return new AuthController(service, jwt, new AttemptLimiter(), cfg)
}

const statusOf = async (call: () => Promise<unknown>): Promise<number> => {
  try {
    await call()
    return 200
  } catch (error) {
    return error instanceof HttpException ? error.getStatus() : 0
  }
}

describe('AuthController (session cookie)', () => {
  it('login sets an httpOnly cookie and keeps the token out of the body', async () => {
    const { controller, token } = await controllerFor(config())
    const { res, calls } = fakeResponse()

    const body = await controller.login({ email: 'a@example.test', password: 'secret1' }, request(), res)

    expect(body).not.toHaveProperty('token')
    expect(JSON.stringify(body)).not.toContain(token)
    expect(body.signedInAt).toBe(5)
    expect(csrfMatches(secret, token, body.csrfToken)).toBe(true)

    const [name, value, options] = calls.set[0] as [string, string, Record<string, unknown>]
    expect(name).toBe('duset_session')
    expect(value).toBe(token)
    expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax', path: '/api' })
    // The cookie lives as long as the token: about an hour.
    expect(options.maxAge as number).toBeGreaterThan(3_500_000)
    expect(options.maxAge as number).toBeLessThanOrEqual(3_600_000)
  })

  it('register sets the cookie too', async () => {
    const { controller, token } = await controllerFor(config())
    const { res, calls } = fakeResponse()

    const body = await controller.register(
      { name: 'A', email: 'a@example.test', password: 'secret1' },
      request(),
      res,
    )

    expect(body).not.toHaveProperty('token')
    expect(calls.set).toHaveLength(1)
    expect(csrfMatches(secret, token, body.csrfToken)).toBe(true)
  })

  it('logout clears the cookie with the attributes it was set with', async () => {
    const { controller } = await controllerFor(config({ sameSite: 'none', domain: '.example.com' }))
    const { res, calls } = fakeResponse()

    controller.logout(request(), res)

    expect(calls.cleared[0]).toEqual([
      'duset_session',
      { httpOnly: true, secure: true, sameSite: 'none', path: '/api', domain: '.example.com' },
    ])
  })

  it('me returns a fresh CSRF token for the session cookie it was called with', async () => {
    const { controller, token } = await controllerFor(config())
    const result = controller.me({ id: 'user-1', ...user }, { sessionToken: token } as never)
    expect(csrfMatches(secret, token, result.csrfToken)).toBe(true)
  })

  it('refuses to sign anyone in from an origin that is not allowed', async () => {
    const { controller } = await controllerFor({ ...config(), allowedOrigins: ['https://duset.sa'] })
    const { res, calls } = fakeResponse()

    const status = await statusOf(() =>
      controller.login({ email: 'a@example.test', password: 'secret1' }, request({ origin: 'https://evil.test' }), res),
    )

    expect(status).toBe(403)
    // The important part: a cross-site form cannot plant a session cookie either.
    expect(calls.set).toHaveLength(0)
  })

  it('signs in normally from an allowed origin', async () => {
    const { controller } = await controllerFor({ ...config(), allowedOrigins: ['https://duset.sa'] })
    const { res, calls } = fakeResponse()

    const status = await statusOf(() =>
      controller.login({ email: 'a@example.test', password: 'secret1' }, request({ origin: 'https://duset.sa' }), res),
    )

    expect(status).toBe(200)
    expect(calls.set).toHaveLength(1)
  })

  it('refuses a cross-site sign-in even when no allowlist is configured', async () => {
    // The documented same-origin deployment sets no CORS_ORIGIN, so the check
    // falls back to the host the request was addressed to.
    const { controller } = await controllerFor(config())
    const { res, calls } = fakeResponse()

    const status = await statusOf(() =>
      controller.login(
        { email: 'a@example.test', password: 'secret1' },
        request({ origin: 'https://evil.test', host: 'duset.sa' }),
        res,
      ),
    )

    expect(status).toBe(403)
    expect(calls.set).toHaveLength(0)
  })

  it('accepts the site\'s own origin when no allowlist is configured', async () => {
    const { controller } = await controllerFor(config())
    const { res, calls } = fakeResponse()

    const status = await statusOf(() =>
      controller.login(
        { email: 'a@example.test', password: 'secret1' },
        request({ origin: 'https://duset.sa', host: 'duset.sa' }),
        res,
      ),
    )

    expect(status).toBe(200)
    expect(calls.set).toHaveLength(1)
  })

  it('refuses a cross-site sign-out and leaves the cookie alone', async () => {
    const { controller } = await controllerFor(config())
    const { res, calls } = fakeResponse()

    const status = await statusOf(async () =>
      controller.logout(request({ origin: 'https://evil.test', host: 'duset.sa' }), res),
    )

    expect(status).toBe(403)
    expect(calls.cleared).toHaveLength(0)
  })

  it('stops password guessing after ten tries from one address, and leaves others alone', async () => {
    const controller = failingController(config())
    const attempt = (ip: string) => () =>
      controller.login({ email: 'a@example.test', password: 'wrong-one' }, request({ ip }), fakeResponse().res)

    for (let i = 0; i < 10; i += 1) {
      expect(await statusOf(attempt('203.0.113.9'))).toBe(401)
    }
    expect(await statusOf(attempt('203.0.113.9'))).toBe(429)
    // A different address is not caught up in it.
    expect(await statusOf(attempt('198.51.100.4'))).toBe(401)
  })

  it('caps attempts per address even when the email changes every time', async () => {
    const controller = failingController(config())
    const attempt = (email: string) => () =>
      controller.login({ email, password: 'wrong-one' }, request({ ip: '203.0.113.9' }), fakeResponse().res)

    for (let i = 0; i < 30; i += 1) {
      expect(await statusOf(attempt(`guest${i}@example.test`))).toBe(401)
    }
    // A fresh email does not buy a fresh budget on the same address.
    expect(await statusOf(attempt('someone-else@example.test'))).toBe(429)
    // Another address is unaffected.
    const other = () =>
      controller.login(
        { email: 'guest0@example.test', password: 'wrong-one' },
        request({ ip: '198.51.100.4' }),
        fakeResponse().res,
      )
    expect(await statusOf(other)).toBe(401)
  })

  it('forgets the failed attempts once someone signs in', async () => {
    const limiter = new AttemptLimiter()
    const { controller } = await controllerFor(config(), limiter)
    const key = '203.0.113.9|a@example.test'

    // Nine wrong passwords used up most of the window...
    for (let i = 0; i < 9; i += 1) limiter.hit(key, 10, 60_000)
    // ...then the right one clears it, so the next ten tries are allowed again.
    await controller.login({ email: 'a@example.test', password: 'secret1' }, request(), fakeResponse().res)
    expect(() => {
      for (let i = 0; i < 10; i += 1) limiter.hit(key, 10, 60_000)
    }).not.toThrow()
  })
})
