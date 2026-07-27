import { Routes } from '@angular/router';

export const TEAMS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./teams-list').then((m) => m.TeamsList),
  },
  {
    path: ':id',
    loadComponent: () => import('./team-edit').then((m) => m.TeamEdit),
  },
];
