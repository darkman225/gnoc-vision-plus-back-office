import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, catchError, switchMap, take, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const AUTH_FREE_PATHS = ['/auth/login', '/auth/refresh'];

function isAuthFreePath(url: string): boolean {
  return AUTH_FREE_PATHS.some((path) => url.includes(path));
}

// Module-scoped (not per-call) so concurrent 401s across different requests
// share the same in-flight refresh instead of each firing its own. The
// backend rotates refresh tokens on use — a second concurrent refresh call
// would be rejected as "already used", forcing a hard logout even though
// the session was actually fine. `refreshComplete$` emits the new access
// token to every request that was waiting, or `null` if the refresh failed.
let isRefreshing = false;
const refreshComplete$ = new Subject<string | null>();

/**
 * Attaches the JWT bearer token to every outgoing request, marks every
 * request `withCredentials` (required for the browser to send/accept the
 * httpOnly `refresh_token` cookie — see AuthService), and attempts a
 * single, de-duplicated silent refresh on 401 before giving up and forcing
 * logout (contract §7).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const accessToken = auth.getAccessToken();
  const authorizedReq = req.clone({
    withCredentials: true,
    ...(accessToken && !isAuthFreePath(req.url)
      ? { setHeaders: { Authorization: `Bearer ${accessToken}` } }
      : {}),
  });

  return next(authorizedReq).pipe(
    catchError((error: unknown) => {
      // The refresh token itself is an httpOnly cookie invisible to this
      // code, so there's no client-side way to know in advance whether one
      // exists — always attempt a refresh on 401 and let the backend be
      // the judge; a missing/expired cookie just makes that call fail too,
      // falling through to the same clearSession()+redirect below.
      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthFreePath(req.url)) {
        if (!isRefreshing) {
          isRefreshing = true;

          return auth.refresh().pipe(
            switchMap((tokens) => {
              isRefreshing = false;
              refreshComplete$.next(tokens.accessToken);
              const retriedReq = req.clone({
                withCredentials: true,
                setHeaders: { Authorization: `Bearer ${tokens.accessToken}` },
              });
              return next(retriedReq);
            }),
            catchError((refreshError: unknown) => {
              isRefreshing = false;
              refreshComplete$.next(null);
              auth.clearSession();
              // Same treatment as InactivityService's timeout redirect: say
              // why (sessionExpired banner) and remember where the user was
              // (returnUrl), instead of silently dropping them at /login.
              router.navigate(['/login'], {
                queryParams: { sessionExpired: '1', returnUrl: router.url },
              });
              return throwError(() => refreshError);
            }),
          );
        }

        // A refresh is already in flight: wait for its outcome instead of
        // starting a second one.
        return refreshComplete$.pipe(
          take(1),
          switchMap((token) => {
            if (!token) {
              return throwError(() => error);
            }
            const retriedReq = req.clone({
              withCredentials: true,
              setHeaders: { Authorization: `Bearer ${token}` },
            });
            return next(retriedReq);
          }),
        );
      }

      return throwError(() => error);
    }),
  );
};
