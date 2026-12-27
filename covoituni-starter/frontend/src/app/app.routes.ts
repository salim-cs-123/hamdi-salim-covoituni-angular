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
  {
    path: 'my-trips',
    canActivate: [authGuard],
    loadComponent: () => import('./trips/my-trips.component').then((m) => m.MyTripsComponent),
  },
  {
    path: 'trips/:id',
    loadComponent: () => import('./trips/trip-detail.component').then((m) => m.TripDetailComponent),
  },
  {
    path: 'bookings',
    canActivate: [authGuard],
    loadComponent: () => import('./bookings/booking-management.component').then((m) => m.BookingManagementComponent),
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./auth/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: 'verify-email',
    loadComponent: () => import('./auth/verify-email.component').then((m) => m.VerifyEmailComponent),
  },
  { path: '**', redirectTo: 'trips' },
];
