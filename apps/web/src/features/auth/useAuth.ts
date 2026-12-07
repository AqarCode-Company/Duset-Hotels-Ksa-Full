import { computed, ref } from 'vue'
import type { AuthUser } from '@duset/shared'
import { ApiError } from '@/services/api/client'
import * as authApi from '@/services/api/auth'

const AUTH_KEY = 'duset-auth'
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const MIN_PASSWORD = 6

interface AuthState {
  user: AuthUser
  token: string
  signedInAt: number
}

const readAuth = (): AuthState | null => {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AuthState>
    if (!parsed?.user?.email || !parsed.token) return null
    return { user: parsed.user as AuthUser, token: parsed.token, signedInAt: parsed.signedInAt ?? Date.now() }
  } catch {
    return null
  }
}

const state = ref<AuthState | null>(typeof window !== 'undefined' ? readAuth() : null)

const persist = () => {
  try {
    if (state.value) window.localStorage.setItem(AUTH_KEY, JSON.stringify(state.value))
    else window.localStorage.removeItem(AUTH_KEY)
  } catch {
    /* storage blocked */
  }
}

const initialsFrom = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

/** Why a sign-in or sign-up was refused, mapped from the API's answer. */
export type AuthFailure =
  | 'invalid-email'
  | 'weak-password'
  | 'missing-name'
  | 'invalid-credentials'
  | 'email-taken'
  | 'network'
  | 'unknown'

export type AuthResult = { ok: true } | { ok: false; reason: AuthFailure }

const failureFrom = (error: unknown): AuthFailure => {
  if (error instanceof ApiError) {
    if (error.status === 0) return 'network'
    if (error.status === 401) return 'invalid-credentials'
    if (error.status === 409) return 'email-taken'
  }
  return 'unknown'
}

export const useAuth = () => {
  const user = computed(() => state.value?.user ?? null)
  const token = computed(() => state.value?.token ?? null)
  const isAuthenticated = computed(() => state.value !== null)
  const initials = computed(() => (user.value ? initialsFrom(user.value.name) : ''))

  const signIn = async (email: string, password: string): Promise<AuthResult> => {
    const normalized = email.trim().toLowerCase()
    if (!EMAIL.test(normalized)) return { ok: false, reason: 'invalid-email' }
    if (password.length < MIN_PASSWORD) return { ok: false, reason: 'weak-password' }
    try {
      const response = await authApi.login({ email: normalized, password })
      state.value = { user: response.user, token: response.token, signedInAt: response.signedInAt }
      persist()
      return { ok: true }
    } catch (error) {
      return { ok: false, reason: failureFrom(error) }
    }
  }

  const register = async (
    name: string,
    email: string,
    password: string,
    phone = '',
  ): Promise<AuthResult> => {
    const trimmedName = name.trim()
    const normalized = email.trim().toLowerCase()
    if (!trimmedName) return { ok: false, reason: 'missing-name' }
    if (!EMAIL.test(normalized)) return { ok: false, reason: 'invalid-email' }
    if (password.length < MIN_PASSWORD) return { ok: false, reason: 'weak-password' }
    try {
      const response = await authApi.register({
        name: trimmedName,
        email: normalized,
        password,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      })
      state.value = { user: response.user, token: response.token, signedInAt: Date.now() }
      persist()
      return { ok: true }
    } catch (error) {
      return { ok: false, reason: failureFrom(error) }
    }
  }

  const signOut = () => {
    state.value = null
    persist()
  }

  /** Confirms the stored token still works and refreshes the account fields. */
  const refreshSession = async () => {
    const current = state.value
    if (!current) return
    try {
      const fresh = await authApi.fetchMe(current.token)
      state.value = { ...current, user: fresh }
      persist()
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) signOut()
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    initials,
    signIn,
    register,
    signOut,
    refreshSession,
  }
}
