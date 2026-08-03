import { Routes } from '@angular/router';
import { authGuard, mustChangePasswordGuard } from './core/auth/auth.guard';
import { permissionGuard } from './core/permissions/permission.guard';
import { permissionsLoadedGuard } from './core/permissions/permissions-loaded.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'change-password',
    loadComponent: () => import('./features/change-password/change-password').then((m) => m.ChangePassword),
    canActivate: [authGuard],
  },
  {
    path: 'activate',
    loadComponent: () => import('./features/activate-account/activate-account').then((m) => m.ActivateAccount),
  },
  {
    path: '',
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    canActivate: [authGuard, mustChangePasswordGuard, permissionsLoadedGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'users',
        loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
        canActivate: [permissionGuard('user.manage')],
      },
      {
        path: 'roles',
        loadChildren: () => import('./features/roles/roles.routes').then((m) => m.ROLES_ROUTES),
        canActivate: [permissionGuard('role.manage')],
      },
      {
        path: 'permissions',
        loadChildren: () => import('./features/permissions/permissions.routes').then((m) => m.PERMISSIONS_ROUTES),
        canActivate: [permissionGuard('permission.manage')],
      },
      {
        path: 'teams',
        loadChildren: () => import('./features/teams/teams.routes').then((m) => m.TEAMS_ROUTES),
        canActivate: [permissionGuard('team.view')],
      },
      {
        path: 'history',
        loadChildren: () => import('./features/history/history.routes').then((m) => m.HISTORY_ROUTES),
        canActivate: [permissionGuard('history.login.view')],
      },
      {
        path: 'global-config',
        loadChildren: () =>
          import('./features/global-config/global-config.routes').then((m) => m.GLOBAL_CONFIG_ROUTES),
        canActivate: [permissionGuard('config.global.update')],
      },
      {
        path: 'countries',
        loadChildren: () => import('./features/countries/countries.routes').then((m) => m.COUNTRIES_ROUTES),
        canActivate: [permissionGuard('country.manage')],
      },
      {
        path: 'api-keys',
        loadChildren: () => import('./features/api-keys/api-keys.routes').then((m) => m.API_KEYS_ROUTES),
        canActivate: [permissionGuard('apikey.manage')],
      },
      {
        path: 'audit-dashboard',
        loadChildren: () =>
          import('./features/audit-dashboard/audit-dashboard.routes').then((m) => m.AUDIT_DASHBOARD_ROUTES),
        canActivate: [permissionGuard('audit.dashboard.view')],
      },
      {
        path: 'forbidden',
        loadComponent: () => import('./features/forbidden/forbidden').then((m) => m.Forbidden),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
