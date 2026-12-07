/**
 * CORS_ORIGIN is a comma-separated allowlist of origins. A wildcard is dropped:
 * it cannot be combined with credentials, and the session now travels in a
 * cookie. A trailing slash never matches the browser's Origin header, so it is
 * stripped too.
 */
export const parseAllowedOrigins = (value: string | undefined): { origins: string[]; hadWildcard: boolean } => {
  const configured = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0)
  const origins = configured.filter((origin) => origin !== '*').map((origin) => origin.replace(/\/+$/, ''))
  return { origins, hadWildcard: origins.length !== configured.length }
}
