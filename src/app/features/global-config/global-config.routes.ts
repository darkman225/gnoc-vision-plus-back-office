import { Routes } from '@angular/router';

export const GLOBAL_CONFIG_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./global-config').then((m) => m.GlobalConfig),
  },
];
