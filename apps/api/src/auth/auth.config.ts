import { Logger } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'

/** Everything auth needs from the environment, validated once at boot. */
export interface AuthConfig {
  jwtSecret: string
  tokenTtl: string
  /** Emails that become STAFF accounts when they register. */
  staffEmails: string[]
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

  return { jwtSecret, tokenTtl, staffEmails }
}
