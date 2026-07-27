import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/permissions/permission.guard';

export const USERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./users-list').then((m) => m.UsersList),
  },
  {
    path: 'new',
    loadComponent: () => import('./users-create').then((m) => m.UsersCreate),
    canActivate: [permissionGuard('user.create')],
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./users-edit').then((m) => m.UsersEdit),
    canActivate: [permissionGuard('user.manage')],
  },
];
