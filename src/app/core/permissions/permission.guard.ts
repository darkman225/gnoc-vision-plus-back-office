import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionService } from './permission.service';

/**
 * Route guard factory: `canActivate: [permissionGuard('user.create')]`
 * (contract §7). Purely a UX affordance — the backend re-checks every
 * permission server-side via `PermissionsGuard` (defence in depth).
 */
export function permissionGuard(requiredPermission: string): CanActivateFn {
  return () => {
    const permissionService = inject(PermissionService);
    const router = inject(Router);

    if (permissionService.hasPermission(requiredPermission)) {
      return true;
    }

    return router.createUrlTree(['/forbidden']);
  };
}
