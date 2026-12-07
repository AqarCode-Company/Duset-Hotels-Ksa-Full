import { ApplicationConfig, ErrorHandler, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';

import { routes } from './app.routes';
import { GlobalErrorHandler } from './core/error-handler';
import { sessionInterceptor } from './core/api/session.interceptor';

/**
 * No mock HTTP layer: every request goes to the API as it is. The session
 * interceptor attaches the bearer token and clears it when the API rejects it.
 * The parked NgRx stores and the scaffold's request interceptors stay as source
 * in `store/` and `interceptors/` for the endpoints that do not exist yet.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimations(),
    providePrimeNG(),
    provideHttpClient(withInterceptors([sessionInterceptor])),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ],
};
