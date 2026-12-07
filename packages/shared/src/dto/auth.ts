import type { AuthUser } from '../domain/auth.js'

/**
 * Auth DTOs. The website validates these rules client-side today
 * (apps/web/src/features/auth/useAuth.ts): a syntactically valid email and a
 * password of at least 6 characters.
 */
export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  user: AuthUser
  /** Bearer token. The website keeps the session in localStorage today. */
  token: string
  /** Epoch milliseconds. */
  signedInAt: number
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
  phone?: string
}

export interface RegisterResponse {
  user: AuthUser
  token: string
}

export interface GetMeResponse {
  user: AuthUser
}
