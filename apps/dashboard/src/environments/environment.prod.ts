/** Production environment: the dashboard and the API share one origin. */
export const environment = {
  production: true,
  apiUrl: '/api',
  /**
   * Origin that serves the catalog's uploaded photos and amenity icons. The API
   * returns site-relative paths such as /images/uploads/538/photo.webp, and this
   * deployment does not host them: the public site does. Empty means same
   * origin.
   */
  assetBaseUrl: 'https://duset-hotels.vercel.app',
  /**
   * Read only by the parked realtime service (no API endpoint exists yet); it
   * keeps that source compiling until a WebSocket is part of the API.
   */
  wsUrl: '/ws',
};
