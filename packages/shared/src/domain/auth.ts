/** Mirrors AuthUser in apps/web/src/features/booking/types.ts. */
export interface AuthUser {
  name: string
  email: string
  phone: string
  /** Epoch milliseconds. */
  memberSince: number
  /**
   * What the account may do. The website ignores it today; the dashboard needs
   * it to know whether an account can see every reservation. Optional so an
   * older client that builds an AuthUser itself still type-checks.
   */
  role?: 'guest' | 'staff'
}
