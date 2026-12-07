import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { beforeEach, describe, expect, it } from 'vitest'
import type { AuthConfig } from './auth.config.js'
import type { AuthService } from './auth.service.js'
import { JwtAuthGuard, type RequestWithSession } from './jwt-auth.guard.js'
import { csrfTokenFor } from './session-cookie.js'

const secret = 'test-secret-that-is-long-enough-1234567890'

const config = (allowedOrigins: string[] = []): AuthConfig => ({
  jwtSecret: secret,
  tokenTtl: '1h',
  staffEmails: [],
  cookie: { name: 'duset_session', secure: false, sameSite: 'lax', domain: null },
  allowedOrigins,
})

const user = { id: 'user-1', name: 'A', email: 'a@example.test', phone: '', memberSince: 1, role: 'guest' as const }
const auth = { findAuthenticatedUser: async () => user } as unknown as AuthService

const contextFor = (request: Partial<RequestWithSession>): ExecutionContext =>
  ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext

describe('JwtAuthGuard (session cookie)', () => {
  let jwt: JwtService
  let token: string

  beforeEach(async () => {
    jwt = new JwtService({ secret, signOptions: { expiresIn: '1h' } })
    token = await jwt.signAsync({ sub: 'user-1' })
  })

  const request = (over: Partial<RequestWithSession> & { headers?: Record<string, string> }) =>
    ({ method: 'GET', headers: {}, ...over }) as RequestWithSession

  it('signs in a read with the cookie alone', async () => {
    const req = request({ headers: { cookie: `duset_session=${token}` } })
    await expect(new JwtAuthGuard(jwt, auth, config()).canActivate(contextFor(req))).resolves.toBe(true)
    expect(req.user?.id).toBe('user-1')
    expect(req.sessionToken).toBe(token)
  })

  it('ignores an Authorization header: the session is the cookie', async () => {
    const req = request({ headers: { authorization: `Bearer ${token}` } })
    await expect(new JwtAuthGuard(jwt, auth, config()).canActivate(contextFor(req))).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })

  it('refuses a missing, expired or forged cookie', async () => {
    const guard = new JwtAuthGuard(jwt, auth, config())
    for (const cookie of [undefined, 'duset_session=not-a-jwt', `duset_session=${token}x`]) {
      const req = request({ headers: cookie ? { cookie } : {} })
      await expect(guard.canActivate(contextFor(req))).rejects.toBeInstanceOf(UnauthorizedException)
    }
  })

  it('refuses a state-changing request without the CSRF token', async () => {
    const req = request({ method: 'POST', headers: { cookie: `duset_session=${token}` } })
    await expect(new JwtAuthGuard(jwt, auth, config()).canActivate(contextFor(req))).rejects.toBeInstanceOf(
      ForbiddenException,
    )
  })

  it('refuses a CSRF token that belongs to another session', async () => {
    const other = await jwt.signAsync({ sub: 'user-2' })
    const req = request({
      method: 'POST',
      headers: { cookie: `duset_session=${token}`, 'x-csrf-token': csrfTokenFor(secret, other) },
    })
    await expect(new JwtAuthGuard(jwt, auth, config()).canActivate(contextFor(req))).rejects.toBeInstanceOf(
      ForbiddenException,
    )
  })

  it('accepts a state-changing request with its own CSRF token', async () => {
    const req = request({
      method: 'POST',
      headers: { cookie: `duset_session=${token}`, 'x-csrf-token': csrfTokenFor(secret, token) },
    })
    await expect(new JwtAuthGuard(jwt, auth, config()).canActivate(contextFor(req))).resolves.toBe(true)
  })

  it('refuses a state-changing request from an origin outside the allowlist, even with a valid token', async () => {
    const headers = {
      cookie: `duset_session=${token}`,
      'x-csrf-token': csrfTokenFor(secret, token),
      origin: 'https://evil.example',
    }
    const guard = new JwtAuthGuard(jwt, auth, config(['https://dusethotels.com']))
    await expect(guard.canActivate(contextFor(request({ method: 'POST', headers })))).rejects.toBeInstanceOf(
      ForbiddenException,
    )
    await expect(
      guard.canActivate(contextFor(request({ method: 'POST', headers: { ...headers, origin: 'https://dusethotels.com' } }))),
    ).resolves.toBe(true)
  })
})
