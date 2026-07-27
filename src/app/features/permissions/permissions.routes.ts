import { Routes } from '@angular/router';

export const PERMISSIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./permissions-matrix').then((m) => m.PermissionsMatrix),
  },
];
