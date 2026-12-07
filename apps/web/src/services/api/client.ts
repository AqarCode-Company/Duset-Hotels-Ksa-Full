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

export async function apiGet<T>(path: string, options: { signal?: AbortSignal } = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(apiUrl(path), {
      headers: { Accept: 'application/json' },
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the API', 0)
  }
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status)
  return (await response.json()) as T
}
