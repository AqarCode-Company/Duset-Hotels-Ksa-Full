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
   * Read only by the parked realtime service (no API endpoint exists yet); it
   * keeps that source compiling until a WebSocket is part of the API.
   */
  wsUrl: '/ws',
};
