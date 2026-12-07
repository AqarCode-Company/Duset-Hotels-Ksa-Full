/** Production environment: the dashboard and the API share one origin. */
export const environment = {
  production: true,
  apiUrl: '/api',
  /**
   * Read only by the parked realtime service (no API endpoint exists yet); it
   * keeps that source compiling until a WebSocket is part of the API.
   */
  wsUrl: '/ws',
};
