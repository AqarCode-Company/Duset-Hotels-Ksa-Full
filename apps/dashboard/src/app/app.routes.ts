import { Routes } from '@angular/router';
import { sessionGuard } from './guards/session.guard';

/**
 * Only what the API serves today is routed: the overview, the room catalog, the
 * reservations and the signed-in account's own settings. Everything but the sign-in page needs a session.
 *
 * The other feature folders (tenants, work orders, financial analytics,
 * reporting, map, notifications, settings, the mock auth pages) stay in the
 * repo as the style reference but out of routing until their endpoints exist.
 */
export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'sign-in',
    title: 'Sign in — Duset Hotel Suites',
    loadComponent: () =>
      import('./features/auth/sign-in/sign-in.component').then((m) => m.SignInComponent),
  },
  {
    path: 'dashboard',
    title: 'Dashboard — Duset Hotel Suites',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'rooms',
    title: 'Rooms — Duset Hotel Suites',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/rooms/rooms-list.component').then((m) => m.RoomsListComponent),
  },
  {
    path: 'rooms/:slug',
    title: 'Room — Duset Hotel Suites',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/rooms/room-detail.component').then((m) => m.RoomDetailComponent),
  },
  {
    path: 'bookings',
    title: 'Reservations — Duset Hotel Suites',
    canActivate: [sessionGuard],
    loadComponent: () =>
      import('./features/bookings/bookings-list.component').then((m) => m.BookingsListComponent),
  },
  {
    path: 'bookings/:id',
    title: 'Reservation — Duset Hotel Suites',
    canActivate: [sessionGuard],
    loadComponent: () =>
      import('./features/bookings/booking-detail.component').then((m) => m.BookingDetailComponent),
  },
  {
    path: 'account',
    title: 'Account — Duset Hotel Suites',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/account/account.component').then((m) => m.AccountComponent),
  },
  { path: '**', redirectTo: '/dashboard' },
];
