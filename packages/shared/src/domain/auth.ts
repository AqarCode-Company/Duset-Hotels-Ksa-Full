/** Mirrors AuthUser in apps/web/src/features/booking/types.ts. */
export interface AuthUser {
  name: string
  email: string
  phone: string
  /** Epoch milliseconds. */
  memberSince: number
}
