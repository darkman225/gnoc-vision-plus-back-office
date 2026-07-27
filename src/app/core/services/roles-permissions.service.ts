import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AppRole, Permission, PermissionScope, RolePermission } from '../models';

/** Raw row shape returned by `GET /roles/permissions/matrix` — the backend
 * includes the full `Permission` relation on each grant; this service
 * narrows it down to the `RolePermission` shape the matrix editor needs. */
interface RolePermissionMatrixRow {
  role: AppRole;
  permissionKey: string;
  scope: PermissionScope;
  permission: Permission;
}

/**
 * Talks to `/roles` and `/permissions` (contract §3 & §5). The role x
 * permission association is administered through `RolesController`:
 * `GET /roles/permissions/matrix` (full matrix), `POST /roles/:role/permissions`
 * (grant/update scope — upsert), `DELETE /roles/:role/permissions/:key` (revoke).
 */
@Injectable({ providedIn: 'root' })
export class RolesPermissionsService {
  private readonly http = inject(HttpClient);
  private readonly rolesUrl = `${environment.apiBaseUrl}/roles`;
  private readonly permissionsUrl = `${environment.apiBaseUrl}/permissions`;

  listRoles(): Observable<AppRole[]> {
    return this.http.get<AppRole[]>(this.rolesUrl);
  }

  listPermissions(): Observable<Permission[]> {
    return this.http.get<Permission[]>(this.permissionsUrl);
  }

  listRolePermissions(): Observable<RolePermission[]> {
    return this.http.get<RolePermissionMatrixRow[]>(`${this.rolesUrl}/permissions/matrix`).pipe(
      map((rows) => rows.map((row) => ({ role: row.role, permissionKey: row.permissionKey, scope: row.scope }))),
    );
  }

  /** Grants a permission to a role, or updates its scope if already granted
   * (the backend upserts on the unique [role, permissionKey] pair). */
  grantPermission(role: AppRole, permissionKey: string, scope: PermissionScope): Observable<RolePermission> {
    return this.http.post<RolePermission>(`${this.rolesUrl}/${role}/permissions`, { permissionKey, scope });
  }

  revokePermission(role: AppRole, permissionKey: string): Observable<void> {
    return this.http.delete<void>(`${this.rolesUrl}/${role}/permissions/${permissionKey}`);
  }
}
