import { Routes } from '@angular/router';

export const API_KEYS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./api-keys-list').then((m) => m.ApiKeysList),
  },
];
