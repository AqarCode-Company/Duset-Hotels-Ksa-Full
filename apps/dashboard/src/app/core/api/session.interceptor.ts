import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const isApiCall = (request: HttpRequest<unknown>): boolean => request.url.startsWith('/api');

/** The API's refusal when a state-changing request has no (or a stale) CSRF token. */
const isCsrfRefusal = (error: unknown): boolean => {
  if (!(error instanceof HttpErrorResponse) || error.status !== 403) return false;
  const message = (error.error as { message?: unknown } | null)?.message;
  return typeof message === 'string' && /csrf/i.test(message);
};

/**
 * Makes API calls work with the cookie session.
 *
 * The browser sends the httpOnly session cookie by itself. This interceptor adds
 * what it cannot: the CSRF token on every request that changes something. A page
 * that was just reloaded has the cookie but no token yet, so a CSRF refusal
 * fetches one from /auth/me and retries once. A 401 ends the session and sends
 * the person to the sign-in page.
 */
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const withCsrf = (original: HttpRequest<unknown>): HttpRequest<unknown> => {
    const token = auth.csrfToken;
    return token && isApiCall(original) && !SAFE_METHODS.has(original.method)
      ? original.clone({ setHeaders: { 'X-CSRF-Token': token } })
      : original;
  };

  const endSession = (): void => {
    auth.signOut();
    void router.navigate(['/sign-in'], { queryParams: { returnUrl: router.url } });
  };

  /** A 401 means the session is gone, whoever asked; the retry is included. */
  const handleFailure = (error: unknown): void => {
    // The guard's first /auth/me check decides for itself where to send the person.
    const guardCheck = request.url.endsWith('/auth/me') && !auth.isVerified;
    if (
      error instanceof HttpErrorResponse &&
      error.status === 401 &&
      !request.url.endsWith('/auth/logout') &&
      !guardCheck
    ) {
      endSession();
    }
  };

  return next(withCsrf(request)).pipe(
    catchError((error: unknown) => {
      if (isApiCall(request) && !SAFE_METHODS.has(request.method) && isCsrfRefusal(error)) {
        // The retry can fail too (the session expired in between), so it runs
        // through the same check instead of leaving a dead session on screen.
        return auth.refresh().pipe(
          switchMap(() =>
            next(withCsrf(request)).pipe(
              catchError((retryError: unknown) => {
                handleFailure(retryError);
                return throwError(() => retryError);
              }),
            ),
          ),
        );
      }
      handleFailure(error);
      return throwError(() => error);
    }),
  );
};
