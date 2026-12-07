import { Logger } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import { parseAllowedOrigins } from './cors-origins.js'
import type { SameSite, SessionCookieConfig } from './session-cookie.js'

/** Everything auth needs from the environment, validated once at boot. */
export interface AuthConfig {
  jwtSecret: string
  tokenTtl: string
  /** Emails that become STAFF accounts when they register. */
  staffEmails: string[]
  cookie: SessionCookieConfig
  /** CORS_ORIGIN allowlist; state-changing cookie requests must come from one of these. */
  allowedOrigins: string[]
}

export const AUTH_CONFIG = 'AUTH_CONFIG'

const normalize = (email: string): string => email.trim().toLowerCase()

export const readAuthConfig = (config: ConfigService): AuthConfig => {
  const logger = new Logger('AuthConfig')
  const jwtSecret = (config.get<string>('JWT_SECRET') ?? '').trim()

  // A blank secret would sign tokens anyone can forge, so the API refuses to
  // start rather than run in a state that looks secure and is not.
  if (jwtSecret.length < 32) {
    throw new Error(
      'JWT_SECRET is missing or shorter than 32 characters. Set it in apps/api/.env (see .env.example).',
    )
  }

  const tokenTtl = (config.get<string>('JWT_TTL') ?? '').trim() || '7d'

  const staffEmails = (config.get<string>('STAFF_EMAILS') ?? '')
    .split(',')
    .map(normalize)
    .filter((email) => email.length > 0)

  if (staffEmails.length > 0) {
    logger.log(`Staff allowlist: ${staffEmails.join(', ')}`)
  }

  const production = (config.get<string>('NODE_ENV') ?? '').trim().toLowerCase() === 'production'
  const secureSetting = (config.get<string>('COOKIE_SECURE') ?? '').trim().toLowerCase()
  const secure = secureSetting ? secureSetting === 'true' : production

  const sameSiteSetting = (config.get<string>('COOKIE_SAMESITE') ?? '').trim().toLowerCase() || 'lax'
  if (!['lax', 'strict', 'none'].includes(sameSiteSetting)) {
    throw new Error('COOKIE_SAMESITE must be lax, strict or none.')
  }
  const sameSite = sameSiteSetting as SameSite
  // Browsers drop a SameSite=None cookie that is not Secure.
  if (sameSite === 'none' && !secure) {
    throw new Error('COOKIE_SAMESITE=none needs a Secure cookie: set COOKIE_SECURE=true (or NODE_ENV=production).')
  }

  const domain = (config.get<string>('COOKIE_DOMAIN') ?? '').trim() || null

  const { origins } = parseAllowedOrigins(config.get<string>('CORS_ORIGIN'))

  return {
    jwtSecret,
    tokenTtl,
    staffEmails,
    cookie: { name: 'duset_session', secure, sameSite, domain },
    allowedOrigins: origins,
  }
}
