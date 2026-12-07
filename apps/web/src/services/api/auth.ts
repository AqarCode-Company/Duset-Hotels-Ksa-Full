/**
 * Account endpoints. The website keeps the bearer token in localStorage today
 * (see features/auth/useAuth.ts); every other account route sends it back.
 */
import type { AuthUser, LoginRequest, LoginResponse, RegisterRequest, RegisterResponse } from '@duset/shared'
import { apiRequest } from './client'

export const login = (input: LoginRequest): Promise<LoginResponse> =>
  apiRequest<LoginResponse>('/auth/login', { method: 'POST', body: input })

export const register = (input: RegisterRequest): Promise<RegisterResponse> =>
  apiRequest<RegisterResponse>('/auth/register', { method: 'POST', body: input })

/** Re-reads the signed-in account, so a deleted account stops working here too. */
export const fetchMe = async (token: string): Promise<AuthUser> =>
  (await apiRequest<{ user: AuthUser }>('/auth/me', { token })).user
