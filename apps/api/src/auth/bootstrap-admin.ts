import type { PasswordService } from './password.service.js'

/** The slice of PrismaService the bootstrap needs, so tests can fake it. */
export interface AdminStore {
  user: {
    findUnique(args: { where: { email: string } }): Promise<{ role: 'GUEST' | 'STAFF' } | null>
    create(args: {
      data: { email: string; name: string; phone: string; passwordHash: string; role: 'STAFF' }
    }): Promise<unknown>
  }
}

export type AdminBootstrapResult = 'created' | 'already-exists'

/** Long enough that a guessed or reused password is unlikely; there is no default. */
export const MIN_ADMIN_PASSWORD = 12
/** The API refuses longer passwords at sign-in (LoginDto), so a longer one here would be unusable. */
export const MAX_ADMIN_PASSWORD = 128
const MAX_EMAIL_LENGTH = 254

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export class AdminBootstrapError extends Error {}

/**
 * Creates the first staff account from ADMIN_EMAIL and ADMIN_PASSWORD.
 *
 * - Idempotent: when the staff account already exists nothing changes, and the
 *   stored password is never overwritten by a later run.
 * - It refuses to touch an existing guest account with the same email. Making a
 *   guest staff is a decision for a person, not a side effect of a seed script.
 * - It never prints the password, and there is no default one.
 */
export const bootstrapAdmin = async (
  store: AdminStore,
  passwords: Pick<PasswordService, 'hash'>,
  env: { email?: string; password?: string; name?: string },
): Promise<AdminBootstrapResult> => {
  const email = (env.email ?? '').trim().toLowerCase()
  const password = env.password ?? ''

  if (!email || !password) {
    throw new AdminBootstrapError('ADMIN_EMAIL and ADMIN_PASSWORD must both be set.')
  }
  if (!EMAIL.test(email)) {
    throw new AdminBootstrapError('ADMIN_EMAIL is not a valid email address.')
  }

  const existing = await store.user.findUnique({ where: { email } })
  if (existing) {
    if (existing.role === 'STAFF') return 'already-exists'
    throw new AdminBootstrapError(
      'An account with ADMIN_EMAIL already exists as a guest. Choose another email for the admin account.',
    )
  }

  if (password.length < MIN_ADMIN_PASSWORD) {
    throw new AdminBootstrapError(`ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD} characters.`)
  }
  // Sign-in rejects anything longer, so creating such an account would make it
  // impossible to use, and a later run would not repair it.
  if (password.length > MAX_ADMIN_PASSWORD) {
    throw new AdminBootstrapError(`ADMIN_PASSWORD must be at most ${MAX_ADMIN_PASSWORD} characters.`)
  }
  if (email.length > MAX_EMAIL_LENGTH) {
    throw new AdminBootstrapError('ADMIN_EMAIL is too long.')
  }

  await store.user.create({
    data: {
      email,
      name: (env.name ?? '').trim() || 'Duset Admin',
      phone: '',
      passwordHash: await passwords.hash(password),
      role: 'STAFF',
    },
  })
  return 'created'
}
