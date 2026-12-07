/**
 * Development environment.
 *
 * `apiUrl` is relative on purpose: `ng serve` proxies /api to the Nest API on
 * http://localhost:3000 (see proxy.conf.json), and a deployed build is served
 * from the same origin as the API.
 */
export const environment = {
  production: false,
  apiUrl: '/api',
  /**
   * Origin that serves the catalog's uploaded photos and amenity icons. The API
   * returns site-relative paths such as /images/uploads/538/photo.webp, which
   * only exist on the public site; `ng serve` does not host them, so development
   * points at the deployed public site. Empty means same origin.
   */
  assetBaseUrl: 'https://duset-hotels.vercel.app',
  /**
   * Read only by the parked realtime service (no API endpoint exists yet); it
   * keeps that source compiling until a WebSocket is part of the API.
   */
  wsUrl: '/ws',
};
