import { Routes } from '@angular/router';

export const AUDIT_DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./audit-dashboard').then((m) => m.AuditDashboard),
  },
];
