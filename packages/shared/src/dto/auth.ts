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
  /**
   * Send this back in the `X-CSRF-Token` header on every state-changing request.
   * The session itself is an httpOnly cookie the browser apps cannot read.
   */
  csrfToken: string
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
  csrfToken: string
}

export interface GetMeResponse {
  user: AuthUser
  /** A fresh CSRF token for the current session (for example after a page reload). */
  csrfToken: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

/** Changing the password ends every older session and starts a new one. */
export interface ChangePasswordResponse {
  user: AuthUser
  csrfToken: string
}

export interface ChangeEmailRequest {
  currentPassword: string
  newEmail: string
}

export interface ChangeEmailResponse {
  user: AuthUser
}
