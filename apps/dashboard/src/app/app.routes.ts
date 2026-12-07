import { Routes } from '@angular/router';

/**
 * Only what the API serves today is routed: the overview and the room catalog.
 * The other feature folders (tenants, work orders, financial analytics,
 * reporting, map, notifications, settings, auth) are kept in the repo as the
 * style reference but stay out of routing until their endpoints exist.
 */
export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    title: 'Dashboard — Duset Hotel Suites',
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'rooms',
    title: 'Rooms — Duset Hotel Suites',
    loadComponent: () => import('./features/rooms/rooms-list.component').then((m) => m.RoomsListComponent),
  },
  {
    path: 'rooms/:slug',
    title: 'Room — Duset Hotel Suites',
    loadComponent: () => import('./features/rooms/room-detail.component').then((m) => m.RoomDetailComponent),
  },
  { path: '**', redirectTo: '/dashboard' },
];
