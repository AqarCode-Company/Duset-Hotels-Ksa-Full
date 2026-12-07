import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../core/api/auth.service';

/**
 * Everything but the sign-in page needs a session. The remembered account is
 * confirmed with the API once per page load, because the real session is a
 * cookie the page cannot see.
 */
export const sessionGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth
    .ensureVerified()
    .pipe(
      map((valid) =>
        valid ? true : router.createUrlTree(['/sign-in'], { queryParams: { returnUrl: state.url } }),
      ),
    );
};
