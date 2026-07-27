import { Routes } from '@angular/router';

export const HISTORY_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./history-shell').then((m) => m.HistoryShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      { path: 'login', loadComponent: () => import('./login-history').then((m) => m.LoginHistory) },
      { path: 'executions', loadComponent: () => import('./execution-history').then((m) => m.ExecutionHistory) },
      { path: 'notifications', loadComponent: () => import('./notification-history').then((m) => m.NotificationHistory) },
      { path: 'admin-changes', loadComponent: () => import('./admin-change-history').then((m) => m.AdminChangeHistory) },
    ],
  },
];
