import { describe, expect, it } from 'vitest'
import { cookieOptions, csrfMatches, csrfTokenFor, isStateChanging, readCookie } from './session-cookie.js'

describe('readCookie', () => {
  it('finds one cookie among several', () => {
    expect(readCookie('a=1; duset_session=abc.def.ghi; b=2', 'duset_session')).toBe('abc.def.ghi')
  })

  it('returns null when the cookie or the header is missing', () => {
    expect(readCookie(undefined, 'duset_session')).toBeNull()
    expect(readCookie('other=1', 'duset_session')).toBeNull()
  })

  it('does not match a cookie whose name only ends the same way', () => {
    expect(readCookie('x_duset_session=nope', 'duset_session')).toBeNull()
  })

  it('keeps a value that is not valid percent-encoding', () => {
    expect(readCookie('duset_session=%E0%A4%A', 'duset_session')).toBe('%E0%A4%A')
  })
})

describe('csrf token', () => {
  const secret = 'test-secret-that-is-long-enough-1234567890'

  it('is bound to the session token', () => {
    const token = csrfTokenFor(secret, 'session-one')
    expect(csrfMatches(secret, 'session-one', token)).toBe(true)
    expect(csrfMatches(secret, 'session-two', token)).toBe(false)
  })

  it('is bound to the secret', () => {
    expect(csrfMatches('another-secret-that-is-long-enough-123456', 's', csrfTokenFor(secret, 's'))).toBe(false)
  })

  it('refuses a missing or wrong value', () => {
    expect(csrfMatches(secret, 's', undefined)).toBe(false)
    expect(csrfMatches(secret, 's', '')).toBe(false)
    expect(csrfMatches(secret, 's', 'short')).toBe(false)
  })
})

describe('isStateChanging', () => {
  it('treats reads as safe and everything else as state changing', () => {
    for (const method of ['GET', 'head', 'OPTIONS']) expect(isStateChanging(method)).toBe(false)
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) expect(isStateChanging(method)).toBe(true)
  })
})

describe('cookieOptions', () => {
  it('is httpOnly, scoped to /api and carries the configured attributes', () => {
    expect(
      cookieOptions({ name: 'duset_session', secure: true, sameSite: 'none', domain: '.example.com' }, 1000),
    ).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/api',
      domain: '.example.com',
      maxAge: 1000,
    })
  })

  it('is host-only when no domain is set', () => {
    expect(cookieOptions({ name: 'duset_session', secure: false, sameSite: 'lax', domain: null })).not.toHaveProperty(
      'domain',
    )
  })
})
