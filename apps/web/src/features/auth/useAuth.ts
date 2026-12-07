import { computed, ref } from 'vue'
import type { AuthUser } from '@duset/shared'
import { ApiError } from '@/services/api/client'
import * as authApi from '@/services/api/auth'

const AUTH_KEY = 'duset-auth'
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const MIN_PASSWORD = 6

/**
 * What the page remembers about the signed-in guest. The session itself is an
 * httpOnly cookie that scripts cannot read, so no secret is stored here: this
 * is only the account's public fields, so the page can show the right header
 * before /auth/me answers. `sessionId` tells one sign-in from the next and is
 * never stored or sent anywhere.
 */
interface AuthState {
  user: AuthUser
  signedInAt: number
  sessionId: string
}

let sessionCounter = 0
const nextSessionId = () => `session-${Date.now()}-${++sessionCounter}`

const readAuth = (): AuthState | null => {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AuthState> & { token?: unknown }
    if (!parsed?.user?.email) return null
    const restored: AuthState = {
      user: parsed.user as AuthUser,
      signedInAt: parsed.signedInAt ?? Date.now(),
      sessionId: nextSessionId(),
    }
    // An entry written before the cookie session still holds the old bearer
    // token. Rewrite it without the token so it stops sitting in storage.
    if ('token' in parsed) window.localStorage.setItem(AUTH_KEY, JSON.stringify(storable(restored)))
    return restored
  } catch {
    return null
  }
}

const storable = (value: AuthState) => ({ user: value.user, signedInAt: value.signedInAt })

const state = ref<AuthState | null>(typeof window !== 'undefined' ? readAuth() : null)

const persist = () => {
  try {
    if (state.value) window.localStorage.setItem(AUTH_KEY, JSON.stringify(storable(state.value)))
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

/**
 * Notified whenever a session ends or is replaced by another account, so caches
 * that belong to one account can drop their data.
 */
const sessionEndHandlers = new Set<() => void>()

export const onSessionEnd = (handler: () => void) => {
  sessionEndHandlers.add(handler)
  return () => {
    sessionEndHandlers.delete(handler)
  }
}

const notifySessionEnd = () => {
  for (const handler of sessionEndHandlers) handler()
}

/**
 * The session cookie is shared by every tab, so another tab can sign in as a
 * different account (or sign out) without this one noticing. Adopt the change
 * as soon as it is stored: the fresh session id makes replies to the old
 * session's requests count as stale, and the caches drop the old account's data.
 */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== AUTH_KEY) return
    const previous = state.value
    const restored = readAuth()
    if (!restored) {
      if (!previous) return
      state.value = null
      notifySessionEnd()
      return
    }
    if (previous && previous.user.email.toLowerCase() === restored.user.email.toLowerCase()) return
    state.value = restored
    notifySessionEnd()
  })
}

export const useAuth = () => {
  const user = computed(() => state.value?.user ?? null)
  /** Identifies this sign-in, so a late reply can tell it belongs to an earlier one. */
  const sessionId = computed(() => state.value?.sessionId ?? null)
  const isAuthenticated = computed(() => state.value !== null)
  const initials = computed(() => (user.value ? initialsFrom(user.value.name) : ''))

  /** Keeps the stored session and tells the caches when the account changes. */
  const applySession = (next: AuthState) => {
    const previous = state.value
    state.value = next
    persist()
    if (previous && previous.user.email.toLowerCase() !== next.user.email.toLowerCase()) {
      notifySessionEnd()
    }
  }

  const signIn = async (email: string, password: string): Promise<AuthResult> => {
    const normalized = email.trim().toLowerCase()
    if (!EMAIL.test(normalized)) return { ok: false, reason: 'invalid-email' }
    if (password.length < MIN_PASSWORD) return { ok: false, reason: 'weak-password' }
    try {
      const response = await authApi.login({ email: normalized, password })
      applySession({ user: response.user, signedInAt: response.signedInAt, sessionId: nextSessionId() })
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
      applySession({ user: response.user, signedInAt: Date.now(), sessionId: nextSessionId() })
      return { ok: true }
    } catch (error) {
      return { ok: false, reason: failureFrom(error) }
    }
  }

  const signOut = () => {
    const hadSession = state.value !== null
    state.value = null
    persist()
    // Ask the API to clear the cookie; the page does not wait for the answer.
    void authApi.logout()
    if (hadSession) notifySessionEnd()
  }

  /** Confirms the session cookie still works and refreshes the account fields. */
  const refreshSession = async () => {
    const current = state.value
    if (!current) return
    try {
      const fresh = await authApi.fetchMe()
      // A sign-out, or a sign-in as another account, during the request wins:
      // writing `current` back would put a session the guest already ended back.
      if (state.value?.sessionId !== current.sessionId) return
      state.value = { ...current, user: fresh }
      persist()
    } catch (error) {
      if (state.value?.sessionId !== current.sessionId) return
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) signOut()
    }
  }

  return {
    user,
    sessionId,
    isAuthenticated,
    initials,
    signIn,
    register,
    signOut,
    refreshSession,
  }
}
