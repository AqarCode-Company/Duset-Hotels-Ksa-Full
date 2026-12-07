/**
 * HTTP client for the Duset API.
 *
 * The API origin comes from VITE_API_URL (for example http://localhost:3000).
 * When the variable is not set, requests go to the site's own origin, which is
 * how the deployed setup runs: one host serving the built site and /api.
 *
 * Every failure surfaces as an ApiError so callers can tell "the API answered
 * with an error" (status >= 400) from "the API could not be reached" (status 0).
 */
export class ApiError extends Error {
  /** HTTP status, or 0 when the request never reached the API. */
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const apiBaseUrl = (): string => (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export const apiUrl = (path: string): string =>
  `${apiBaseUrl()}/api${path.startsWith('/') ? path : `/${path}`}`

/** Prefer the API's own error message (Nest returns { message }) over the status text. */
const errorMessage = async (response: Response): Promise<string> => {
  try {
    const body = (await response.json()) as { message?: string | string[] }
    const message = Array.isArray(body.message) ? body.message.join(', ') : body.message
    if (message) return message
  } catch {
    // Not a JSON body; fall through to the status text.
  }
  return response.statusText || `Request failed with status ${response.status}`
}

/**
 * The session is an httpOnly cookie the browser sends by itself, so this code
 * never sees it. What it does hold is the session's CSRF token, which the API
 * returns on sign-in and on /auth/me; it goes back in X-CSRF-Token on every
 * request that changes something. It lives in memory only.
 */
let csrfToken: string | null = null

export const setCsrfToken = (value: string | null): void => {
  csrfToken = value
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST'
  /** JSON body, sent only when present. */
  body?: unknown
  signal?: AbortSignal
}

const CSRF_REFUSED = /csrf/i

/**
 * A fresh page has the session cookie but no CSRF token yet. Ask /auth/me for
 * one; false when there is no session to ask for.
 */
const recoverCsrfToken = async (signal?: AbortSignal): Promise<boolean> => {
  try {
    const response = await fetch(apiUrl('/auth/me'), {
      headers: { Accept: 'application/json' },
      credentials: 'include',
      signal,
    })
    if (!response.ok) return false
    const body = (await response.json()) as { csrfToken?: string }
    if (!body.csrfToken) return false
    csrfToken = body.csrfToken
    return true
  } catch {
    return false
  }
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options

  const send = async (): Promise<Response> => {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken

    // `include` sends the session cookie when VITE_API_URL points at another origin.
    const init: RequestInit = { headers, signal, credentials: 'include' }
    if (method !== 'GET') init.method = method
    if (body !== undefined) init.body = JSON.stringify(body)
    return fetch(apiUrl(path), init)
  }

  let response: Response
  try {
    response = await send()
    if (response.status === 403 && method !== 'GET') {
      const message = await errorMessage(response.clone())
      if (CSRF_REFUSED.test(message) && (await recoverCsrfToken(signal))) response = await send()
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the API', 0)
  }
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status)
  // A 204 (sign-out) has no body to parse.
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const apiGet = <T>(path: string, options: { signal?: AbortSignal } = {}): Promise<T> =>
  apiRequest<T>(path, options)
