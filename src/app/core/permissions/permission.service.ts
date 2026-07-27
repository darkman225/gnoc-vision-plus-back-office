import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EffectivePermissions } from '../models';

/** Shape of `GET /auth/me` — the authenticated user plus their effective
 * permission-key set (see AuthController#me on the backend). Only the
 * `permissions` field is used here; the rest of the identity already lives
 * in AuthService.currentUser. */
interface MeResponse {
  permissions: string[];
}

/**
 * Loads the effective permission-key set for the current user from
 * `GET /auth/me` and exposes synchronous permission checks used by the
 * `*appHasPermission` directive, `permissionGuard`, and the dynamic sidenav
 * menu.
 */
@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly http = inject(HttpClient);

  private readonly permissionsSignal = signal<EffectivePermissions>(new Set());
  readonly permissions = this.permissionsSignal.asReadonly();
  readonly permissionKeys = computed(() => Array.from(this.permissionsSignal()));

  /** True once a load has completed at least once this session — lets
   * `ensureLoaded()` tell "not loaded yet" apart from "loaded, zero grants". */
  private loaded = false;

  /** Fetches the permission set granted to the current user's role. */
  loadEffectivePermissions(): Observable<EffectivePermissions> {
    return this.http.get<MeResponse>(`${environment.apiBaseUrl}/auth/me`).pipe(
      map((me) => new Set(me.permissions)),
      tap((permissions) => {
        this.permissionsSignal.set(permissions);
        this.loaded = true;
      }),
    );
  }

  /**
   * Loads permissions if they haven't been loaded yet this session. A plain
   * page reload restores the authenticated user from localStorage but the
   * in-memory permission signal resets to empty — without this, every
   * `permissionGuard`-protected route would bounce a still-valid session to
   * /forbidden until the user logged out and back in. Used as a route guard
   * so navigation waits for a real answer instead of racing an empty signal.
   */
  ensureLoaded(): Observable<boolean> {
    if (this.loaded) {
      return of(true);
    }
    return this.loadEffectivePermissions().pipe(
      map(() => true),
      // Fail closed: if this errors, permissions stay empty and every
      // hasPermission() check below correctly denies rather than hanging
      // navigation forever.
      catchError(() => of(true)),
    );
  }

  clear(): void {
    this.permissionsSignal.set(new Set());
    this.loaded = false;
  }

  hasPermission(key: string): boolean {
    return this.permissionsSignal().has(key);
  }
}
