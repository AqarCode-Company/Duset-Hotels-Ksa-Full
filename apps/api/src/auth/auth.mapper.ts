import type { User } from '@prisma/client'
import type { AuthUser } from '@duset/shared'
import type { AuthenticatedUser } from './auth.types.js'

/** The public shape of an account: never the password hash. */
export const toAuthUser = (user: User): AuthUser => ({
  name: user.name,
  email: user.email,
  phone: user.phone,
  memberSince: user.createdAt.getTime(),
  role: user.role === 'STAFF' ? 'staff' : 'guest',
})

/** The public shape of an account the guard already verified. */
export const fromAuthenticatedUser = (user: AuthenticatedUser): AuthUser => ({
  name: user.name,
  email: user.email,
  phone: user.phone,
  memberSince: user.memberSince,
  role: user.role,
})
