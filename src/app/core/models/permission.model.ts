import { AppRole, PermissionScope } from './enums';

/** Mirrors backend `Permission` entity — contract §4. */
export interface Permission {
  key: string;
  label: string;
  module: string;
}

/** Mirrors backend `RolePermission` entity — contract §4. */
export interface RolePermission {
  role: AppRole;
  permissionKey: string;
  scope: PermissionScope;
}

/**
 * Effective set of permission keys granted to the current user's role,
 * loaded from `GET /auth/me` (`{ ...user, permissions: string[] }`). The
 * backend doesn't return per-key scope on this endpoint — scope (ALL/TEAM)
 * is only meaningful server-side and in the role x permission matrix editor.
 */
export type EffectivePermissions = ReadonlySet<string>;

/** Row shape used by the role x permission matrix editor. */
export interface RolePermissionMatrixCell {
  role: AppRole;
  permissionKey: string;
  granted: boolean;
  scope: PermissionScope;
}
