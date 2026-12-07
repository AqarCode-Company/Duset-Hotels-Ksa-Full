import type { ConfigService } from '@nestjs/config'
import { describe, expect, it } from 'vitest'
import { readAuthConfig } from './auth.config.js'
import { parseAllowedOrigins } from './cors-origins.js'

const configOf = (values: Record<string, string>): ConfigService =>
  ({ get: (key: string) => values[key] }) as unknown as ConfigService

const base = { JWT_SECRET: 'x'.repeat(40) }

describe('session cookie settings', () => {
  it('defaults to a host-only, SameSite=Lax cookie that is not Secure outside production', () => {
    expect(readAuthConfig(configOf(base)).cookie).toEqual({
      name: 'duset_session',
      secure: false,
      sameSite: 'lax',
      domain: null,
    })
  })

  it('is Secure by default in production', () => {
    expect(readAuthConfig(configOf({ ...base, NODE_ENV: 'production' })).cookie.secure).toBe(true)
  })

  it('reads the domain and SameSite from the environment', () => {
    const { cookie } = readAuthConfig(
      configOf({ ...base, NODE_ENV: 'production', COOKIE_DOMAIN: ' .example.com ', COOKIE_SAMESITE: 'NONE' }),
    )
    expect(cookie).toMatchObject({ domain: '.example.com', sameSite: 'none', secure: true })
  })

  it('refuses SameSite=None without Secure, and an unknown SameSite', () => {
    expect(() => readAuthConfig(configOf({ ...base, COOKIE_SAMESITE: 'none' }))).toThrow(/Secure/)
    expect(() => readAuthConfig(configOf({ ...base, COOKIE_SAMESITE: 'sometimes' }))).toThrow(/lax, strict or none/)
  })

  it('uses the CORS_ORIGIN allowlist as the allowed origins', () => {
    const { allowedOrigins } = readAuthConfig(configOf({ ...base, CORS_ORIGIN: 'https://a.test/, *, https://b.test' }))
    expect(allowedOrigins).toEqual(['https://a.test', 'https://b.test'])
  })
})

describe('parseAllowedOrigins', () => {
  it('drops the wildcard and says it did', () => {
    expect(parseAllowedOrigins('*')).toEqual({ origins: [], hadWildcard: true })
    expect(parseAllowedOrigins(undefined)).toEqual({ origins: [], hadWildcard: false })
  })
})
