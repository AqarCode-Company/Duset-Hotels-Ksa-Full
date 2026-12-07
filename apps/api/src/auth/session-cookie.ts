import { ForbiddenException } from '@nestjs/common'
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { CookieOptions } from 'express'

export type SameSite = 'lax' | 'strict' | 'none'

export interface SessionCookieConfig {
  name: string
  /** Sent over HTTPS only. On by default in production. */
  secure: boolean
  sameSite: SameSite
  /** Optional: share the cookie across subdomains (".example.com"). Host-only when empty. */
  domain: string | null
}

/** The session lives under /api only, so the cookie is not sent with page requests. */
export const SESSION_COOKIE_PATH = '/api'

/** Header the browser apps echo back on state-changing requests. */
export const CSRF_HEADER = 'x-csrf-token'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export const isStateChanging = (method: string): boolean => !SAFE_METHODS.has(method.toUpperCase())

/** Reads one cookie from a raw Cookie header without a parsing dependency. */
export const readCookie = (header: string | undefined, name: string): string | null => {
  if (!header) return null
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    if (part.slice(0, index).trim() !== name) continue
    const raw = part.slice(index + 1).trim()
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }
  return null
}

const hostOf = (value: string): string => {
  try {
    return new URL(value).host.toLowerCase()
  } catch {
    return ''
  }
}

/** The host(s) this request arrived on, as a proxy forwarded them and as the browser addressed them. */
export const requestHosts = (headers: Record<string, string | string[] | undefined>): string[] => {
  const hosts: string[] = []
  for (const name of ['x-forwarded-host', 'host']) {
    const raw = headers[name]
    for (const value of Array.isArray(raw) ? raw : raw ? [raw] : []) {
      for (const part of value.split(',')) {
        const host = part.trim().toLowerCase()
        if (host) hosts.push(host)
      }
    }
  }
  return hosts
}

/**
 * The Origin check the guard and every route that sets or clears a session run.
 *
 * A request that names an Origin must come from the allowlist. When no
 * allowlist is configured - the documented same-origin deployment - it must at
 * least come from the host the request was addressed to. That fallback is what
 * makes the check do something by default: a page on another site cannot submit
 * a form that plants or clears a session, because SameSite limits when a cookie
 * is sent, not when one is set or deleted.
 */
export const assertAllowedOrigin = (
  origin: string | undefined,
  allowedOrigins: string[],
  hosts: string[] = [],
): void => {
  if (!origin) return
  if (allowedOrigins.length > 0) {
    if (!allowedOrigins.includes(origin)) {
      throw new ForbiddenException('This origin is not allowed to sign in here')
    }
    return
  }
  const originHost = hostOf(origin)
  if (originHost && hosts.includes(originHost)) return
  throw new ForbiddenException('This origin is not allowed to sign in here')
}

export const cookieOptions = (config: SessionCookieConfig, maxAgeMs?: number): CookieOptions => ({
  httpOnly: true,
  secure: config.secure,
  sameSite: config.sameSite,
  path: SESSION_COOKIE_PATH,
  ...(config.domain ? { domain: config.domain } : {}),
  ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {}),
})

/**
 * The CSRF token is an HMAC of the session token. The browser cannot read the
 * httpOnly cookie, so the API hands the token back in the response body
 * (login, register, /auth/me) and the app sends it in `X-CSRF-Token`. A page on
 * another site can neither read that body nor guess the value.
 */
export const csrfTokenFor = (secret: string, sessionToken: string): string =>
  createHmac('sha256', secret).update(`csrf:${sessionToken}`).digest('base64url')

export const csrfMatches = (secret: string, sessionToken: string, presented: string | undefined): boolean => {
  if (!presented) return false
  const expected = Buffer.from(csrfTokenFor(secret, sessionToken))
  const actual = Buffer.from(presented)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
