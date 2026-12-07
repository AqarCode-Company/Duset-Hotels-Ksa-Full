/**
 * Account endpoints. The session is an httpOnly cookie the API sets on sign-in
 * and clears on sign-out; this code only keeps the CSRF token (see client.ts).
 */
import type { AuthUser, LoginRequest, LoginResponse, RegisterRequest, RegisterResponse } from '@duset/shared'
import { apiRequest, setCsrfToken } from './client'

export const login = async (input: LoginRequest): Promise<LoginResponse> => {
  const response = await apiRequest<LoginResponse>('/auth/login', { method: 'POST', body: input })
  setCsrfToken(response.csrfToken)
  return response
}

export const register = async (input: RegisterRequest): Promise<RegisterResponse> => {
  const response = await apiRequest<RegisterResponse>('/auth/register', { method: 'POST', body: input })
  setCsrfToken(response.csrfToken)
  return response
}

/** Asks the API to clear the cookie. Best effort: the local session ends either way. */
export const logout = async (): Promise<void> => {
  setCsrfToken(null)
  try {
    await apiRequest<void>('/auth/logout', { method: 'POST' })
  } catch {
    /* offline: the cookie expires on its own */
  }
}

/** Re-reads the signed-in account, so a deleted or expired session stops working here too. */
export const fetchMe = async (): Promise<AuthUser> => {
  const response = await apiRequest<{ user: AuthUser; csrfToken: string }>('/auth/me')
  setCsrfToken(response.csrfToken)
  return response.user
}
