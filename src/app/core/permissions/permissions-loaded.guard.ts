import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { PermissionService } from './permission.service';

/**
 * Ensures the effective permission set is loaded before any child route's
 * own `permissionGuard` evaluates. Placed on the Shell's parent route so it
 * runs once per navigation into the authenticated area and is awaited by
 * the router (it returns an Observable), instead of every feature route
 * racing PermissionService's signal before the first load completes.
 */
export const permissionsLoadedGuard: CanActivateFn = () => {
  const permissionService = inject(PermissionService);
  return permissionService.ensureLoaded();
};
