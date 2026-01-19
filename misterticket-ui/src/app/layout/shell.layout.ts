import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AsyncPipe, NgIf, NgFor } from '@angular/common';

import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatChipsModule } from '@angular/material/chips';

import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-shell-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    AsyncPipe,
    NgIf,
    NgFor,
    MatSidenavModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatChipsModule,
  ],
  styles: [`
    .container { height: calc(100vh - 64px); }
    .brand { font-weight: 700; letter-spacing: .2px; }
    .spacer { flex: 1; }
    .sidenav { width: 260px; }
    .sectionTitle { padding: 12px 16px 6px; font-size: 12px; opacity: .75; }
    .userLine { display:flex; align-items:center; gap:10px; }
    .chipEmail { max-width: 260px; overflow:hidden; text-overflow: ellipsis; }
  `],
  template: `
    <mat-toolbar color="primary">
      <span class="brand">MisterTicket</span>
      <span class="spacer"></span>

      <ng-container *ngIf="(auth.session$ | async) as s; else loggedOut">
        <div class="userLine">
          <mat-chip-set>
            <mat-chip class="chipEmail">
              <mat-icon style="margin-right:6px;">person</mat-icon>
              {{ s.email ?? 'Utilisateur' }}
            </mat-chip>
            <mat-chip *ngFor="let r of s.roles">{{ r }}</mat-chip>
          </mat-chip-set>

          <button mat-button (click)="logout()">Logout</button>
        </div>
      </ng-container>

      <ng-template #loggedOut>
        <a mat-button routerLink="/login">Login</a>
        <a mat-button routerLink="/register">Register</a>
      </ng-template>
    </mat-toolbar>

    <mat-sidenav-container class="container">
      <mat-sidenav class="sidenav" mode="side" opened>
        <div class="sectionTitle">Navigation</div>

        <mat-nav-list>
          <a mat-list-item routerLink="/events" routerLinkActive="active">
            <mat-icon matListItemIcon>event</mat-icon>
            <span matListItemTitle>Events</span>
          </a>

          <a mat-list-item *ngIf="isClient()" routerLink="/my-reservations" routerLinkActive="active">
            <mat-icon matListItemIcon>confirmation_number</mat-icon>
            <span matListItemTitle>My reservations</span>
          </a>

          <a mat-list-item *ngIf="isAdminOrOrga()" routerLink="/admin/dashboard" routerLinkActive="active">
            <mat-icon matListItemIcon>dashboard</mat-icon>
            <span matListItemTitle>Dashboard</span>
          </a>

          <a mat-list-item *ngIf="isAdminOrOrga()" routerLink="/admin/stadiums" routerLinkActive="active">
            <mat-icon matListItemIcon>stadium</mat-icon>
            <span matListItemTitle>Stadiums</span>
          </a>

          <a mat-list-item *ngIf="isAdminOrOrga()" routerLink="/admin/events" routerLinkActive="active">
            <mat-icon matListItemIcon>edit_calendar</mat-icon>
            <span matListItemTitle>Manage events</span>
          </a>
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <div style="padding: 16px;">
          <router-outlet></router-outlet>
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `
})
export class ShellLayoutComponent {
  auth = inject(AuthService);

  isClient = () => this.auth.hasRole('Client');
  isAdminOrOrga = () => this.auth.hasRole('Admin') || this.auth.hasRole('Organisateur');

  logout() {
    this.auth.logout();
  }
}
