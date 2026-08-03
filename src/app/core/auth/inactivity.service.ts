import { DestroyRef, Injectable, NgZone, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 min, per contract §6.
const ACTIVITY_EVENTS = ['click', 'keydown', 'mousemove', 'scroll', 'touchstart'] as const;

/**
 * Client-side half of the "30 min inactivity -> session expiry" rule
 * (contract §6). Resets a timer on user activity; once it elapses, logs the
 * user out (which also invalidates the refresh token server-side via
 * AuthService.logout()). Mirrors gnoc-vision-plus's InactivityService.
 */
@Injectable({ providedIn: 'root' })
export class InactivityService {
  private readonly ngZone = inject(NgZone);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private timeoutId: ReturnType<typeof setTimeout> | undefined;
  private started = false;

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    this.ngZone.runOutsideAngular(() => {
      ACTIVITY_EVENTS.forEach((evt) => document.addEventListener(evt, this.resetTimer, { passive: true }));
      this.resetTimer();
    });

    this.destroyRef.onDestroy(() => {
      ACTIVITY_EVENTS.forEach((evt) => document.removeEventListener(evt, this.resetTimer));
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
      }
    });
  }

  private readonly resetTimer = (): void => {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    this.timeoutId = setTimeout(() => this.onTimeout(), INACTIVITY_LIMIT_MS);
  };

  private onTimeout(): void {
    this.ngZone.run(() => {
      this.authService.logout().subscribe({
        next: () => this.router.navigate(['/login'], { queryParams: { sessionExpired: '1' } }),
        error: () => {
          this.authService.clearSession();
          this.router.navigate(['/login'], { queryParams: { sessionExpired: '1' } });
        },
      });
    });
  }
}
