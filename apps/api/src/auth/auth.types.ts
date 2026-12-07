import type { AuthUser } from '@duset/shared'

/** The signed-in account a request carries once the guard has verified it. */
export interface AuthenticatedUser extends AuthUser {
  id: string
  role: 'guest' | 'staff'
}
