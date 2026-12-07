import { JwtService } from '@nestjs/jwt'
import type { Response } from 'express'
import { describe, expect, it } from 'vitest'
import type { AuthConfig } from './auth.config.js'
import { AuthController } from './auth.controller.js'
import type { AuthService } from './auth.service.js'
import { csrfMatches } from './session-cookie.js'

const secret = 'test-secret-that-is-long-enough-1234567890'
const jwt = new JwtService({ secret, signOptions: { expiresIn: '1h' } })

const config = (over: Partial<AuthConfig['cookie']> = {}): AuthConfig => ({
  jwtSecret: secret,
  tokenTtl: '1h',
  staffEmails: [],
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

const controllerFor = async (cfg: AuthConfig) => {
  const token = await jwt.signAsync({ sub: 'user-1' })
  const service = {
    login: async () => ({ user, token, signedInAt: 5 }),
    register: async () => ({ user, token, signedInAt: 5 }),
  } as unknown as AuthService
  return { controller: new AuthController(service, jwt, cfg), token }
}

describe('AuthController (session cookie)', () => {
  it('login sets an httpOnly cookie and keeps the token out of the body', async () => {
    const { controller, token } = await controllerFor(config())
    const { res, calls } = fakeResponse()

    const body = await controller.login({ email: 'a@example.test', password: 'secret1' }, res)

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

    const body = await controller.register({ name: 'A', email: 'a@example.test', password: 'secret1' }, res)

    expect(body).not.toHaveProperty('token')
    expect(calls.set).toHaveLength(1)
    expect(csrfMatches(secret, token, body.csrfToken)).toBe(true)
  })

  it('logout clears the cookie with the attributes it was set with', async () => {
    const { controller } = await controllerFor(config({ sameSite: 'none', domain: '.example.com' }))
    const { res, calls } = fakeResponse()

    controller.logout(res)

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
})
