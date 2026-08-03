import { Routes } from '@angular/router';

export const COUNTRIES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./countries-list').then((m) => m.CountriesList),
  },
  {
    path: ':code',
    loadComponent: () => import('./country-edit').then((m) => m.CountryEdit),
  },
];
