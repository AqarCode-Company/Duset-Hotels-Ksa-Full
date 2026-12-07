/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the Duset API, e.g. http://localhost:3000. Empty means same origin. */
  readonly VITE_API_URL?: string
}
