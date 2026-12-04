import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'trips' },
  {
    path: 'trips',
    loadComponent: () => import('./trips/trip-list.component').then((m) => m.TripListComponent),
  },
  {
    // Must stay BEFORE 'trips/:id', otherwise "new" would be read as an id.
    path: 'trips/new',
    canActivate: [authGuard],
    loadComponent: () => import('./trips/trip-create.component').then((m) => m.TripCreateComponent),
  },
  // TODO (yours): { path: 'trips/:id', loadComponent: ... }  -> trip details + seat request form (route parameter)
  {
    path: 'login',
    loadComponent: () => import('./auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register.component').then((m) => m.RegisterComponent),
  },
  { path: '**', redirectTo: 'trips' },
];
