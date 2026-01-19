import { Routes } from '@angular/router';

import { EventsListPage } from './pages/events/events-list.page';
import { EventDetailPage } from './pages/events/event-detail.page';

import { LoginPage } from './pages/auth/login.page';
import { RegisterPage } from './pages/auth/register.page';
import { MyReservationsPage } from './pages/me/my-reservations.page';

import { AdminStadiumsPage } from './pages/admin/admin-stadiums.page';
import { AdminEventsPage } from './pages/admin/admin-events.page';
import { AdminDashboardPage } from './pages/admin/admin-dashboard.page';

import { NotAuthorizedPage } from './pages/system/not-authorized.page';

import { roleGuard } from './core/guards/role.guard';
import { ShellLayoutComponent } from './layout/shell.layout';

export const routes: Routes = [
  // Pages auth
  { path: 'login', component: LoginPage },
  { path: 'register', component: RegisterPage },
  { path: 'not-authorized', component: NotAuthorizedPage },

  {
    path: '',
    component: ShellLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'events' },
      { path: 'events', component: EventsListPage },
      { path: 'events/:id', component: EventDetailPage },

      // Client
      {
        path: 'my-reservations',
        component: MyReservationsPage,
        canActivate: [roleGuard],
        data: { roles: ['Client'] }
      },

      // Admin / Organisateur
      {
        path: 'admin/dashboard',
        component: AdminDashboardPage,
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'Organisateur'] }
      },
      {
        path: 'admin/stadiums',
        component: AdminStadiumsPage,
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'Organisateur'] }
      },
      {
        path: 'admin/events',
        component: AdminEventsPage,
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'Organisateur'] }
      },
    ],
  },

  { path: '**', redirectTo: '' }
];
