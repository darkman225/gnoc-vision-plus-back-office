import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthTokens, ChangePasswordRequest, LoginRequest, LoginResponse, RefreshResponse, User } from '../models';
import { PermissionService } from '../permissions/permission.service';

const USER_KEY = 'gvp_current_user';

/**
 * Holds the authenticated session and talks to the `/auth/*` endpoints
 * documented in contract §5. Access token: 15 min JWT, held in memory only
 * (never persisted — lost on a hard reload by design). Refresh token:
 * rotated, invalidated server-side on logout, and never touches page
 * JavaScript at all — the backend sets/reads it as an httpOnly cookie
 * (`refresh_token`, scoped to /api/v1/auth), so it can't be exfiltrated via
 * an XSS reading localStorage. `withCredentials: true` (set in
 * auth.interceptor.ts on every request) is what makes the browser actually
 * send/accept that cookie.
 *
 * Only `currentUser` (identity, not a credential) is cached in localStorage,
 * purely so the UI has something to render immediately on reload; if the
 * cached session turns out to be stale (cookie expired/revoked), the first
 * API call 401s and the interceptor's refresh-then-retry logic clears it.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly permissionService = inject(PermissionService);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  private accessToken: string | null = null;

  private readonly currentUserSignal = signal<User | null>(this.readStoredUser());
  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null);
  readonly mustChangePassword = computed(() => this.currentUserSignal()?.mustChangePassword ?? false);

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, request).pipe(
      tap((response) => this.setSession(response)),
    );
  }

  refresh(): Observable<RefreshResponse> {
    // No body needed: the browser sends the httpOnly refresh_token cookie
    // automatically (withCredentials, same-site backend).
    return this.http.post<RefreshResponse>(`${this.baseUrl}/refresh`, {}).pipe(
      tap((tokens) => this.setTokens(tokens)),
    );
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/change-password`, request).pipe(
      tap(() => {
        const user = this.currentUserSignal();
        if (user) {
          this.setUser({ ...user, mustChangePassword: false });
        }
      }),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/logout`, {}).pipe(
      tap(() => this.clearSession()),
    );
  }

  /** Clears local session state without calling the backend (e.g. on 401 refresh failure). */
  clearSession(): void {
    this.accessToken = null;
    localStorage.removeItem(USER_KEY);
    this.currentUserSignal.set(null);
    this.permissionService.clear();
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  private setSession(response: LoginResponse): void {
    this.setTokens(response);
    this.setUser(response.user);
  }

  private setTokens(tokens: AuthTokens): void {
    this.accessToken = tokens.accessToken;
  }

  private setUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUserSignal.set(user);
  }

  private readStoredUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }
}
