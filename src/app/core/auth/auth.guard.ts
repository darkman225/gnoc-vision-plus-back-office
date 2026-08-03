import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Blocks unauthenticated access; unauthenticated users are sent to /login
 * with a returnUrl.
 *
 * The access token lives in memory only (see AuthService) and is lost on
 * every hard reload, while the cached identity in localStorage survives —
 * so a synchronous `isAuthenticated()` check alone treats a genuinely-still-
 * valid session (backed by the httpOnly refresh cookie) as logged out right
 * after a reload, and does so *before* any HTTP request exists for the auth
 * interceptor's refresh-on-401 logic to act on. This guard closes that gap
 * itself: if there's a cached user but no in-memory token, it attempts one
 * silent refresh before deciding, instead of bouncing a still-valid session
 * to /login. Mirrors gnoc-vision-plus's authGuard.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }

  if (!auth.currentUser()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  return auth.refresh().pipe(
    map(() => true),
    catchError(() => {
      auth.clearSession();
      return of(router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } }));
    }),
  );
};

/**
 * Forces a user whose `mustChangePassword` flag is true to the
 * change-password screen, blocking everything else (cahier des charges
 * §4.2, contract §6). Must be placed on every route EXCEPT
 * /login and /change-password themselves.
 */
export const mustChangePasswordGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.mustChangePassword()) {
    return router.createUrlTree(['/change-password']);
  }

  return true;
};
